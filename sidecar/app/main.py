import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sidecar.app.routers import (
    health_router,
    prepare_router,
    transcribe_router,
    translate_router,
    tts_router,
    export_router,
    settings_router,
    ws_router,
)
from sidecar.app.services.whisper_service import WhisperManager


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Whisper model initialization or pre-warming (lazy/preload)
    preload = os.getenv("PRELOAD_WHISPER", "false").lower() == "true"
    model_size = os.getenv("WHISPER_MODEL_SIZE", "large-v3-turbo")
    if preload:
        print(f"[PowerOutlet Sidecar] Preloading Whisper model ({model_size})...")
        try:
            WhisperManager.get_instance().load_model(model_size)
            print("[PowerOutlet Sidecar] Whisper model ready in RAM.")
        except Exception as e:
            print(f"[PowerOutlet Sidecar] Warning: Whisper preloading skipped/failed: {e}")
    else:
        print("[PowerOutlet Sidecar] Whisper will be loaded on first transcription request.")

    yield
    # Shutdown
    print("[PowerOutlet Sidecar] Shutting down...")


app = FastAPI(
    title="PowerOutlet Desktop Sidecar API",
    description="Video localization & dubbing engine for PowerOutlet",
    version="0.1.0",
    lifespan=lifespan,
)

# CORS Configuration for Tauri WebView
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(health_router, prefix="/api")
app.include_router(settings_router, prefix="/api")
app.include_router(prepare_router, prefix="/api")
app.include_router(transcribe_router, prefix="/api")
app.include_router(translate_router, prefix="/api")
app.include_router(tts_router, prefix="/api")
app.include_router(export_router, prefix="/api")
app.include_router(ws_router)


if __name__ == "__main__":
    import uvicorn

    host = os.getenv("SIDECAR_HOST", "127.0.0.1")
    port = int(os.getenv("SIDECAR_PORT", "8000"))
    uvicorn.run("sidecar.app.main:app", host=host, port=port, reload=True)
