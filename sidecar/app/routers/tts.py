import uuid
from fastapi import APIRouter, HTTPException
from sidecar.app.models.tts import TTSRequest, TTSResponse
from sidecar.app.services.tts_service import synthesize_speech

router = APIRouter(prefix="/tts", tags=["Text-to-Speech"])


@router.post("", response_model=TTSResponse)
async def generate_speech(request: TTSRequest):
    if not request.segments:
        raise HTTPException(status_code=400, detail="Danh sach segment cho TTS khong duoc de trong")

    job_id = str(uuid.uuid4())
    try:
        audio_path, segment_audios = await synthesize_speech(
            segments=request.segments,
            provider=request.provider,
            voice_id=request.voice_id,
            speed_rate=request.speed_rate,
            output_dir=request.output_dir,
        )
        return TTSResponse(
            success=True,
            job_id=job_id,
            full_audio_path=audio_path,
            segment_audios=segment_audios,
            message="Tao giong doc tieng Viet thanh cong",
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Loi khi tao giong doc TTS: {str(e)}")
