from typing import Optional
from pydantic import BaseModel, Field


class PrepareRequest(BaseModel):
    video_path: Optional[str] = Field(None, description="Local absolute path to video file")
    url: Optional[str] = Field(None, description="Direct URL to video (YouTube/TikTok/etc.)")
    output_dir: Optional[str] = Field(None, description="Custom output directory for processed files")


class PrepareResponse(BaseModel):
    success: bool
    job_id: str
    audio_path: str = Field(..., description="Absolute path to generated 16kHz mono WAV file")
    video_path: str = Field(..., description="Absolute path to downloaded/original video file")
    duration: float = Field(..., description="Duration of the audio in seconds")
    title: Optional[str] = Field(None, description="Title of the video if downloaded from URL")
    width: Optional[int] = Field(None, description="Video width in pixels")
    height: Optional[int] = Field(None, description="Video height in pixels")
    fps: Optional[float] = Field(None, description="Video frames per second")
    message: Optional[str] = None
