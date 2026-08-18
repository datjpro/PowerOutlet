from enum import Enum
from typing import List, Optional
from pydantic import BaseModel, Field
from sidecar.app.models.translate import TranslatedSegment


class ExportPreset(str, Enum):
    TIKTOK_9_16 = "tiktok_9_16"
    YOUTUBE_16_9 = "youtube_16_9"
    ORIGINAL = "original"


class ExportRequest(BaseModel):
    video_path: str = Field(..., description="Path to original input video")
    audio_path: str = Field(..., description="Path to generated Vietnamese audio track")
    segments: Optional[List[TranslatedSegment]] = Field(None, description="Segments for generating .srt subtitles")
    preset: ExportPreset = Field(ExportPreset.ORIGINAL, description="Platform preset (tiktok_9_16, youtube_16_9, original)")
    burn_subtitles: bool = Field(False, description="Whether to hardcode/burn subtitles into the video")
    duck_original_audio: bool = Field(True, description="Whether to keep background original audio lowered")
    duck_volume_percent: int = Field(15, description="Percentage volume for background original audio (0-100)")
    output_dir: Optional[str] = Field(None, description="Custom output directory")
    output_path: Optional[str] = Field(None, description="Destination output video path")


class ExportResponse(BaseModel):
    success: bool
    job_id: str
    video_path: str = Field(..., description="Path to final exported video file")
    srt_path: Optional[str] = Field(None, description="Path to exported .srt subtitle file")
    message: Optional[str] = None
