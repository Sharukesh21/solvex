import os
import json
import asyncio
from fastapi import WebSocket
from redis.asyncio import Redis

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379")
redis_client = Redis.from_url(REDIS_URL)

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
            self.active_connections[user_id].remove(websocket)
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]

    async def send_personal_message(self, message: dict, user_id: str):
        if user_id in self.active_connections:
            for connection in self.active_connections[user_id]:
                await connection.send_json(message)

    async def broadcast(self, message: dict):
        for connections in self.active_connections.values():
            for connection in connections:
                await connection.send_json(message)

manager = ConnectionManager()

async def redis_listener():
    """Listens to Redis Pub/Sub channel and pushes messages to WebSockets"""
    pubsub = redis_client.pubsub()
    await pubsub.subscribe("notifications")
    
    async for message in pubsub.listen():
        if message["type"] == "message":
            data = json.loads(message["data"])
            target_user = data.get("user_id")
            
            if target_user:
                await manager.send_personal_message(data, target_user)
            else:
                await manager.broadcast(data)
