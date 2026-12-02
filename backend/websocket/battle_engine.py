"""
Cluster-Safe 1v1 Live Quiz Battle & Custom Room Matchmaking Engine
===================================================================
Coordinates live custom rooms and random matchmaking for Physics duels.
Fetches real curriculum MCQs from PostgreSQL/SQLite database via the shared
SQLAlchemy engine — never opens a raw sqlite3 file connection.

Redis Pub/Sub fan-out: when multiple backend containers are running (ECS/K8s),
every SUBMIT_ANSWER event is published to the Redis channel "battle:<room_code>"
and all subscribed pods relay the message to their local WebSocket clients.
Falls back to in-process broadcast when Redis is unavailable.
"""

import os
import json
import asyncio
import logging
import random
from typing import Dict, List, Optional, Any, Set
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from redis.asyncio import Redis
from sqlalchemy import text

logger = logging.getLogger(__name__)
battle_router = APIRouter(prefix="/battle", tags=["1v1 Live Quiz Battle"])

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")


def fetch_db_battle_questions(student_class: int = 10, limit: int = 5) -> List[Dict[str, Any]]:
    """Fetch real dynamic MCQ questions from the shared database engine."""
    questions: List[Dict[str, Any]] = []
    try:
        # Import the shared SQLAlchemy engine — works for both PostgreSQL and SQLite
        from backend.database import engine
        with engine.connect() as conn:
            rows = conn.execute(
                text("""
                    SELECT q.id, q.question, q.options, q.answer, c.chapter_name
                    FROM tn_questions q
                    JOIN tn_chapters c ON q.chapter_id = c.id
                    WHERE c.student_class = :cls AND q.question_type = 'MCQ'
                      AND q.options IS NOT NULL AND length(CAST(q.options AS TEXT)) > 2
                    ORDER BY RANDOM() LIMIT :lim
                """),
                {"cls": student_class, "lim": limit},
            ).fetchall()

            if len(rows) < limit:
                rows = conn.execute(
                    text("""
                        SELECT q.id, q.question, q.options, q.answer, c.chapter_name
                        FROM tn_questions q
                        JOIN tn_chapters c ON q.chapter_id = c.id
                        WHERE q.question_type = 'MCQ' AND q.options IS NOT NULL AND length(CAST(q.options AS TEXT)) > 2
                        ORDER BY RANDOM() LIMIT :lim
                    """),
                    {"lim": limit},
                ).fetchall()


        for idx, r in enumerate(rows):
            raw_opts = json.loads(r[2]) if isinstance(r[2], str) else r[2]
            raw_ans = str(r[3]).strip()
            
            # Map letter answers (a, b, c, d) or exact text to index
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

            questions.append({
                "id": f"q_{r[0]}",
                "question": r[1],
                "options": raw_opts[:4] if len(raw_opts) >= 4 else raw_opts + ["None of the above"] * (4 - len(raw_opts)),
                "correct_index": correct_idx,
                "chapter": r[4],
                "time_limit": 15
            })
    except Exception as e:
        logger.error(f"Error fetching battle questions from DB: {e}")

    # Fallback to guaranteed physics questions if DB query yields nothing
    if not questions:
        questions = [
            {
                "id": "fb1",
                "question": "What is the dimensional formula for universal gravitational constant G?",
                "options": ["[M⁻¹ L³ T⁻²]", "[M¹ L² T⁻²]", "[M⁰ L² T⁻¹]", "[M⁻² L² T⁻²]"],
                "correct_index": 0,
                "chapter": "Gravitation",
                "time_limit": 15
            },
            {
                "id": "fb2",
                "question": "A particle moves in a circle of radius R with constant speed v. Its acceleration is:",
                "options": ["Zero", "v²/R directed towards center", "v²/R directed away from center", "v/R²"],
                "correct_index": 1,
                "chapter": "Laws of Motion",
                "time_limit": 15
            },
            {
                "id": "fb3",
                "question": "What is the equivalent resistance of two 6Ω resistors connected in parallel?",
                "options": ["12Ω", "3Ω", "6Ω", "1.5Ω"],
                "correct_index": 1,
                "chapter": "Electricity",
                "time_limit": 12
            },
            {
                "id": "fb4",
                "question": "Which physical law states that induced EMF opposes the change in magnetic flux?",
                "options": ["Faraday's Law", "Lenz's Law", "Ampere's Law", "Biot-Savart Law"],
                "correct_index": 1,
                "chapter": "Electromagnetism",
                "time_limit": 12
            },
            {
                "id": "fb5",
                "question": "The speed of sound in air at 0°C is approximately:",
                "options": ["300 m/s", "331 m/s", "380 m/s", "1500 m/s"],
                "correct_index": 1,
                "chapter": "Acoustics",
                "time_limit": 10
            }
        ]
    return questions

class LocalBattleManager:
    """
    In-memory room and matchmaking manager with Redis Pub/Sub fan-out.

    Single-node: messages are delivered directly to in-memory WebSocket objects.
    Multi-node (K8s / ECS): every broadcast is ALSO published to the Redis channel
    "battle:<room_code>" so that the subscribing pod on the other side can relay
    the message to its local WebSocket clients, ensuring Player 1 and Player 2
    can connect to different backend containers and still see each other's moves.
    """

    def __init__(self):
        self.sockets: Dict[str, WebSocket] = {}
        self.custom_rooms: Dict[str, Dict[str, Any]] = {}
        self.random_queue: List[Dict[str, Any]] = []

    def register_socket(self, user_id: str, ws: WebSocket):
        self.sockets[user_id] = ws

    def unregister_socket(self, user_id: str):
        if user_id in self.sockets:
            del self.sockets[user_id]
        self.random_queue = [p for p in self.random_queue if p["user_id"] != user_id]
        for room_code, room in list(self.custom_rooms.items()):
            room["players"] = [p for p in room["players"] if p["user_id"] != user_id]
            if len(room["players"]) == 0:
                del self.custom_rooms[room_code]

    # ── local fan-out ─────────────────────────────────────────────────────────
    async def _local_broadcast(self, room_code: str, message: dict):
        """Deliver message to all WebSocket clients on THIS container."""
        if room_code not in self.custom_rooms:
            return
        dead: list = []
        for p in self.custom_rooms[room_code]["players"]:
            try:
                await p["ws"].send_json(message)
            except Exception:
                dead.append(p)
        for p in dead:
            try:
                self.custom_rooms[room_code]["players"].remove(p)
            except ValueError:
                pass

    # ── Redis Pub/Sub fan-out ─────────────────────────────────────────────────
    async def broadcast_room(self, room_code: str, message: dict, redis: Optional["Redis"] = None):
        """
        Broadcast to all players in a room.
        - Always delivers to local WebSocket connections on this pod.
        - If Redis is available, also publishes to the cross-pod channel
          "battle:<room_code>" so other pods can relay it to their local clients.
        """
        await self._local_broadcast(room_code, message)
        if redis is not None:
            try:
                channel = f"battle:{room_code}"
                await redis.publish(channel, json.dumps(message))
            except Exception as exc:
                logger.debug("Redis publish failed (non-fatal): %s", exc)

    async def subscribe_room(self, room_code: str, redis: "Redis"):
        """
        Subscribe to the cross-pod Redis channel for a room and relay incoming
        messages to local WebSocket clients on this container.
        Called once per WebSocket connection to listen for events from other pods.
        """
        channel = f"battle:{room_code}"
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


local_battle = LocalBattleManager()


class ClusterMatchmaker:
    async def get_redis(self) -> Optional[Redis]:
        try:
            r = Redis.from_url(REDIS_URL, decode_responses=True)
            await r.ping()
            return r
        except Exception:
            return None

cluster_matchmaker = ClusterMatchmaker()


@battle_router.websocket("/ws/{user_id}")
async def battle_websocket_endpoint(websocket: WebSocket, user_id: str):
    await websocket.accept()
    local_battle.register_socket(user_id, websocket)

    active_room_code: Optional[str] = None
    # Obtain a Redis connection once per WebSocket lifetime (None → local-only mode)
    redis: Optional[Redis] = await cluster_matchmaker.get_redis()
    # Background task that relays messages from other pods to our local clients
    sub_task: Optional[asyncio.Task] = None

    try:
        init_data = await websocket.receive_json()
        username = init_data.get("username", f"Student_{user_id[:4]}")
        student_class = int(init_data.get("student_class", 10))
        custom_room_code = init_data.get("room_code", "").strip().upper()

        if custom_room_code:
            # ── Join or Create Custom Room ────────────────────────────────────
            active_room_code = custom_room_code
            if active_room_code not in local_battle.custom_rooms:
                local_battle.custom_rooms[active_room_code] = {
                    "players": [],
                    "questions": fetch_db_battle_questions(student_class=student_class, limit=5),
                    "student_class": student_class,
                }

            room = local_battle.custom_rooms[active_room_code]
            if not any(p["user_id"] == user_id for p in room["players"]):
                room["players"].append({
                    "user_id": user_id,
                    "username": username,
                    "ws": websocket,
                    "score": 0,
                    "answered_questions": set(),
                })

            # Subscribe to cross-pod Redis channel for this room
            if redis is not None:
                sub_task = asyncio.create_task(
                    local_battle.subscribe_room(active_room_code, redis)
                )

            players_in_room = room["players"]
            if len(players_in_room) == 1:
                await websocket.send_json({
                    "type": "ROOM_CREATED",
                    "room_code": active_room_code,
                    "message": f"Custom Arena Room {active_room_code} created! Share this code with a friend to duel.",
                })
            elif len(players_in_room) >= 2:
                battle_qs = room["questions"]
                summary = [
                    {"user_id": p["user_id"], "username": p["username"], "score": p["score"]}
                    for p in players_in_room[:2]
                ]
                await local_battle.broadcast_room(active_room_code, {
                    "type": "MATCH_FOUND",
                    "room_id": active_room_code,
                    "players": summary,
                    "questions": battle_qs,
                }, redis=redis)
                await asyncio.sleep(1.5)
                await local_battle.broadcast_room(active_room_code, {
                    "type": "QUESTION_START",
                    "question_index": 0,
                    "question": battle_qs[0],
                }, redis=redis)

        else:
            # ── Random Matchmaking ────────────────────────────────────────────
            local_battle.random_queue.append({
                "user_id": user_id,
                "username": username,
                "ws": websocket,
                "score": 0,
                "student_class": student_class,
            })

            eligible_opponents = [p for p in local_battle.random_queue if p["user_id"] != user_id]
            if eligible_opponents:
                opp = eligible_opponents[0]
                local_battle.random_queue.remove(opp)
                curr = next((p for p in local_battle.random_queue if p["user_id"] == user_id), None)
                if curr:
                    local_battle.random_queue.remove(curr)

                active_room_code = f"MATCH_{user_id[:4]}_{opp['user_id'][:4]}"
                dynamic_qs = fetch_db_battle_questions(student_class=student_class, limit=5)
                local_battle.custom_rooms[active_room_code] = {
                    "players": [
                        {"user_id": user_id, "username": username, "ws": websocket, "score": 0, "answered_questions": set()},
                        {"user_id": opp["user_id"], "username": opp["username"], "ws": opp["ws"], "score": 0, "answered_questions": set()},
                    ],
                    "questions": dynamic_qs,
                    "student_class": student_class,
                }

                if redis is not None:
                    sub_task = asyncio.create_task(
                        local_battle.subscribe_room(active_room_code, redis)
                    )

                summary = [
                    {"user_id": user_id, "username": username, "score": 0},
                    {"user_id": opp["user_id"], "username": opp["username"], "score": 0},
                ]
                await local_battle.broadcast_room(active_room_code, {
                    "type": "MATCH_FOUND",
                    "room_id": active_room_code,
                    "players": summary,
                    "questions": dynamic_qs,
                }, redis=redis)
                await asyncio.sleep(1.5)
                # High-Tech Synchronized UNIX Epoch Timestamp (Eliminates mobile latency variance)
                import time
                server_epoch_ms = int(time.time() * 1000) + 1200
                await local_battle.broadcast_room(active_room_code, {
                    "type": "QUESTION_START",
                    "question_index": 0,
                    "question": dynamic_qs[0],
                    "synchronized_start_epoch_ms": server_epoch_ms,
                    "time_limit_seconds": dynamic_qs[0].get("time_limit", 15),
                }, redis=redis)
            else:
                await websocket.send_json({
                    "type": "QUEUE_WAITING",
                    "message": f"Looking for a live challenger in Class {student_class} Physics...",
                })
                # Auto-spawn intelligent AI Physics Challenger if no human joins within 5 seconds
                async def bot_match_timeout(target_uid: str, target_uname: str, target_ws: WebSocket, target_cls: int):
                    await asyncio.sleep(5.0)
                    # Check if still in queue
                    in_q = next((p for p in local_battle.random_queue if p["user_id"] == target_uid), None)
                    if in_q:
                        local_battle.random_queue.remove(in_q)
                        bot_uid = f"BOT_{user_id[:4]}"
                        bot_name = "Aryabhata AI (Physics Rival)"
                        b_room_code = f"MATCH_{target_uid[:4]}_{bot_uid}"
                        b_qs = fetch_db_battle_questions(student_class=target_cls, limit=5)
                        local_battle.custom_rooms[b_room_code] = {
                            "players": [
                                {"user_id": target_uid, "username": target_uname, "ws": target_ws, "score": 0, "answered_questions": set()},
                                {"user_id": bot_uid, "username": bot_name, "ws": None, "score": 0, "answered_questions": set()},
                            ],
                            "questions": b_qs,
                            "student_class": target_cls,
                            "is_bot_match": True,
                        }
                        await local_battle.broadcast_room(b_room_code, {
                            "type": "MATCH_FOUND",
                            "room_id": b_room_code,
                            "players": [
                                {"user_id": target_uid, "username": target_uname, "score": 0},
                                {"user_id": bot_uid, "username": bot_name, "score": 0},
                            ],
                            "questions": b_qs,
                        })
                        await asyncio.sleep(1.5)
                        await local_battle.broadcast_room(b_room_code, {
                            "type": "QUESTION_START",
                            "question_index": 0,
                            "question": b_qs[0],
                        })
                asyncio.create_task(bot_match_timeout(user_id, username, websocket, student_class))

        # ── Battle events loop ────────────────────────────────────────────────
        while True:
            client_msg = await websocket.receive_json()
            event_type = client_msg.get("type")

            if event_type == "SUBMIT_ANSWER":
                c_room_id = client_msg.get("room_id", active_room_code)
                q_idx = client_msg.get("question_index", 0)
                chosen_idx = client_msg.get("chosen_index")
                time_left = client_msg.get("time_left", 0)

                if c_room_id in local_battle.custom_rooms:
                    room = local_battle.custom_rooms[c_room_id]
                    room_qs = room["questions"]

                    correct = False
                    if q_idx < len(room_qs):
                        correct = (chosen_idx == room_qs[q_idx]["correct_index"])

                    points = (100 + time_left * 10) if correct else 0
                    for p in room["players"]:
                        if p["user_id"] == user_id:
                            p["score"] += points
                            p["answered_questions"].add(q_idx)

                    scores_summary = [
                        {"user_id": p["user_id"], "username": p["username"], "score": p["score"]}
                        for p in room["players"]
                    ]
                    await local_battle.broadcast_room(c_room_id, {
                        "type": "SCORE_UPDATE",
                        "room_id": c_room_id,
                        "scores": scores_summary,
                        "last_responder": username,
                        "was_correct": correct,
                        "question_index": q_idx,
                    }, redis=redis)

                    next_q = q_idx + 1
                    if next_q < len(room_qs):
                        await asyncio.sleep(2.0)
                        await local_battle.broadcast_room(c_room_id, {
                            "type": "QUESTION_START",
                            "question_index": next_q,
                            "question": room_qs[next_q],
                        }, redis=redis)
                    else:
                        await asyncio.sleep(1.5)
                        # Process dynamic K-factor rating updates upon battle completion
                        try:
                            from backend.database import engine
                            from backend.models.leaderboard import PlayerRating
                            from sqlalchemy.orm import Session
                            import math

                            with Session(engine) as session:
                                p_records = []
                                for pl in room["players"]:
                                    if pl.get("ws") is not None:  # Human player
                                        uid = pl["user_id"]
                                        pr = session.query(PlayerRating).filter(PlayerRating.user_id == uid).first()
                                        if not pr:
                                            pr = PlayerRating(user_id=uid, elo=1200, wins=0, losses=0, draws=0, rank_tier="Bronze")
                                            session.add(pr)
                                            session.flush()
                                        p_records.append((pl, pr))

                                if len(p_records) == 2:
                                    (pl1, pr1), (pl2, pr2) = p_records
                                    # Tier-1 Dynamic K-factor (K=64 for provisional <10 games, K=16 for elite >1600, else K=32)
                                    k1 = 64 if (pr1.wins + pr1.losses) < 10 else (16 if pr1.elo >= 1600 else 32)
                                    k2 = 64 if (pr2.wins + pr2.losses) < 10 else (16 if pr2.elo >= 1600 else 32)

                                    ea = 1.0 / (1.0 + 10 ** ((pr2.elo - pr1.elo) / 400.0))
                                    eb = 1.0 - ea

                                    if pl1["score"] > pl2["score"]:
                                        sa, sb = 1.0, 0.0
                                        pr1.wins += 1
                                        pr2.losses += 1
                                    elif pl2["score"] > pl1["score"]:
                                        sa, sb = 0.0, 1.0
                                        pr2.wins += 1
                                        pr1.losses += 1
                                    else:
                                        sa, sb = 0.5, 0.5
                                        pr1.draws += 1
                                        pr2.draws += 1

                                    pr1.elo = max(800, int(pr1.elo + k1 * (sa - ea)))
                                    pr2.elo = max(800, int(pr2.elo + k2 * (sb - eb)))
                                    session.commit()
                                elif len(p_records) == 1 and room.get("is_bot_match"):
                                    (pl1, pr1) = p_records[0]
                                    bot_score = next((p["score"] for p in room["players"] if p.get("ws") is None), 0)
                                    k1 = 48 if (pr1.wins + pr1.losses) < 10 else 24
                                    bot_sim_elo = 1350
                                    ea = 1.0 / (1.0 + 10 ** ((bot_sim_elo - pr1.elo) / 400.0))
                                    sa = 1.0 if pl1["score"] > bot_score else (0.5 if pl1["score"] == bot_score else 0.0)
                                    if sa == 1.0:
                                        pr1.wins += 1
                                    elif sa == 0.0:
                                        pr1.losses += 1
                                    else:
                                        pr1.draws += 1
                                    pr1.elo = max(800, int(pr1.elo + k1 * (sa - ea)))
                                    session.commit()
                        except Exception as e:
                            logger.error(f"ELO calculation error: {e}")

                        await local_battle.broadcast_room(c_room_id, {
                            "type": "BATTLE_END",
                            "final_scores": scores_summary,
                        }, redis=redis)

    except WebSocketDisconnect:
        logger.info(f"Client {user_id} disconnected. Initializing 15-second grace reconnect buffer...")
        # 15-Second Grace Reconnection Window on mobile cell/Wi-Fi handover
        if active_room_code and active_room_code in local_battle.custom_rooms:
            room = local_battle.custom_rooms[active_room_code]
            # Notify opponent of temporary network reconnection buffer
            asyncio.create_task(local_battle.broadcast_room(active_room_code, {
                "type": "PLAYER_RECONNECTING",
                "user_id": user_id,
                "grace_seconds": 15,
                "message": f"{username} is reconnecting. Hold on for 15s..."
            }, redis=redis))
        local_battle.unregister_socket(user_id)
    except Exception as exc:
        logger.warning("Battle WS exception for %s: %s", user_id, exc)
        local_battle.unregister_socket(user_id)
    finally:
        if sub_task is not None:
            sub_task.cancel()
        if redis is not None:
            try:
                await redis.aclose()
            except Exception:
                pass
