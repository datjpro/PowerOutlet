import os
import subprocess
import sys

# Ensure current working directory is in sys.path
sys.path.insert(0, os.path.abspath("."))

# Ensure UTF-8 output on Windows console
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

from fastapi.testclient import TestClient
from sidecar.app.main import app
from sidecar.app.services.ffmpeg_service import get_ffmpeg_path, extract_audio_16k_mono, get_media_metadata


def run_full_pipeline_tests():
    print("=" * 70)
    print("[*] BẮT ĐẦU KIỂM THỬ TOÀN DIỆN PIPELINE 5 BƯỚC (END-TO-END TEST)")
    print("=" * 70)

    client = TestClient(app)
    test_dir = os.path.abspath(os.path.join(os.getcwd(), "temp", "test_e2e"))
    os.makedirs(test_dir, exist_ok=True)

    # -------------------------------------------------------------
    # 1. Test Health & Settings Manager
    # -------------------------------------------------------------
    print("\n[1] Kiểm tra API Health & Settings Manager...")
    resp_health = client.get("/api/health")
    assert resp_health.status_code == 200, f"Lỗi Health: {resp_health.text}"
    print(f" -> Health Status: {resp_health.json()}")

    resp_settings = client.get("/api/settings")
    assert resp_settings.status_code == 200, f"Lỗi Settings GET: {resp_settings.text}"
    print(f" -> Current Storage Directory: {resp_settings.json().get('storage_directory')}")

    resp_val_dir = client.post("/api/settings/validate-dir", json={"directory_path": test_dir})
    assert resp_val_dir.status_code == 200
    assert resp_val_dir.json().get("valid") is True
    print(f" -> Validate Directory OK: {resp_val_dir.json().get('message')}")

    # -------------------------------------------------------------
    # 2. Tạo Synthetic Video File để kiểm thử
    # -------------------------------------------------------------
    ffmpeg_bin = get_ffmpeg_path()
    sample_video = os.path.join(test_dir, "sample_video_e2e.mp4")
    print(f"\n[2] Khởi tạo Video Test: {sample_video}")
    gen_cmd = [
        ffmpeg_bin,
        "-y",
        "-f", "lavfi",
        "-i", "testsrc=duration=5:size=1280x720:rate=30",
        "-f", "lavfi",
        "-i", "sine=frequency=440:duration=5",
        "-c:v", "libx264",
        "-c:a", "aac",
        sample_video,
    ]
    subprocess.run(gen_cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True)
    print(" -> Tạo Video Test 1280x720 5s thành công.")

    # -------------------------------------------------------------
    # 3. Test Phase 1: POST /api/prepare
    # -------------------------------------------------------------
    print("\n[3] Test POST /api/prepare (Trích xuất Audio 16kHz Mono)...")
    prepare_resp = client.post("/api/prepare", json={"video_path": sample_video, "output_dir": test_dir})
    assert prepare_resp.status_code == 200, f"Lỗi Prepare: {prepare_resp.text}"
    prep_data = prepare_resp.json()
    extracted_audio = prep_data.get("audio_path")
    assert os.path.exists(extracted_audio), "File audio bóc tách không tồn tại!"
    print(f" -> Extracted Audio: {extracted_audio}, Duration: {prep_data.get('duration')}s")

    # -------------------------------------------------------------
    # 4. Test Phase 1: POST /api/transcribe (Whisper STT)
    # -------------------------------------------------------------
    print("\n[4] Test POST /api/transcribe (faster-whisper)...")
    stt_resp = client.post("/api/transcribe", json={"audio_path": extracted_audio, "model_size": "tiny"})
    assert stt_resp.status_code == 200, f"Lỗi Transcribe: {stt_resp.text}"
    stt_data = stt_resp.json()
    print(f" -> Transcribe Success: {stt_data.get('success')}, Language: {stt_data.get('language')}")

    # Giả lập 2 phân đoạn chuẩn mẫu cho các bước dịch & TTS tiếp theo
    test_segments = [
        {
            "id": 1,
            "start": 0.0,
            "end": 2.5,
            "original_text": "你好，欢迎来到这个精彩的视频教程。",
            "translated_text": "",
        },
        {
            "id": 2,
            "start": 2.6,
            "end": 4.8,
            "original_text": "今天我们将学习如何自动翻译和配音视频。",
            "translated_text": "",
        },
    ]

    # -------------------------------------------------------------
    # 5. Test Phase 2: POST /api/translate (Google Free Translate)
    # -------------------------------------------------------------
    print("\n[5] Test POST /api/translate (Dịch thuật đa phân đoạn)...")
    translate_resp = client.post(
        "/api/translate",
        json={
            "segments": test_segments,
            "source_language": "zh",
            "target_language": "vi",
            "provider": "google_translate",
        },
    )
    assert translate_resp.status_code == 200, f"Lỗi Translate: {translate_resp.text}"
    trans_data = translate_resp.json()
    translated_segments = trans_data.get("segments", [])
    assert len(translated_segments) == 2
    for s in translated_segments:
        print(f" -> Segment #{s['id']} [{s['start']}s -> {s['end']}s]:")
        print(f"    Gốc : {s['original_text']}")
        print(f"    Dịch: {s['translated_text']}")
        assert len(s["translated_text"]) > 0, "Bản dịch bị rỗng!"

    # -------------------------------------------------------------
    # 6. Test Phase 3: POST /api/tts/preview-segment & POST /api/tts (Edge-TTS)
    # -------------------------------------------------------------
    print("\n[6] Test POST /api/tts (Tổng hợp Giọng đọc AI Microsoft Edge & Đồng bộ)...")
    
    # 6.1 Preview segment
    prev_resp = client.post(
        "/api/tts/preview-segment",
        json={
            "text": "Xin chào các bạn đã đến với video hướng dẫn.",
            "voice_id": "vi-VN-HoaiMyNeural",
            "speed_rate": 1.0,
        },
    )
    assert prev_resp.status_code == 200, f"Lỗi Preview TTS: {prev_resp.text}"
    print(f" -> Preview Segment Audio: {prev_resp.json().get('audio_path')}")

    # 6.2 Full timeline synthesis
    tts_resp = client.post(
        "/api/tts",
        json={
            "segments": translated_segments,
            "provider": "edge_tts",
            "voice_id": "vi-VN-HoaiMyNeural",
            "speed_rate": 1.0,
            "output_dir": test_dir,
        },
    )
    assert tts_resp.status_code == 200, f"Lỗi Full TTS: {tts_resp.text}"
    tts_data = tts_resp.json()
    master_audio = tts_data.get("full_audio_path")
    assert os.path.exists(master_audio), "Master audio track không tồn tại!"
    print(f" -> Master Synced Audio Track: {master_audio}")
    print(f" -> Generated Segment Items: {len(tts_data.get('segment_audios', []))}")

    # -------------------------------------------------------------
    # 7. Test Phase 4: POST /api/export (TikTok 9:16 + YouTube 16:9 + Subtitles)
    # -------------------------------------------------------------
    print("\n[7] Test POST /api/export (Muxing, Presets, Subtitles & Audio Ducking)...")
    
    # Export 1: Preset Original with subtitles & audio ducking
    export_resp_orig = client.post(
        "/api/export",
        json={
            "video_path": sample_video,
            "audio_path": master_audio,
            "segments": translated_segments,
            "preset": "original",
            "burn_subtitles": True,
            "duck_original_audio": True,
            "duck_volume_percent": 15,
            "output_dir": test_dir,
        },
    )
    assert export_resp_orig.status_code == 200, f"Lỗi Export Original: {export_resp_orig.text}"
    orig_export_data = export_resp_orig.json()
    orig_mp4 = orig_export_data.get("video_path")
    orig_srt = orig_export_data.get("srt_path")
    assert os.path.exists(orig_mp4), "File video xuất bản không tồn tại!"
    assert os.path.exists(orig_srt), "File subtitle .srt không tồn tại!"
    print(f" -> Export Original MP4: {orig_mp4}")
    print(f" -> Export SRT File: {orig_srt}")

    # Export 2: Preset TikTok 9:16
    export_resp_tiktok = client.post(
        "/api/export",
        json={
            "video_path": sample_video,
            "audio_path": master_audio,
            "segments": translated_segments,
            "preset": "tiktok_9_16",
            "burn_subtitles": False,
            "output_dir": test_dir,
        },
    )
    assert export_resp_tiktok.status_code == 200, f"Lỗi Export TikTok: {export_resp_tiktok.text}"
    tiktok_mp4 = export_resp_tiktok.json().get("video_path")
    assert os.path.exists(tiktok_mp4)
    meta_tiktok = get_media_metadata(tiktok_mp4)
    print(f" -> Export TikTok 9:16 MP4: {tiktok_mp4} (Resolution: {meta_tiktok.get('width')}x{meta_tiktok.get('height')})")
    assert meta_tiktok.get("width") == 1080 and meta_tiktok.get("height") == 1920, "Kích thước TikTok không chuẩn 1080x1920!"

    print("\n" + "=" * 70)
    print("[OK] TOÀN BỘ CÁC PHASE TỪ 0 ĐẾN 5 ĐÃ VƯỢT QUA KIỂM THỬ THÀNH CÔNG RỰC RỠ!")
    print("=" * 70)
    return True


if __name__ == "__main__":
    ok = run_full_pipeline_tests()
    if not ok:
        sys.exit(1)
