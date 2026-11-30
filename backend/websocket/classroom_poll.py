"""
Classroom Clicker & Smart Board Poll Manager (Cluster-Safe with Local Fallback)
================================================================================
Synchronizes teacher poll launches, live histogram vote tallies, and student
responses across Redis (when available) or in-process pubsub fallback.
Includes real-time attendance rosters, dynamic DB syllabus questions, and student responses.

DB queries now use the shared SQLAlchemy engine (PostgreSQL or SQLite) instead
of opening a raw sqlite3 file — required for multi-node deployments.
Redis Pub/Sub fan-out: poll events are published to "classroom:<room_code>" so
all pods serving that room receive the event and relay it to their local clients.
"""

import os
import json
import logging
import asyncio
from typing import Dict, Any, List, Optional, Set
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from redis.asyncio import Redis
from sqlalchemy import text

logger = logging.getLogger(__name__)
classroom_router = APIRouter(prefix="/classroom", tags=["Live Classroom Clicker Polls"])

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")

@classroom_router.get("/syllabus-questions")
def get_syllabus_poll_questions(student_class: int = 10, limit: int = 8):
    """Fetch syllabus questions for teachers to launch into the smart board."""
    results = []
    try:
        from backend.database import engine
        with engine.connect() as conn:
            rows = conn.execute(
                text("""
                    SELECT q.id, q.question, q.options, q.answer, c.chapter_name
                    FROM tn_questions q
                    JOIN tn_chapters c ON q.chapter_id = c.id
                    WHERE c.student_class = :cls AND q.question_type = 'MCQ'
                      AND length(q.options) > 2
                    ORDER BY RANDOM() LIMIT :lim
                """),
                {"cls": student_class, "lim": limit},
            ).fetchall()

        for r in rows:
            raw_opts = json.loads(r[2]) if isinstance(r[2], str) else r[2]
            raw_ans = str(r[3]).strip()
            correct_idx = 0
            if raw_ans.lower() in ['a', '0']:
                correct_idx = 0
            elif raw_ans.lower() in ['b', '1']:
                correct_idx = 1
            elif raw_ans.lower() in ['c', '2']:
                correct_idx = 2
            elif raw_ans.lower() in ['d', '3']:
                correct_idx = 3
            else:
                for o_idx, opt_str in enumerate(raw_opts):
                    if raw_ans.lower() in str(opt_str).lower():
                        correct_idx = o_idx
                        break

            results.append({
                "id": r[0],
                "question": r[1],
                "options": raw_opts[:4] if len(raw_opts) >= 4 else raw_opts + ["None of the above"] * (4 - len(raw_opts)),
                "correct_index": correct_idx,
                "chapter": r[4],
            })
    except Exception as exc:
        logger.error("Error fetching classroom syllabus questions: %s", exc)
    return results

# In-memory fallback if Redis is not reachable
class LocalClassroomState:
    def __init__(self):
        # room_code -> set of WebSockets
        self.rooms: Dict[str, Set[WebSocket]] = {}
        # room_code -> poll data dict
        self.active_polls: Dict[str, Any] = {}
        # room_code -> list of vote counts [0,0,0,0]
        self.votes: Dict[str, List[int]] = {}
        # room_code -> dict user_id -> { "name": str, "option": int, "correct": bool }
        self.student_responses: Dict[str, Dict[str, Any]] = {}
        # room_code -> dict user_id -> name
        self.roster: Dict[str, Dict[str, str]] = {}

    def join_room(self, room_code: str, ws: WebSocket, user_id: str, name: str, is_teacher: bool):
        if room_code not in self.rooms:
            self.rooms[room_code] = set()
            self.votes[room_code] = [0, 0, 0, 0]
            self.student_responses[room_code] = {}
            self.roster[room_code] = {}
        self.rooms[room_code].add(ws)
        if not is_teacher:
            self.roster[room_code][user_id] = name

    def leave_room(self, room_code: str, ws: WebSocket, user_id: str, is_teacher: bool):
        if room_code in self.rooms and ws in self.rooms[room_code]:
            self.rooms[room_code].remove(ws)
        if not is_teacher and room_code in self.roster and user_id in self.roster[room_code]:
            del self.roster[room_code][user_id]

    async def _local_broadcast(self, room_code: str, payload: dict):
        """Deliver to all local WebSocket connections on this pod."""
        if room_code not in self.rooms:
            return
        dead = []
        for ws in self.rooms[room_code]:
            try:
                await ws.send_json(payload)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.rooms[room_code].discard(ws)

    async def broadcast(self, room_code: str, payload: dict, redis: Optional["Redis"] = None):
        """
        Broadcast to all classroom participants.
        - Delivers to local WebSocket connections on this pod immediately.
        - If Redis is available, also publishes to 'classroom:<room_code>' channel
          so other pods relay the event to their own local WebSocket clients.
        """
        await self._local_broadcast(room_code, payload)
        if redis is not None:
            try:
                await redis.publish(f"classroom:{room_code}", json.dumps(payload))
            except Exception as exc:
                logger.debug("Redis classroom publish failed (non-fatal): %s", exc)

    async def subscribe_room(self, room_code: str, redis: "Redis"):
        """Subscribe to cross-pod events for a classroom room and relay locally."""
        channel = f"classroom:{room_code}"
        pubsub = redis.pubsub()
        try:
            await pubsub.subscribe(channel)
            async for raw in pubsub.listen():
                if raw["type"] != "message":
                    continue
                try:
                    msg = json.loads(raw["data"])
                    await self._local_broadcast(room_code, msg)
                except Exception:
                    pass
        except asyncio.CancelledError:
            pass
        finally:
            try:
                await pubsub.unsubscribe(channel)
                await pubsub.close()
            except Exception:
                pass


local_classroom = LocalClassroomState()


class ClusterClassroomManager:
    async def get_redis(self) -> Optional[Redis]:
        try:
            r = Redis.from_url(REDIS_URL, decode_responses=True)
            await r.ping()
            return r
        except Exception:
            return None

cluster_classroom_mgr = ClusterClassroomManager()


@classroom_router.websocket("/ws/{room_code}/{user_id}")
async def classroom_websocket_endpoint(websocket: WebSocket, room_code: str, user_id: str):
    await websocket.accept()
    redis: Optional[Redis] = await cluster_classroom_mgr.get_redis()
    sub_task: Optional[asyncio.Task] = None
    is_teacher = False
    display_name = f"Student_{user_id[:4]}"

    try:
        init_data = await websocket.receive_json()
        role = init_data.get("role", "student")
        display_name = init_data.get("name", display_name)
        is_teacher = (role == "teacher" or role == "admin")

        local_classroom.join_room(room_code, websocket, user_id, display_name, is_teacher)

        # Subscribe to cross-pod Redis channel for this room
        if redis is not None:
            sub_task = asyncio.create_task(
                local_classroom.subscribe_room(room_code, redis)
            )

        active_poll = local_classroom.active_polls.get(room_code)
        roster_list = [{"id": uid, "name": nm} for uid, nm in local_classroom.roster.get(room_code, {}).items()]

        await websocket.send_json({
            "type": "ROOM_STATE",
            "room_code": room_code,
            "is_teacher": is_teacher,
            "active_poll": active_poll,
            "connected_count": len(local_classroom.roster.get(room_code, {})),
            "roster": roster_list,
        })

        # Broadcast new joined count and roster to smart board
        await local_classroom.broadcast(room_code, {
            "type": "ROSTER_UPDATE",
            "room_code": room_code,
            "connected_count": len(local_classroom.roster.get(room_code, {})),
            "roster": roster_list,
        }, redis=redis)

        while True:
            msg = await websocket.receive_json()
            event_type = msg.get("type")

            if event_type == "START_POLL" and is_teacher:
                options = msg.get("options", ["Option A", "Option B", "Option C", "Option D"])
                poll_data = {
                    "question": msg.get("question", "What is the result?"),
                    "options": options,
                    "correct_index": msg.get("correct_index", 0),
                    "timer_seconds": msg.get("timer", 45),
                    "explanation": msg.get("explanation", ""),
                }
                local_classroom.active_polls[room_code] = poll_data
                local_classroom.votes[room_code] = [0] * len(options)
                local_classroom.student_responses[room_code] = {}
                await local_classroom.broadcast(room_code, {
                    "type": "POLL_STARTED",
                    "poll": poll_data,
                }, redis=redis)

            elif event_type == "SUBMIT_VOTE" and not is_teacher:
                opt_idx = msg.get("option_index")
                if opt_idx is not None:
                    responses = local_classroom.student_responses.setdefault(room_code, {})
                    if user_id not in responses:
                        active_p = local_classroom.active_polls.get(room_code, {})
                        is_correct = (opt_idx == active_p.get("correct_index"))
                        responses[user_id] = {
                            "name": display_name,
                            "option": opt_idx,
                            "correct": is_correct,
                        }
                        tally = local_classroom.votes.get(room_code, [0, 0, 0, 0])
                        if 0 <= opt_idx < len(tally):
                            tally[opt_idx] += 1
                        total_votes = sum(tally)
                        enrolled = len(local_classroom.roster.get(room_code, {}))
                        await local_classroom.broadcast(room_code, {
                            "type": "LIVE_VOTE_UPDATE",
                            "vote_counts": tally,
                            "total_votes": total_votes,
                            "enrolled_count": enrolled,
                            "voted_users": list(responses.keys()),
                        }, redis=redis)

            elif event_type == "REVEAL_POLL" and is_teacher:
                pdata = local_classroom.active_polls.get(room_code, {})
                tally = local_classroom.votes.get(room_code, [0, 0, 0, 0])
                responses = local_classroom.student_responses.get(room_code, {})
                await local_classroom.broadcast(room_code, {
                    "type": "POLL_RESULTS_REVEALED",
                    "correct_index": pdata.get("correct_index", 0),
                    "explanation": pdata.get("explanation", ""),
                    "vote_counts": tally,
                    "total_votes": sum(tally),
                    "student_results": [
                        {"name": resp["name"], "option": resp["option"], "correct": resp["correct"]}
                        for resp in responses.values()
                    ],
                }, redis=redis)

    except WebSocketDisconnect:
        local_classroom.leave_room(room_code, websocket, user_id, is_teacher)
        roster_list = [{"id": uid, "name": nm} for uid, nm in local_classroom.roster.get(room_code, {}).items()]
        await local_classroom.broadcast(room_code, {
            "type": "ROSTER_UPDATE",
            "room_code": room_code,
            "connected_count": len(roster_list),
            "roster": roster_list,
        }, redis=redis)
    except Exception as exc:
        logger.warning("Classroom error: %s", exc)
        local_classroom.leave_room(room_code, websocket, user_id, is_teacher)
    finally:
        if sub_task is not None:
            sub_task.cancel()
        if redis is not None:
            try:
                await redis.aclose()
            except Exception:
                pass
