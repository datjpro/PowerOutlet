import os
import uuid
from fastapi import APIRouter, HTTPException
from sidecar.app.models.export import ExportRequest, ExportResponse
from sidecar.app.routers.ws import broadcast_progress
from sidecar.app.services.export_service import export_video

router = APIRouter(prefix="/export", tags=["Export"])


@router.post("", response_model=ExportResponse)
async def export_final_video(request: ExportRequest):
    if not request.video_path or not os.path.exists(request.video_path):
        raise HTTPException(status_code=400, detail="File video gốc không tồn tại")

    if not request.audio_path or not os.path.exists(request.audio_path):
        raise HTTPException(status_code=400, detail="File audio lồng tiếng không tồn tại")

    job_id = str(uuid.uuid4())
    try:
        def on_progress(pct: int, msg: str):
            broadcast_progress(
                job_id=job_id,
                step="export",
                progress=pct,
                message=msg,
                status="processing" if pct < 100 else "completed",
            )

        output_video = export_video(
            video_path=request.video_path,
            audio_path=request.audio_path,
            output_path=request.output_path,
            output_dir=request.output_dir,
            preset=request.preset,
            segments=request.segments,
            burn_subtitles=request.burn_subtitles,
            duck_original_audio=request.duck_original_audio,
            duck_volume_percent=request.duck_volume_percent,
            progress_callback=on_progress,
        )

        srt_path = os.path.splitext(output_video)[0] + ".srt"
        final_srt = srt_path if os.path.exists(srt_path) else None

        return ExportResponse(
            success=True,
            job_id=job_id,
            video_path=output_video,
            srt_path=final_srt,
            message="Xuất bản video thành công",
        )
    except Exception as e:
        broadcast_progress(
            job_id=job_id,
            step="export",
            progress=0,
            message=f"Lỗi xuất video: {str(e)}",
            status="failed",
        )
        raise HTTPException(status_code=500, detail=f"Lỗi khi xuất bản video: {str(e)}")
