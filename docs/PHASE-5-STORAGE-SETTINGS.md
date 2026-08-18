# Phase 5 — Persistent Storage & Application Settings

## Overview
Phase 5 addresses user-customizable storage locations and system preferences. The user can configure where videos, temporary audio tracks, transcripts, and final exports are saved.

## Configuration Model (`config.json`)
The configuration is persisted in a deterministic location (defaulting to the project root / user home directory):

```json
{
  "storage_directory": "D:/Demo/PowerOutlet/temp",
  "openai_api_key": "",
  "anthropic_api_key": "",
  "gemini_api_key": "",
  "default_tts_provider": "edge_tts",
  "default_tts_voice": "vi-VN-HoaiMyNeural",
  "default_export_preset": "original",
  "audio_ducking_enabled": true,
  "audio_ducking_volume_percent": 15,
  "whisper_default_model": "base"
}
```

## Settings API Endpoints
- `GET /api/settings`: Fetch current active configurations.
- `POST /api/settings`: Update settings and persist to `config.json`.
- `POST /api/settings/validate-dir`: Verify directory existence and write permissions.
