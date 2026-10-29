from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.models.user import User
from backend.api.deps import get_current_user
import json

router = APIRouter()

class ConnectionManager:
    def __init__(self):
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def send_personal_message(self, message: str, websocket: WebSocket):
        await websocket.send_text(message)

manager = ConnectionManager()

@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket, token: str = None, db: Session = Depends(get_db)):
    if not token:
        await websocket.close(code=1008)
        return
        
    try:
        from jose import jwt, JWTError
        from backend.auth.security import SECRET_KEY, ALGORITHM
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            await websocket.close(code=1008)
            return
    except JWTError:
        await websocket.close(code=1008)
        return

    await manager.connect(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            
            # This is where the AI Lab Assistant processes the lab event
            event = json.loads(data)
            
            # For demonstration, respond with simple insights based on the event
            if event.get('type') == 'parameter_change':
                param = event.get('parameter')
                if param == 'resistance' and event.get('trend') == 'up':
                    await manager.send_personal_message(
                        json.dumps({"ai_insight": "You increased resistance. According to Ohm's Law, current decreases when resistance increases."}),
                        websocket
                    )
                else:
                    await manager.send_personal_message(
                        json.dumps({"ai_insight": f"Observed {param} change. Notice the effect on the simulation."}),
                        websocket
                    )
            
    except WebSocketDisconnect:
        manager.disconnect(websocket)
