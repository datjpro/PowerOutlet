from enum import Enum
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class JobStatus(str, Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


class ProgressMessage(BaseModel):
    job_id: str
    step: str
    progress: float = Field(..., ge=0.0, le=100.0, description="Progress percentage 0-100")
    message: str
    status: JobStatus = JobStatus.PROCESSING
    data: Optional[Dict[str, Any]] = None
