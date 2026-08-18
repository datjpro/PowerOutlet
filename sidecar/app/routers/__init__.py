from sidecar.app.routers.health import router as health_router
from sidecar.app.routers.prepare import router as prepare_router
from sidecar.app.routers.transcribe import router as transcribe_router
from sidecar.app.routers.translate import router as translate_router
from sidecar.app.routers.tts import router as tts_router
from sidecar.app.routers.export import router as export_router
from sidecar.app.routers.settings import router as settings_router
from sidecar.app.routers.ws import router as ws_router

__all__ = [
    "health_router",
    "prepare_router",
    "transcribe_router",
    "translate_router",
    "tts_router",
    "export_router",
    "settings_router",
    "ws_router",
]
