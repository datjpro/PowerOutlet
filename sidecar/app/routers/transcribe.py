import os
import uuid
from fastapi import APIRouter, HTTPException, BackgroundTasks
from sidecar.app.models.transcribe import TranscribeRequest, TranscribeResponse
from sidecar.app.services.whisper_service import WhisperManager

router = APIRouter(prefix="/transcribe", tags=["Transcribe"])


@router.post("", response_model=TranscribeResponse)
async def transcribe_audio(request: TranscribeRequest):
    if not os.path.exists(request.audio_path):
        raise HTTPException(status_code=404, detail=f"Khong tim thay file audio: {request.audio_path}")

    job_id = str(uuid.uuid4())
    whisper = WhisperManager.get_instance()

    try:
        lang, duration, segments = whisper.transcribe(
            audio_path=request.audio_path,
            language=request.language,
            model_size=request.model_size or "large-v3-turbo",
        )
        return TranscribeResponse(
            success=True,
            job_id=job_id,
            language=lang,
            duration=duration,
            segments=segments,
            message="Nhan dien giong noi thanh cong",
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Loi khi chay Whisper STT: {str(e)}")
