import os
import uuid
from fastapi import APIRouter, HTTPException
from sidecar.app.models.prepare import PrepareRequest, PrepareResponse
from sidecar.app.services.ffmpeg_service import extract_audio_16k_mono, get_media_duration

router = APIRouter(prefix="/prepare", tags=["Prepare"])


@router.post("", response_model=PrepareResponse)
async def prepare_media(request: PrepareRequest):
    if not request.video_path and not request.url:
        raise HTTPException(status_code=400, detail="video_path hoac url bat buoc phai duoc cung cap")

    job_id = str(uuid.uuid4())
    output_dir = request.output_dir or os.path.join(os.getcwd(), "temp", job_id)
    os.makedirs(output_dir, exist_ok=True)

    input_video = request.video_path
    if not input_video and request.url:
        # Placeholder for yt-dlp download in Phase 1
        raise HTTPException(status_code=501, detail="Download tu URL se duoc hoan thien trong Phase 1")

    if not os.path.exists(input_video):
        raise HTTPException(status_code=404, detail=f"Khong tim thay file video: {input_video}")

    output_wav = os.path.join(output_dir, "audio_16k_mono.wav")
    try:
        extract_audio_16k_mono(input_video, output_wav)
        duration = get_media_duration(output_wav)
        return PrepareResponse(
            success=True,
            job_id=job_id,
            audio_path=os.path.abspath(output_wav),
            video_path=os.path.abspath(input_video),
            duration=duration,
            message="Trich xuat am thanh 16kHz mono thanh cong",
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
