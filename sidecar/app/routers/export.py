import os
import uuid
from fastapi import APIRouter, HTTPException
from sidecar.app.models.export import ExportRequest, ExportResponse
from sidecar.app.services.export_service import export_video, generate_srt_file

router = APIRouter(prefix="/export", tags=["Export"])


@router.post("", response_model=ExportResponse)
async def export_final_media(request: ExportRequest):
    if not os.path.exists(request.video_path):
        raise HTTPException(status_code=404, detail=f"Khong tim thay file video goc: {request.video_path}")
    if not os.path.exists(request.audio_path):
        raise HTTPException(status_code=404, detail=f"Khong tim thay file audio tieng Viet: {request.audio_path}")

    job_id = str(uuid.uuid4())
    output_video = request.output_path or os.path.join(os.getcwd(), "output", f"poweroutlet_export_{job_id}.mp4")
    output_srt = None

    try:
        if request.segments:
            srt_path = os.path.splitext(output_video)[0] + ".srt"
            output_srt = generate_srt_file(request.segments, srt_path)

        final_video_path = export_video(
            video_path=request.video_path,
            audio_path=request.audio_path,
            output_path=output_video,
            preset=request.preset,
            srt_path=output_srt,
            burn_subtitles=request.burn_subtitles,
        )

        return ExportResponse(
            success=True,
            job_id=job_id,
            video_path=os.path.abspath(final_video_path),
            srt_path=os.path.abspath(output_srt) if output_srt else None,
            message="Xuat video hoan tat thanh cong",
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Loi khi xuat video: {str(e)}")
