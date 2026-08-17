# ⚡ PowerOutlet

> **PowerOutlet** là ứng dụng desktop hiệu năng cao, dung lượng nhẹ giúp các nhà sáng tạo nội dung tự động hóa quy trình chuyển ngữ và lồng tiếng video quốc tế (đặc biệt là video tiếng Trung) sang tiếng Việt (Transcription → Dịch thuật → Lồng tiếng AI) tối ưu cho TikTok, YouTube và YouTube Shorts.

---

## ✨ Tính Năng Nổi Bật

- **Quy trình xử lý 5 bước độc lập & cho phép can thiệp (Editable Pipeline)**:
  1. **Chuẩn bị (Prepare)**: Tải video/URL và trích xuất âm thanh chuẩn mono WAV 16kHz (`yt-dlp` + `FFmpeg`).
  2. **Nhận diện giọng nói (STT)**: Chuyển giọng nói thành văn bản kèm timestamp chi tiết từng từ với `faster-whisper` (CTranslate2).
  3. **Dịch thuật (Translation)**: Dịch ngữ cảnh theo từng phân đoạn (segment) bằng LLM (Claude / GPT-4o) giữ nguyên mốc thời gian.
  4. **Lồng tiếng AI (TTS)**: Tạo giọng đọc tiếng Việt tự nhiên, đa dạng giọng đọc (Google Cloud TTS, Azure Neural, ElevenLabs, FPT.AI).
  5. **Xuất video (Export)**: Ghép video và âm thanh mới với các preset chuẩn nền tảng (TikTok 9:16, YouTube 16:9), hỗ trợ xuất file phụ đề `.srt`.
- **Trải nghiệm chỉnh sửa linh hoạt**: Cho phép người dùng xem trước và trực tiếp chỉnh sửa văn bản/bản dịch giữa các bước trước khi chạy tiếp.
- **Tối ưu hiệu năng**: Giao diện nhẹ với Tauri v2 (Rust) kết hợp Sidecar Python (FastAPI) giữ AI model trực tiếp trên RAM.

---

## 🛠️ Công Nghệ Sử Dụng (Tech Stack)

- **Desktop Shell**: [Tauri v2](https://v2.tauri.app/) (Rust)
- **Frontend**: [Next.js](https://nextjs.org/) (App Router), [TypeScript](https://www.typescriptlang.org/), [TailwindCSS](https://tailwindcss.com/)
- **Quản lý State**: [Zustand](https://zustand-demo.pmnd.rs/)
- **Quản lý Package**: [pnpm](https://pnpm.io/)
- **Engine AI & Xử lý media (Sidecar)**: Python ([FastAPI](https://fastapi.tiangolo.com/)), `faster-whisper`, `FFmpeg`, `yt-dlp`

---

## 📁 Cấu Trúc Thư Mục

```text
PowerOutlet/
├── src/                  # Frontend Next.js (App Router)
│   ├── app/              # Giao diện & Pages
│   ├── components/       # Component tái sử dụng
│   ├── lib/api/          # Gọi Tauri IPC & Sidecar HTTP client
│   └── stores/           # Quản lý state toàn cục (Zustand)
├── src-tauri/            # Tauri v2 backend (Rust)
│   ├── src/              # Xử lý IPC & Quản lý vòng đời Sidecar
│   └── tauri.conf.json   # Cấu hình ứng dụng Tauri
├── sidecar/              # Python FastAPI engine (STT, TTS, FFmpeg)
│   ├── app/routers/      # API endpoints (transcribe, translate, tts, export)
│   └── app/services/     # Logic xử lý AI model & Audio
└── docs/                 # Tài liệu dự án & quy chuẩn phát triển
```

---

## 🚀 Hướng Dẫn Cài Đặt & Chạy

### Yêu cầu môi trường

- [Node.js](https://nodejs.org/) (>= 18) & [pnpm](https://pnpm.io/)
- [Rust & Cargo](https://www.rust-lang.org/)
- [Python](https://www.python.org/) (>= 3.10)
- [FFmpeg](https://ffmpeg.org/) đã được cài đặt và thêm vào PATH của hệ thống

### Các bước cài đặt

1. **Clone repository:**
   ```bash
   git clone https://github.com/datjpro/PowerOutlet.git
   cd PowerOutlet
   ```

2. **Cài đặt dependencies frontend:**
   ```bash
   pnpm install
   ```

3. **Cấu hình biến môi trường:**
   ```bash
   cp .env.example .env
   # Điền các API Key cần thiết (OpenAI/Anthropic, TTS Providers)
   ```

4. **Chạy ở chế độ Development:**
   ```bash
   # Chạy đồng thời Next.js frontend và cửa sổ desktop Tauri
   pnpm tauri dev
   ```

5. **Build ứng dụng:**
   ```bash
   pnpm tauri build
   ```

---

## 👤 Tác Giả

- **Tác giả**: Đạt ([@datjpro](https://github.com/datjpro))
- **Dự án**: PowerOutlet
- **Giấy phép**: MIT
