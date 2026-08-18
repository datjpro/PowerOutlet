import json
import os
from typing import Optional
from sidecar.app.models.settings import AppSettings, UpdateSettingsRequest, ValidateDirectoryResponse

CONFIG_FILE_PATH = os.path.abspath(os.path.join(os.getcwd(), "config.json"))


class SettingsManager:
    _instance: Optional["SettingsManager"] = None

    def __init__(self):
        self._settings = self._load_settings()
        self._ensure_storage_directories(self._settings.storage_directory)

    @classmethod
    def get_instance(cls) -> "SettingsManager":
        if cls._instance is None:
            cls._instance = SettingsManager()
        return cls._instance

    def _load_settings(self) -> AppSettings:
        if os.path.exists(CONFIG_FILE_PATH):
            try:
                with open(CONFIG_FILE_PATH, "r", encoding="utf-8") as f:
                    data = json.load(f)
                    return AppSettings(**data)
            except Exception as e:
                print(f"[SettingsManager] Error loading config.json: {e}, using defaults.")
        
        default_settings = AppSettings()
        self._save_settings_to_disk(default_settings)
        return default_settings

    def _save_settings_to_disk(self, settings: AppSettings) -> None:
        try:
            with open(CONFIG_FILE_PATH, "w", encoding="utf-8") as f:
                json.dump(settings.model_dump(), f, indent=2, ensure_ascii=False)
        except Exception as e:
            print(f"[SettingsManager] Failed to write config.json: {e}")

    def _ensure_storage_directories(self, base_dir: str) -> None:
        try:
            os.makedirs(base_dir, exist_ok=True)
            for sub in ["downloads", "audio", "transcripts", "exports"]:
                os.makedirs(os.path.join(base_dir, sub), exist_ok=True)
        except Exception as e:
            print(f"[SettingsManager] Failed to create storage subdirectories: {e}")

    def get_settings(self) -> AppSettings:
        return self._settings

    def update_settings(self, update_data: UpdateSettingsRequest) -> AppSettings:
        current_dict = self._settings.model_dump()
        for k, v in update_data.model_dump(exclude_unset=True).items():
            if v is not None:
                current_dict[k] = v
        
        updated = AppSettings(**current_dict)
        self._ensure_storage_directories(updated.storage_directory)
        self._save_settings_to_disk(updated)
        self._settings = updated
        return self._settings

    def validate_directory(self, dir_path: str) -> ValidateDirectoryResponse:
        norm_path = os.path.abspath(dir_path)
        exists = os.path.exists(norm_path)
        writable = False

        if not exists:
            try:
                os.makedirs(norm_path, exist_ok=True)
                exists = True
            except Exception as e:
                return ValidateDirectoryResponse(
                    valid=False,
                    exists=False,
                    writable=False,
                    path=norm_path,
                    message=f"Không thể tạo thư mục: {str(e)}",
                )

        try:
            test_file = os.path.join(norm_path, ".write_test")
            with open(test_file, "w") as f:
                f.write("test")
            os.remove(test_file)
            writable = True
        except Exception as e:
            return ValidateDirectoryResponse(
                valid=False,
                exists=True,
                writable=False,
                path=norm_path,
                message=f"Thư mục không có quyền ghi: {str(e)}",
            )

        return ValidateDirectoryResponse(
            valid=True,
            exists=True,
            writable=True,
            path=norm_path,
            message="Thư mục hợp lệ và sẵn sàng lưu trữ.",
        )
