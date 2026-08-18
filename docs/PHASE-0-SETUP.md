# Phase 0 — Setup & IPC Architecture

## Overview
Phase 0 establishes the cross-platform Tauri v2 desktop shell, Next.js frontend, and Python FastAPI AI engine sidecar.

## Architecture
- **Desktop Host:** Tauri v2 with Rust IPC commands and sidecar process management (`src-tauri/src/sidecar_manager.rs`).
- **Frontend:** Next.js 15 App Router, TypeScript, TailwindCSS, Zustand state store.
- **Sidecar:** Python FastAPI running on port 8000 (or dynamic port via env/config).
- **Communication:**
  - REST endpoints for discrete operations (`/api/prepare`, `/api/transcribe`, `/api/translate`, `/api/tts`, `/api/export`, `/api/settings`).
  - WebSocket (`/api/ws/progress`) for real-time progress broadcast (0-100% with status messages).

## File Structure
- `src-tauri/src/lib.rs` & `sidecar_manager.rs`
- `sidecar/app/main.py`
- `src/lib/api/sidecarClient.ts`
- `src/stores/usePipelineStore.ts`
