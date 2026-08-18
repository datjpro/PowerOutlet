import os
import subprocess
import sys

# Ensure UTF-8 output on Windows console
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

from fastapi.testclient import TestClient
from sidecar.app.main import app
from sidecar.app.services.ffmpeg_service import get_ffmpeg_path, extract_audio_16k_mono, get_media_metadata
from sidecar.app.services.whisper_service import WhisperManager

def run_tests():
    print("=" * 60)
    print("[*] BAT DAU KIEM THU BACKEND PHASE 1 (Prepare & STT)")
    print("=" * 60)

    # Step 1: Check FFmpeg availability
    ffmpeg_bin = get_ffmpeg_path()
    print(f"\n[1] Kiem tra FFmpeg Binary: {ffmpeg_bin}")
    assert os.path.exists(ffmpeg_bin) or ffmpeg_bin == "ffmpeg", "FFmpeg khong ton tai!"
    print(" -> FFmpeg OK")

    # Step 2: Tao 1 file video synthetic (4 giay, am thanh sin 440Hz) de test FFmpeg
    test_dir = os.path.join(os.getcwd(), "temp", "test_phase1")
    os.makedirs(test_dir, exist_ok=True)
    sample_video = os.path.join(test_dir, "sample_test_video.mp4")
    extracted_wav = os.path.join(test_dir, "sample_extracted_16k.wav")

    print(f"\n[2] Tao video test mau: {sample_video}")
    gen_cmd = [
        ffmpeg_bin,
        "-y",
        "-f", "lavfi",
        "-i", "testsrc=duration=4:size=640x360:rate=30",
        "-f", "lavfi",
        "-i", "sine=frequency=440:duration=4",
        "-c:v", "libx264",
        "-c:a", "aac",
        sample_video,
    ]
    gen_res = subprocess.run(gen_cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if gen_res.returncode != 0:
        print(f"Loi khi tao video test: {gen_res.stderr}")
        return False
    print(" -> Tao video test thanh cong.")

    # Step 3: Test Audio Extraction 16kHz mono & Metadata
    print(f"\n[3] Test trich xuat am thanh 16kHz mono...")
    extract_audio_16k_mono(sample_video, extracted_wav)
    assert os.path.exists(extracted_wav), "File audio trich xuat khong ton tai!"
    
    meta = get_media_metadata(sample_video)
    print(f" -> Metadata Video: Duration={meta.get('duration')}s, Width={meta.get('width')}, Height={meta.get('height')}, FPS={meta.get('fps')}")
    assert meta.get("duration", 0) > 0, "Khong doc duoc duration video!"

    # Step 4: Test FastAPI Endpoint /api/prepare
    print(f"\n[4] Test API POST /api/prepare...")
    client = TestClient(app)
    prepare_payload = {
        "video_path": sample_video,
        "output_dir": test_dir
    }
    resp = client.post("/api/prepare", json=prepare_payload)
    print(f" -> Prepare Response Code: {resp.status_code}")
    assert resp.status_code == 200, f"Loi API prepare: {resp.text}"
    prepare_json = resp.json()
    print(f" -> Response Data: success={prepare_json.get('success')}, audio_path={prepare_json.get('audio_path')}")

    # Step 5: Test faster-whisper Model Loading & Transcription
    print(f"\n[5] Test faster-whisper STT voi model 'tiny'...")
    whisper_mgr = WhisperManager.get_instance()
    print(f" -> Device su dung: {whisper_mgr.device} ({whisper_mgr.compute_type})")
    
    progress_records = []
    def on_progress(pct, msg, seg):
        progress_records.append((pct, msg))
        print(f"    [STT Progress {pct}%]: {msg}")

    lang, duration, segments = whisper_mgr.transcribe(
        audio_path=extracted_wav,
        model_size="tiny",
        progress_callback=on_progress,
    )
    print(f" -> Ket qua STT: Detected Language={lang}, Duration={duration:.2f}s, So doan={len(segments)}")

    # Step 6: Test API POST /api/transcribe
    print(f"\n[6] Test API POST /api/transcribe...")
    transcribe_payload = {
        "audio_path": extracted_wav,
        "model_size": "tiny"
    }
    resp_stt = client.post("/api/transcribe", json=transcribe_payload)
    print(f" -> Transcribe Response Code: {resp_stt.status_code}")
    assert resp_stt.status_code == 200, f"Loi API transcribe: {resp_stt.text}"
    stt_json = resp_stt.json()
    print(f" -> Response Data: success={stt_json.get('success')}, segments count={len(stt_json.get('segments', []))}")

    print("\n" + "=" * 60)
    print("[OK] TAT CA CAC TEST CHO PHASE 1 DA HOAN THANH XUAT SAC!")
    print("=" * 60)
    return True

if __name__ == "__main__":
    success = run_tests()
    if not success:
        sys.exit(1)
