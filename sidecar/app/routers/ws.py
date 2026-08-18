import asyncio
import json
from typing import Any, Dict, List, Optional, Set
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from sidecar.app.models.pipeline import JobStatus, ProgressMessage

router = APIRouter(tags=["WebSocket"])


class ConnectionManager:
    def __init__(self) -> None:
        self.active_connections: Set[WebSocket] = set()

    async def connect(self, websocket: WebSocket) -> None:
        await websocket.accept()
        self.active_connections.add(websocket)

    def disconnect(self, websocket: WebSocket) -> None:
        self.active_connections.discard(websocket)

    async def broadcast_progress(self, progress: ProgressMessage) -> None:
        if not self.active_connections:
            return
        payload = progress.model_dump_json()
        disconnected: List[WebSocket] = []
        for connection in self.active_connections:
            try:
                await connection.send_text(payload)
            except Exception:
                disconnected.append(connection)
        for dead_conn in disconnected:
            self.active_connections.discard(dead_conn)


ws_manager = ConnectionManager()


def broadcast_progress(
    job_id: str,
    step: str,
    progress: float,
    message: str,
    status: str = "processing",
    data: Optional[Dict[str, Any]] = None,
) -> None:
    """Helper function to broadcast progress safely from sync or async contexts."""
    job_status = (
        JobStatus.COMPLETED
        if status == "completed"
        else JobStatus.FAILED
        if status == "failed"
        else JobStatus.PROCESSING
    )
    msg = ProgressMessage(
        job_id=job_id,
        step=step,
        progress=float(progress),
        message=message,
        status=job_status,
        data=data or {},
    )
    try:
        loop = asyncio.get_event_loop()
        if loop.is_running():
            asyncio.create_task(ws_manager.broadcast_progress(msg))
        else:
            loop.run_until_complete(ws_manager.broadcast_progress(msg))
    except Exception:
        # Fallback if no active loop in thread
        pass


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await ws_manager.connect(websocket)
    try:
        while True:
            # Keep connection open & handle ping/pong
            data = await websocket.receive_text()
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
    except Exception:
        ws_manager.disconnect(websocket)
