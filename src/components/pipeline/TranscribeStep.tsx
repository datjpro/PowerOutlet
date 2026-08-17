"use client";

import React, { useState } from "react";
import { usePipelineStore } from "@/stores/usePipelineStore";
import { sidecarApi } from "@/lib/api/sidecarClient";
import { Mic, ArrowRight, ArrowLeft, Loader2, Sparkles, Clock, Edit3 } from "lucide-react";

export const TranscribeStep: React.FC = () => {
  const audioPath = usePipelineStore((state) => state.audioPath);
  const segments = usePipelineStore((state) => state.segments);
  const sourceLanguage = usePipelineStore((state) => state.sourceLanguage);
  const whisperModel = usePipelineStore((state) => state.whisperModel);
  const setTranscribeData = usePipelineStore((state) => state.setTranscribeData);
  const updateSegmentOriginalText = usePipelineStore((state) => state.updateSegmentOriginalText);
  const setCurrentStep = usePipelineStore((state) => state.setCurrentStep);
  const setError = usePipelineStore((state) => state.setError);

  const [loading, setLoading] = useState(false);
  const [model, setModel] = useState(whisperModel || "large-v3-turbo");
  const [language, setLanguage] = useState(sourceLanguage || "zh");

  const handleTranscribe = async () => {
    if (!audioPath) {
      setError("Vui lòng thực hiện Bước 1 (Trích xuất âm thanh) trước.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await sidecarApi.transcribeAudio({
        audio_path: audioPath,
        language: language === "auto" ? undefined : language,
        model_size: model,
      });

      const formattedSegments = (res.segments || []).map((s: any) => ({
        id: s.id,
        start: s.start,
        end: s.end,
        originalText: s.text,
        translatedText: "",
        words: s.words,
      }));

      setTranscribeData({
        sourceLanguage: res.language || language,
        whisperModel: model,
        segments: formattedSegments,
      });
    } catch (err: any) {
      setError(err.message || "Lỗi trong quá trình nhận diện giọng nói");
    } finally {
      setLoading(false);
    }
  };

  const formatSeconds = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = (sec % 60).toFixed(1);
    return `${m}:${Number(s) < 10 ? "0" : ""}${s}`;
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Configuration Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
              <Mic className="text-blue-500 w-6 h-6" />
              Bước 2: Nhận diện giọng nói (STT - Faster Whisper)
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Chuyển đổi âm thanh sang văn bản kèm mốc thời gian chi tiết từng từ. Model được lưu trực tiếp trên RAM.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCurrentStep("prepare")}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 rounded-lg transition-all"
          >
            <ArrowLeft className="w-4 h-4" /> Quay lại Bước 1
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-300">Chọn Whisper Model</label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-blue-500"
            >
              <option value="large-v3-turbo">large-v3-turbo (Tối ưu tốc độ & độ chính xác cao)</option>
              <option value="large-v3">large-v3 (Chính xác tối đa)</option>
              <option value="medium">medium (Cân bằng nhẹ)</option>
              <option value="small">small (Dành cho máy cấu hình yếu)</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-300">Ngôn ngữ gốc của Video</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-blue-500"
            >
              <option value="zh">Tiếng Trung (Chinese - zh)</option>
              <option value="en">Tiếng Anh (English - en)</option>
              <option value="auto">Tự động nhận diện (Auto-detect)</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          disabled={loading || !audioPath}
          onClick={handleTranscribe}
          className="w-full py-3.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 transition-all cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Đang chạy Whisper STT (vui lòng chờ)...
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5" />
              Bắt đầu Nhận diện Phân đoạn
            </>
          )}
        </button>
      </div>

      {/* Editable Segments Table */}
      {segments.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-slate-100 flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-emerald-400" />
                Danh sách phân đoạn ({segments.length} câu)
              </h3>
              <p className="text-xs text-slate-400">
                Bạn có thể sửa trực tiếp văn bản gốc bên dưới để đảm bảo bản dịch chuẩn xác nhất.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCurrentStep("translate")}
              className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-blue-600/20 transition-all cursor-pointer"
            >
              Tiếp tục sang Dịch thuật
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="max-h-[460px] overflow-y-auto space-y-2.5 pr-2">
            {segments.map((seg) => (
              <div
                key={seg.id}
                className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5 flex items-start gap-3 hover:border-slate-700 transition-colors"
              >
                <span className="text-xs font-mono text-slate-500 pt-2 shrink-0 w-8">
                  #{seg.id}
                </span>
                <div className="flex items-center gap-1.5 text-xs font-mono text-blue-400 bg-blue-950/40 px-2 py-1 rounded-md border border-blue-900/40 shrink-0 mt-1">
                  <Clock className="w-3 h-3" />
                  {formatSeconds(seg.start)} - {formatSeconds(seg.end)}
                </div>
                <input
                  type="text"
                  value={seg.originalText}
                  onChange={(e) => updateSegmentOriginalText(seg.id, e.target.value)}
                  className="flex-1 bg-transparent border-b border-transparent focus:border-blue-500 text-sm text-slate-200 px-2 py-1 focus:outline-none transition-colors"
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
