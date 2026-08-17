"use client";

import React, { useState } from "react";
import { usePipelineStore } from "@/stores/usePipelineStore";
import { sidecarApi } from "@/lib/api/sidecarClient";
import { Volume2, ArrowRight, ArrowLeft, Loader2, Sparkles, CheckCircle2, Music } from "lucide-react";
import { TTSProvider } from "@/types/pipeline";

export const TtsStep: React.FC = () => {
  const segments = usePipelineStore((state) => state.segments);
  const ttsProvider = usePipelineStore((state) => state.ttsProvider);
  const ttsVoiceId = usePipelineStore((state) => state.ttsVoiceId);
  const ttsSpeedRate = usePipelineStore((state) => state.ttsSpeedRate);
  const ttsAudioPath = usePipelineStore((state) => state.ttsAudioPath);
  const setTTSData = usePipelineStore((state) => state.setTTSData);
  const setCurrentStep = usePipelineStore((state) => state.setCurrentStep);
  const setError = usePipelineStore((state) => state.setError);

  const [loading, setLoading] = useState(false);
  const [provider, setProvider] = useState<TTSProvider>(ttsProvider || "google");
  const [voice, setVoice] = useState(ttsVoiceId || "vi-VN-Standard-A");
  const [speed, setSpeed] = useState(ttsSpeedRate || 1.0);

  const handleSynthesize = async () => {
    const validSegments = segments.filter((s) => s.translatedText.trim().length > 0);
    if (validSegments.length === 0) {
      setError("Vui lòng hoàn thành dịch thuật ở Bước 3 trước khi tạo giọng đọc.");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const payloadSegments = validSegments.map((s) => ({
        id: s.id,
        start: s.start,
        end: s.end,
        original_text: s.originalText,
        translated_text: s.translatedText,
      }));

      const res = await sidecarApi.synthesizeTTS({
        segments: payloadSegments,
        provider: provider,
        voice_id: voice,
        speed_rate: speed,
      });

      setTTSData({
        ttsProvider: provider,
        ttsVoiceId: voice,
        ttsSpeedRate: speed,
        ttsAudioPath: res.full_audio_path,
      });
    } catch (err: any) {
      setError(err.message || "Lỗi khi tổng hợp giọng đọc TTS");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Settings Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
              <Volume2 className="text-blue-500 w-6 h-6" />
              Bước 4: Lồng tiếng AI (Text-to-Speech)
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Tạo file audio tiếng Việt đồng bộ khớp chuẩn mốc thời gian của video gốc.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCurrentStep("translate")}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 rounded-lg transition-all"
          >
            <ArrowLeft className="w-4 h-4" /> Quay lại Bước 3
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-300">Nhà cung cấp TTS</label>
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value as TTSProvider)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-blue-500"
            >
              <option value="google">Google Cloud TTS</option>
              <option value="azure">Azure Neural TTS</option>
              <option value="elevenlabs">ElevenLabs</option>
              <option value="fpt">FPT.AI (Giọng Việt chuyên sâu)</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-300">Giọng đọc (Voice ID)</label>
            <select
              value={voice}
              onChange={(e) => setVoice(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-blue-500"
            >
              <option value="vi-VN-Standard-A">Nữ Miền Bắc (Standard-A)</option>
              <option value="vi-VN-Standard-B">Nam Miền Bắc (Standard-B)</option>
              <option value="vi-VN-Standard-C">Nữ Miền Nam (Standard-C)</option>
              <option value="vi-VN-Standard-D">Nam Miền Nam (Standard-D)</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-300">Tốc độ đọc: {speed}x</label>
            <input
              type="range"
              min="0.75"
              max="1.5"
              step="0.05"
              value={speed}
              onChange={(e) => setSpeed(parseFloat(e.target.value))}
              className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500 mt-3"
            />
          </div>
        </div>

        <button
          type="button"
          disabled={loading || segments.length === 0}
          onClick={handleSynthesize}
          className="w-full py-3.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 transition-all cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Đang tạo giọng đọc tiếng Việt và căn chỉnh sync...
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5" />
              Tạo Voice Lồng Tiếng Đồng Bộ
            </>
          )}
        </button>
      </div>

      {/* TTS Result Card */}
      {ttsAudioPath && (
        <div className="bg-emerald-950/30 border border-emerald-800/50 rounded-2xl p-6 shadow-xl flex items-center justify-between gap-4 animate-in fade-in slide-in-from-bottom-2">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-semibold text-emerald-300">Đã tạo hoàn tất bản lồng tiếng tiếng Việt!</h3>
              <p className="text-xs text-slate-400 mt-1">File audio: <span className="font-mono text-slate-300">{ttsAudioPath}</span></p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCurrentStep("export")}
            className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-emerald-600/20 transition-all shrink-0 cursor-pointer"
          >
            Tiếp tục sang Xuất Video
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
