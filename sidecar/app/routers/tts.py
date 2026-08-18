import uuid
import os
from pydantic import BaseModel
from typing import Optional
from fastapi import APIRouter, HTTPException
from sidecar.app.models.tts import TTSRequest, TTSResponse
from sidecar.app.routers.ws import broadcast_progress
from sidecar.app.services.tts_service import synthesize_single_segment, synthesize_speech
from sidecar.app.services.settings_service import SettingsManager

router = APIRouter(prefix="/tts", tags=["Text-to-Speech"])


class PreviewSegmentRequest(BaseModel):
    text: str
    voice_id: Optional[str] = "vi-VN-HoaiMyNeural"
    speed_rate: Optional[float] = 1.0


class PreviewSegmentResponse(BaseModel):
    success: bool
    audio_path: str
    message: Optional[str] = None


@router.post("", response_model=TTSResponse)
async def generate_speech(request: TTSRequest):
    if not request.segments:
        raise HTTPException(status_code=400, detail="Danh sách segment cho TTS không được để trống")

    job_id = str(uuid.uuid4())
    try:
        def on_progress(pct: int, msg: str):
            broadcast_progress(
                job_id=job_id,
                step="tts",
                progress=pct,
                message=msg,
                status="processing" if pct < 100 else "completed",
            )

        audio_path, segment_audios = await synthesize_speech(
            segments=request.segments,
            provider=request.provider,
            voice_id=request.voice_id,
            speed_rate=request.speed_rate,
            output_dir=request.output_dir,
            progress_callback=on_progress,
        )
        return TTSResponse(
            success=True,
            job_id=job_id,
            full_audio_path=audio_path,
            segment_audios=segment_audios,
            message="Tạo giọng đọc tiếng Việt và đồng bộ timeline thành công",
        )
    except Exception as e:
        broadcast_progress(
            job_id=job_id,
            step="tts",
            progress=0,
            message=f"Lỗi tạo giọng đọc: {str(e)}",
            status="failed",
        )
        raise HTTPException(status_code=500, detail=f"Lỗi khi tạo giọng đọc TTS: {str(e)}")


@router.post("/preview-segment", response_model=PreviewSegmentResponse)
async def preview_speech_segment(request: PreviewSegmentRequest):
    if not request.text.strip():
        raise HTTPException(status_code=400, detail="Văn bản không được để trống")

    settings = SettingsManager.get_instance().get_settings()
    out_dir = os.path.join(settings.storage_directory, "audio", "previews")
    os.makedirs(out_dir, exist_ok=True)
    out_file = os.path.join(out_dir, f"preview_{uuid.uuid4().hex[:8]}.mp3")

    try:
        audio_path = await synthesize_single_segment(
            text=request.text,
            output_path=out_file,
            voice_id=request.voice_id,
            speed_rate=request.speed_rate or 1.0,
        )
        return PreviewSegmentResponse(
            success=True,
            audio_path=audio_path,
            message="Tạo bản nghe thử thành công",
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Lỗi khi tạo audio nghe thử: {str(e)}")
