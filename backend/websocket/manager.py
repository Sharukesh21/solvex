import os
import json
import asyncio
import logging
from fastapi import WebSocket
from redis.asyncio import Redis

logger = logging.getLogger(__name__)

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379")

# ── Lazy Redis client ─────────────────────────────────────────────────────────
# Do NOT create the Redis client at module import time — the REDIS_URL env var
# may not yet be injected (e.g. during test collection or early import).
# The listener task creates its own connection when it starts.
_redis_client: Redis | None = None

def _get_redis_client() -> Redis:
    global _redis_client
    if _redis_client is None:
        _redis_client = Redis.from_url(REDIS_URL, decode_responses=True)
    return _redis_client


class ConnectionManager:
    def __init__(self):
        # Maps user_id to list of active WebSocket connections
        self.active_connections: dict[str, list[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, user_id: str):
        await websocket.accept()
        if user_id not in self.active_connections:
            self.active_connections[user_id] = []
        self.active_connections[user_id].append(websocket)

    def disconnect(self, websocket: WebSocket, user_id: str):
        if user_id in self.active_connections:
            try:
                self.active_connections[user_id].remove(websocket)
            except ValueError:
                pass
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]

    async def send_personal_message(self, message: dict, user_id: str):
        if user_id in self.active_connections:
            dead = []
            for connection in self.active_connections[user_id]:
                try:
                    await connection.send_json(message)
                except Exception:
                    dead.append(connection)
            for conn in dead:
                try:
                    self.active_connections[user_id].remove(conn)
                except ValueError:
                    pass

    async def broadcast(self, message: dict):
        for connections in list(self.active_connections.values()):
            for connection in connections:
                try:
                    await connection.send_json(message)
                except Exception:
                    pass


manager = ConnectionManager()


async def redis_listener():
    """
    Listens to Redis Pub/Sub channel 'notifications' and pushes messages to WebSockets.
    Reconnects automatically on transient failures (e.g., Redis restart, network blip).
    """
    RETRY_DELAY = 5  # seconds between reconnect attempts
    while True:
        try:
            client = _get_redis_client()
            pubsub = client.pubsub()
            await pubsub.subscribe("notifications")
            logger.info("Redis listener connected and subscribed to 'notifications'.")
            async for message in pubsub.listen():
                if message["type"] == "message":
                    try:
                        data = json.loads(message["data"])
                    except (json.JSONDecodeError, TypeError):
                        continue
                    target_user = data.get("user_id")
                    if target_user:
                        await manager.send_personal_message(data, target_user)
                    else:
                        await manager.broadcast(data)
        except asyncio.CancelledError:
            logger.info("Redis listener cancelled — shutting down.")
            return
        except Exception as exc:
            logger.warning(
                "Redis listener disconnected (%s). Retrying in %ds...", exc, RETRY_DELAY
            )
            # Reset the cached client so the next iteration creates a fresh one
            global _redis_client
            _redis_client = None
            await asyncio.sleep(RETRY_DELAY)
