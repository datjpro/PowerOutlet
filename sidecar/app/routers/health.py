from fastapi import APIRouter
from sidecar.app.services.whisper_service import WhisperManager

router = APIRouter(prefix="/health", tags=["Health"])


@router.get("")
async def health_check():
    whisper = WhisperManager.get_instance()
    return {
        "status": "ok",
        "service": "PowerOutlet Sidecar",
        "whisper_loaded": whisper.model is not None,
        "current_model": whisper.current_model_size,
    }
