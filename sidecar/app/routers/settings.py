from fastapi import APIRouter, HTTPException
from sidecar.app.models.settings import (
    AppSettings,
    UpdateSettingsRequest,
    ValidateDirectoryRequest,
    ValidateDirectoryResponse,
)
from sidecar.app.services.settings_service import SettingsManager

router = APIRouter(prefix="/settings", tags=["Settings"])


@router.get("", response_model=AppSettings)
async def get_app_settings():
    manager = SettingsManager.get_instance()
    return manager.get_settings()


@router.post("", response_model=AppSettings)
async def update_app_settings(request: UpdateSettingsRequest):
    manager = SettingsManager.get_instance()
    return manager.update_settings(request)


@router.post("/validate-dir", response_model=ValidateDirectoryResponse)
async def validate_storage_directory(request: ValidateDirectoryRequest):
    manager = SettingsManager.get_instance()
    return manager.validate_directory(request.directory_path)
