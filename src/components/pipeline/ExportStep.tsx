"use client";

import React, { useState } from "react";
import { usePipelineStore } from "@/stores/usePipelineStore";
import { sidecarApi } from "@/lib/api/sidecarClient";
import { Share2, ArrowLeft, Loader2, Sparkles, CheckCircle2, Film, FileText, Smartphone, Tv } from "lucide-react";
import { ExportPreset } from "@/types/pipeline";

export const ExportStep: React.FC = () => {
  const videoPath = usePipelineStore((state) => state.videoPath);
  const ttsAudioPath = usePipelineStore((state) => state.ttsAudioPath);
  const segments = usePipelineStore((state) => state.segments);
  const exportPreset = usePipelineStore((state) => state.exportPreset);
  const burnSubtitles = usePipelineStore((state) => state.burnSubtitles);
  const exportVideoPath = usePipelineStore((state) => state.exportVideoPath);
  const exportSrtPath = usePipelineStore((state) => state.exportSrtPath);
  const setExportSettings = usePipelineStore((state) => state.setExportSettings);
  const setCurrentStep = usePipelineStore((state) => state.setCurrentStep);
  const setError = usePipelineStore((state) => state.setError);

  const [loading, setLoading] = useState(false);
  const [preset, setPreset] = useState<ExportPreset>(exportPreset || "original");
  const [burnSubs, setBurnSubs] = useState(burnSubtitles);

  const handleExport = async () => {
    if (!videoPath) {
      setError("Thiếu file video gốc từ Bước 1.");
      return;
    }
    if (!ttsAudioPath) {
      setError("Thiếu file lồng tiếng tiếng Việt từ Bước 4.");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const payloadSegments = segments
        .filter((s) => s.translatedText.trim().length > 0)
        .map((s) => ({
          id: s.id,
          start: s.start,
          end: s.end,
          original_text: s.originalText,
          translated_text: s.translatedText,
        }));

      const res = await sidecarApi.exportVideo({
        video_path: videoPath,
        audio_path: ttsAudioPath,
        segments: payloadSegments,
        preset: preset,
        burn_subtitles: burnSubs,
      });

      setExportSettings({
        exportPreset: preset,
        burnSubtitles: burnSubs,
        exportVideoPath: res.video_path,
        exportSrtPath: res.srt_path || "",
      });
    } catch (err: any) {
      setError(err.message || "Lỗi trong quá trình xuất video");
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
              <Share2 className="text-blue-500 w-6 h-6" />
              Bước 5: Xuất bản Video & Phụ đề (.SRT)
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Ghép hình ảnh video gốc với giọng đọc tiếng Việt mới và xuất file phụ đề đồng bộ.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCurrentStep("tts")}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 rounded-lg transition-all"
          >
            <ArrowLeft className="w-4 h-4" /> Quay lại Bước 4
          </button>
        </div>

        {/* Presets */}
        <div className="space-y-3">
          <label className="text-xs font-medium text-slate-300">Chọn định dạng xuất bản (Platform Preset)</label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => setPreset("original")}
              className={`p-4 rounded-xl border text-left flex items-start gap-3 transition-all ${
                preset === "original"
                  ? "bg-blue-600/10 border-blue-500 text-blue-300"
                  : "bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700"
              }`}
            >
              <Film className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-slate-200">Tỷ lệ gốc</p>
                <p className="text-xs text-slate-400 mt-0.5">Giữ nguyên kích thước và tỷ lệ video ban đầu</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setPreset("tiktok_9_16")}
              className={`p-4 rounded-xl border text-left flex items-start gap-3 transition-all ${
                preset === "tiktok_9_16"
                  ? "bg-blue-600/10 border-blue-500 text-blue-300"
                  : "bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700"
              }`}
            >
              <Smartphone className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-slate-200">TikTok / Shorts (9:16)</p>
                <p className="text-xs text-slate-400 mt-0.5">Khung dọc tối ưu hóa cho nền tảng video ngắn</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setPreset("youtube_16_9")}
              className={`p-4 rounded-xl border text-left flex items-start gap-3 transition-all ${
                preset === "youtube_16_9"
                  ? "bg-blue-600/10 border-blue-500 text-blue-300"
                  : "bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700"
              }`}
            >
              <Tv className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-slate-200">YouTube Chuẩn (16:9)</p>
                <p className="text-xs text-slate-400 mt-0.5">Khung ngang tiêu chuẩn độ phân giải cao</p>
              </div>
            </button>
          </div>
        </div>

        {/* Subtitle Options */}
        <div className="pt-2">
          <label className="flex items-center gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={burnSubs}
              onChange={(e) => setBurnSubs(e.target.checked)}
              className="w-4 h-4 text-blue-600 bg-slate-950 border-slate-800 rounded focus:ring-blue-500 focus:ring-2"
            />
            <span className="text-sm text-slate-300">
              Hardcode / Burn phụ đề trực tiếp vào video (Khuyến nghị bật nếu xuất cho TikTok)
            </span>
          </label>
        </div>

        <button
          type="button"
          disabled={loading || !videoPath || !ttsAudioPath}
          onClick={handleExport}
          className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition-all cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Đang xuất video qua FFmpeg...
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5" />
              Bắt đầu Xuất Video Hoàn Thiện
            </>
          )}
        </button>
      </div>

      {/* Export Result Card */}
      {exportVideoPath && (
        <div className="bg-emerald-950/30 border border-emerald-800/50 rounded-2xl p-6 shadow-xl space-y-4 animate-in fade-in slide-in-from-bottom-2">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-emerald-300">Xuất video thành công!</h3>
              <p className="text-xs text-slate-400 mt-1">
                Video mới: <span className="font-mono text-slate-200">{exportVideoPath}</span>
              </p>
              {exportSrtPath && (
                <p className="text-xs text-slate-400 mt-0.5">
                  Phụ đề SRT: <span className="font-mono text-slate-200">{exportSrtPath}</span>
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
