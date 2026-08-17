# AGENTS.md — VidTranslate Desktop

> This file is the "constitution" for any AI agent (Claude Code, Cursor, Copilot...) working
> on this repo. Read it carefully before generating code. If there's a conflict between a
> user request in a chat session and the rules here, **this file takes priority**, unless the
> user explicitly says "ignore AGENTS.md".

---

## 1. Project Overview

**Name:** VidTranslate Desktop
**Description:** Desktop app that helps creators localize Chinese/international videos into
Vietnamese (transcription → translation → dubbing) for TikTok / YouTube / YouTube Shorts.

**Business pipeline (must follow this exact order, each step is an independent job that can
be re-run on its own without restarting from scratch):**

```
Prepare → Transcription (STT) → Translation → Text-to-Speech → Export
```

| Step | Input | Output | Technical notes |
|---|---|---|---|
| Prepare | video file / URL | 16kHz mono WAV audio | use `yt-dlp` (if URL) + `ffmpeg -vn -acodec pcm_s16le -ar 16000 -ac 1` |
| Transcription | WAV audio | transcript JSON (segments with word-level timestamps) | `faster-whisper` (CTranslate2), model `large-v3` or `large-v3-turbo` |
| Translation | transcript JSON | translated JSON (segments/timestamps preserved) | LLM-based, translate per segment, never the whole block at once |
| TTS | translated JSON | Vietnamese audio track | Google Cloud TTS / Azure Neural / ElevenLabs / FPT.AI — must be configurable |
| Export | original video + new audio | final video file + .srt | FFmpeg mux, with platform presets (TikTok 9:16, YouTube 16:9) |

**Core UX principle:** the pipeline must be **editable** — the user can edit the transcript /
translation between steps before running the next one. Do not build a "one-click black box."

---

## 2. Tech Stack (fixed, do not change without confirmation)

| Layer | Technology | Rationale |
|---|---|---|
| Desktop shell | **Tauri v2** (Rust) | lightweight, uses OS-native WebView instead of bundling Chromium |
| Frontend | **Next.js** (App Router) + TypeScript + TailwindCSS | reuses a familiar stack |
| Package manager | **pnpm** | fast, disk-efficient via content-addressable store |
| AI/processing engine | **Python (FastAPI)** packaged as a sidecar binary with PyInstaller | faster-whisper, ffmpeg wrapper, TTS API calls |
| Media processing | **FFmpeg** (via sidecar, or `ffmpeg-sidecar` crate if needed from Rust) | industry standard |
| STT | `faster-whisper` (CTranslate2) | ~4x faster than vanilla Whisper, GPU (CUDA) support |
| Translation | LLM API (Claude/GPT-4o) or Google Translate API (fallback) | context-aware translation, preserves tone |
| TTS | Google Cloud TTS / Azure Neural TTS / ElevenLabs / FPT.AI (pluggable) | selectable via config |
| IPC | Tauri sidecar (HTTP/WebSocket to a local FastAPI server, NOT a one-shot CLI spawn per job) | keeps the model loaded in RAM between jobs, supports progress streaming |

**Do not use:** Electron, npm (use pnpm instead), spawning the Python process as a one-shot
CLI per request (too slow — the Whisper model would reload every time).

---

## 3. Directory Structure

```
vidtranslate/
├── src/                      # Next.js frontend (App Router)
│   ├── app/
│   ├── components/
│   ├── lib/                  # calls to Tauri commands, sidecar HTTP client
│   ├── stores/                # state management (Zustand recommended)
│   └── types/                 # shared frontend TypeScript types
├── src-tauri/
│   ├── src/                  # Rust: IPC commands, sidecar lifecycle management
│   ├── capabilities/         # permissions/capabilities JSON
│   ├── binaries/             # built sidecar binaries (per target-triple)
│   └── tauri.conf.json
├── sidecar/                  # Python FastAPI source (build into a binary before bundling)
│   ├── app/
│   │   ├── main.py
│   │   ├── routers/          # prepare.py, transcribe.py, translate.py, tts.py, export.py
│   │   ├── services/         # actual logic (whisper_service, translate_service, tts_service...)
│   │   └── models/           # Pydantic schemas
│   ├── requirements.txt
│   └── build.spec            # PyInstaller spec
├── docs/                      # AGENTS.md, DESIGN.md, PHASE-*.md
├── AGENTS.md                  # this file
├── DESIGN.md                  # colors, detailed UI spec (if any)
└── README.md
```

---

## 4. Code Conventions

### 4.1 TypeScript / Next.js (frontend)
- TypeScript strict mode is mandatory. No `any` unless commented with a justification.
- Components: functional components + hooks only. No class components.
- State management: **Zustand** for global state (job queue, pipeline state). Local state
  uses `useState`/`useReducer`.
- Styling: TailwindCSS only. No parallel CSS modules unless a complex animation needs custom
  keyframes.
- Calling Tauri commands / sidecar: always through the `src/lib/api/*.ts` layer — never call
  `invoke()` or `fetch()` directly inside a component.
- File naming: `kebab-case.tsx` for components, `camelCase.ts` for utils/libs.

### 4.2 Rust (Tauri core)
- Format with `cargo fmt`, lint with `cargo clippy` before committing — no warnings allowed.
- Every Tauri command must return `Result<T, String>` (or a serializable custom error type);
  never `unwrap()`/`panic!()` inside a command handler.
- Sidecar lifecycle (spawning/killing the FastAPI server) is managed centrally in one module
  (`src-tauri/src/sidecar_manager.rs`) — do not scatter spawn logic across multiple places.

### 4.3 Python (sidecar)
- Format with `black`, lint with `ruff`.
- Type hints are mandatory for every public function (so FastAPI can generate a correct
  OpenAPI schema).
- Each pipeline step (transcribe/translate/tts/export) gets its own router + its own service —
  do not cram logic into `main.py`.
- The AI model (Whisper) is loaded **once at server startup**, never reloaded per request.
- Long-running jobs (transcribe/tts) report progress via WebSocket or Server-Sent Events — do
  not make the frontend guess via aggressive polling.

### 4.4 General
- Never hardcode API keys — use environment variables / Tauri secure storage.
- Every "magic" value (magic numbers like sample rate 16000, timeout 300s...) must be a named
  constant with an explanatory comment.
- Prefer concrete values (exact pixels, hex colors, seconds) over vague descriptions when
  writing specs/UI — never write "light blue," write `#93C5FD`.

---

## 5. Git Workflow — Commit Messages in Vietnamese

**Everything in this repo (code, comments, docs, AGENTS.md/DESIGN.md, UI copy) stays in
English, EXCEPT git commit messages and PR titles/descriptions, which must be written in
Vietnamese.**

### 5.1 Branches
- `main` — always in a working state, never commit directly here.
- `develop` — integration branch, feature branches merge here before going to `main`.
- Feature branch: `feature/<ten-tinh-nang>` — e.g. `feature/whisper-transcribe`,
  `feature/tts-google-cloud`.
- Bugfix branch: `fix/<mo-ta-ngan>` — e.g. `fix/audio-sync-drift`.
- Spike/chore branch: `chore/<mo-ta>` — e.g. `chore/setup-tauri-sidecar`.

### 5.2 Commit Messages (tiếng Việt) — theo chuẩn Conventional Commits

```
<type>(<phạm-vi>): <mô tả ngắn gọn bằng tiếng Việt>

[phần thân giải thích chi tiết hơn nếu cần — bằng tiếng Việt]

[footer: đóng issue, breaking change...]
```

**Các loại `type` được dùng (giữ nguyên tiếng Anh, chuẩn Conventional Commits):**

| type | Khi nào dùng |
|---|---|
| `feat` | thêm tính năng mới |
| `fix` | sửa lỗi |
| `refactor` | tái cấu trúc code, không đổi hành vi |
| `perf` | tối ưu hiệu năng |
| `docs` | chỉ sửa tài liệu (AGENTS.md, README, DESIGN.md...) |
| `style` | format code, không đổi logic |
| `test` | thêm/sửa test |
| `chore` | việc lặt vặt (cập nhật dependency, cấu hình build...) |
| `ci` | thay đổi pipeline CI/CD |

**Ví dụ commit hợp lệ:**
```
feat(transcribe): thêm hỗ trợ chọn model Whisper (large-v3 / turbo) từ UI

fix(tts): sửa lỗi audio bị lệch timestamp khi câu dịch dài hơn câu gốc quá 30%

refactor(sidecar): tách logic gọi FFmpeg ra service riêng, không gộp trong router

docs: cập nhật AGENTS.md phần quy tắc Rust command error handling

chore(deps): nâng cấp faster-whisper lên 1.x
```

**Quy tắc bắt buộc:**
- Dòng tiêu đề ≤ 72 ký tự.
- Không commit chung nhiều việc không liên quan trong 1 commit.
- Không dùng commit message kiểu "update", "fix bug", "wip" — luôn mô tả rõ đã làm gì.
- Mỗi commit phải build được (không commit code lỗi biên dịch/lỗi lint).

### 5.3 Pull Requests (tiêu đề & mô tả bằng tiếng Việt)
- Tiêu đề PR theo cùng format với commit (`feat(...): ...`).
- Mô tả PR bắt buộc có: **Mục đích thay đổi**, **Cách test**, **Ảnh hưởng** (nếu đổi pipeline
  hoặc breaking change).
- PR vào `main` bắt buộc phải build pass trên cả 3 nền tảng (Windows/macOS/Linux) nếu có CI.
- Không tự merge PR của chính mình khi làm việc nhóm — cần ít nhất 1 review (áp dụng khi có
  người review; nếu làm solo thì tự kiểm tra checklist trước khi merge).

### 5.4 Files Never Committed
- `node_modules/`, `src-tauri/target/`, `sidecar/build/`, `sidecar/dist/`
- Downloaded AI models (`*.bin`, `*.pt`, `models/` folder) — too heavy for git; use
  download-on-first-run, or Git LFS if versioning is strictly required.
- `.env` files, API keys, credentials — always in `.gitignore`, only commit `.env.example`.
- Heavy sample video/audio test files — keep in `test-assets/` and add to `.gitignore`, or use
  Git LFS if the team needs to share them.

---

## 6. Rules Specific to AI Agents (Claude Code, Cursor...)

1. **Always read AGENTS.md and DESIGN.md (if present) before generating code** for any phase.
2. **Never change the tech stack** locked in section 2 on your own. If a change seems
   necessary, ask the user first — don't decide unilaterally.
3. **Append, don't rewrite**: when updating AGENTS.md/DESIGN.md, add new sections instead of
   rewriting the whole file, unless explicitly asked to.
4. **Every phase of generated code must come with a sample commit message** in Vietnamese
   following section 5.2, ready for the user to copy.
5. **Never generate code with hardcoded API keys** — always use environment variables and
   note the required variable name in `.env.example`.
6. **When generating Python sidecar code**, always separate router/service/model per the
   structure in section 3 — never mix AI processing logic into a router file.
7. **When generating Rust code for Tauri commands**, never use `unwrap()`/`panic!()`; always
   return a `Result` with a clear error message. User-facing error strings shown in the UI
   should be in Vietnamese since the app's end users are Vietnamese creators — but the code
   itself and all comments stay in English.
8. **If a task belongs to a specific phase** (Phase 0: setup, Phase 1: STT, Phase 2:
   translation, Phase 3: TTS + sync, Phase 4: export), only code within that phase's scope —
   don't jump ahead to later phases unless explicitly asked.

---

## 7. Checklist Before Merging into `main`

- [ ] `cargo clippy` has no warnings (Rust)
- [ ] `ruff check` + `black --check` pass (Python sidecar)
- [ ] `tsc --noEmit` passes, no TypeScript errors (frontend)
- [ ] `pnpm build` and `pnpm tauri build` succeed on at least one target platform
- [ ] Manual test of all 5 pipeline steps with one sample video (Chinese → Vietnamese)
- [ ] No API keys/secrets accidentally committed
- [ ] Commit messages follow Conventional Commits in Vietnamese (section 5.2)
- [ ] AGENTS.md/DESIGN.md updated if architecture/tech stack changed

---

*This file will be updated (appended to) as the project progresses through phases. Current
version: v1.0 — initial project setup.*
