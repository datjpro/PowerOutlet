"use client";

import React, { useState } from "react";
import { usePipelineStore } from "@/stores/usePipelineStore";
import { sidecarApi } from "@/lib/api/sidecarClient";
import { Languages, ArrowRight, ArrowLeft, Loader2, Sparkles, Clock, Check } from "lucide-react";

export const TranslateStep: React.FC = () => {
  const segments = usePipelineStore((state) => state.segments);
  const sourceLanguage = usePipelineStore((state) => state.sourceLanguage);
  const targetLanguage = usePipelineStore((state) => state.targetLanguage);
  const llmProvider = usePipelineStore((state) => state.llmProvider);
  const setTranslateData = usePipelineStore((state) => state.setTranslateData);
  const updateSegmentTranslatedText = usePipelineStore((state) => state.updateSegmentTranslatedText);
  const setCurrentStep = usePipelineStore((state) => state.setCurrentStep);
  const setError = usePipelineStore((state) => state.setError);

  const [loading, setLoading] = useState(false);
  const [provider, setProvider] = useState(llmProvider || "openai");

  const handleTranslate = async () => {
    if (segments.length === 0) {
      setError("Chưa có phân đoạn nào để dịch. Vui lòng thực hiện Bước 2 trước.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const payloadSegments = segments.map((s) => ({
        id: s.id,
        start: s.start,
        end: s.end,
        original_text: s.originalText,
        translated_text: s.translatedText || "",
      }));

      const res = await sidecarApi.translateSegments({
        segments: payloadSegments,
        source_language: sourceLanguage,
        target_language: targetLanguage,
        provider: provider,
      });

      const updatedSegments = segments.map((seg) => {
        const match = (res.segments || []).find((s: any) => s.id === seg.id);
        return {
          ...seg,
          translatedText: match ? match.translated_text : seg.translatedText,
        };
      });

      setTranslateData({
        targetLanguage: "vi",
        llmProvider: provider as any,
        segments: updatedSegments,
      });
    } catch (err: any) {
      setError(err.message || "Lỗi trong quá trình dịch thuật");
    } finally {
      setLoading(false);
    }
  };

  const formatSeconds = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = (sec % 60).toFixed(1);
    return `${m}:${Number(s) < 10 ? "0" : ""}${s}`;
  };

  const hasTranslations = segments.some((s) => !!s.translatedText);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Settings Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
              <Languages className="text-blue-500 w-6 h-6" />
              Bước 3: Dịch thuật ngữ cảnh (LLM Context-Aware Translation)
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Dịch từng phân đoạn kèm ngữ cảnh để câu văn tự nhiên và giữ đúng độ dài thời gian của video gốc.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCurrentStep("transcribe")}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 rounded-lg transition-all"
          >
            <ArrowLeft className="w-4 h-4" /> Quay lại Bước 2
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-300">Công cụ dịch thuật (LLM Provider)</label>
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value as any)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-blue-500"
            >
              <option value="openai">OpenAI (GPT-4o / GPT-4o-mini)</option>
              <option value="anthropic">Anthropic (Claude 3.5 Sonnet)</option>
              <option value="gemini">Google Gemini (Gemini 1.5 Pro / Flash)</option>
              <option value="google_translate">Google Translate API (Fallback)</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-300">Ngôn ngữ đích</label>
            <input
              type="text"
              disabled
              value="Tiếng Việt (vi)"
              className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-400 cursor-not-allowed"
            />
          </div>
        </div>

        <button
          type="button"
          disabled={loading || segments.length === 0}
          onClick={handleTranslate}
          className="w-full py-3.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 transition-all cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Đang dịch từng phân đoạn qua LLM...
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5" />
              Bắt đầu Dịch tự động
            </>
          )}
        </button>
      </div>

      {/* Segments Side-by-Side Review */}
      {segments.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-slate-100 flex items-center gap-2">
                <Languages className="w-4 h-4 text-blue-400" />
                Kiểm tra & Biên tập bản dịch
              </h3>
              <p className="text-xs text-slate-400">
                Chỉnh sửa bản dịch tiếng Việt trực tiếp ở cột bên phải.
              </p>
            </div>
            {hasTranslations && (
              <button
                type="button"
                onClick={() => setCurrentStep("tts")}
                className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-blue-600/20 transition-all cursor-pointer"
              >
                Tiếp tục sang Lồng tiếng AI (TTS)
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="max-h-[500px] overflow-y-auto space-y-3 pr-2">
            {segments.map((seg) => (
              <div
                key={seg.id}
                className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-950/70 border border-slate-800/80 rounded-xl p-4 hover:border-slate-700 transition-colors"
              >
                {/* Original Column */}
                <div className="space-y-1.5 border-b md:border-b-0 md:border-r border-slate-800 pb-2 md:pb-0 md:pr-3">
                  <div className="flex items-center gap-2 text-xs font-mono text-slate-500">
                    <span>#{seg.id}</span>
                    <span className="flex items-center gap-1 text-slate-400">
                      <Clock className="w-3 h-3" />
                      {formatSeconds(seg.start)} - {formatSeconds(seg.end)}
                    </span>
                  </div>
                  <p className="text-sm text-slate-300 italic">{seg.originalText}</p>
                </div>

                {/* Vietnamese Translated Column */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-blue-400 flex items-center gap-1">
                    <Check className="w-3 h-3" /> Tiếng Việt
                  </label>
                  <textarea
                    rows={2}
                    value={seg.translatedText}
                    onChange={(e) => updateSegmentTranslatedText(seg.id, e.target.value)}
                    placeholder="Bản dịch tiếng Việt..."
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500 resize-none transition-colors"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
