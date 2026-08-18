"use client";

import React, { useState } from "react";
import { usePipelineStore } from "@/stores/usePipelineStore";
import { sidecarApi, ApiTranslateSegment } from "@/lib/api/sidecarClient";
import { LLMProvider } from "@/types/pipeline";
import { Languages, ArrowRight, ArrowLeft, Loader2, Sparkles, Search } from "lucide-react";

export const StepTranslate: React.FC = () => {
  const {
    segments,
    sourceLanguage,
    targetLanguage,
    llmProvider,
    llmModel,
    customPrompt,
    isProcessing,
    progressPercent,
    statusMessage,
    errorMessage,
    setCurrentStep,
    setTranslateData,
    updateSegmentTranslatedText,
    setProcessing,
    setError,
  } = usePipelineStore();

  const [selectedProvider, setSelectedProvider] = useState<LLMProvider>(llmProvider || "google_translate");
  const [selectedModel, setSelectedModel] = useState<string>(llmModel || "gpt-4o-mini");
  const [promptText, setPromptText] = useState<string>(customPrompt || "");
  const [filterQuery, setFilterQuery] = useState<string>("");

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    const ms = Math.floor((secs % 1) * 10);
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}.${ms}`;
  };

  const handleTranslateAll = async () => {
    if (!segments || segments.length === 0) {
      setError("Không có đoạn hội thoại nào để dịch!");
      return;
    }

    setProcessing(true, 5, "Đang khởi chạy tiến trình dịch thuật...");
    setError(null);

    const payloadSegments: ApiTranslateSegment[] = segments.map((seg) => ({
      id: seg.id,
      start: seg.start,
      end: seg.end,
      original_text: seg.originalText,
      translated_text: seg.translatedText || "",
    }));

    try {
      const response = await sidecarApi.translateSegments({
        segments: payloadSegments,
        source_language: sourceLanguage,
        target_language: targetLanguage,
        provider: selectedProvider,
        model_name: selectedModel,
        custom_prompt: promptText,
      });

      if (response.success && response.segments) {
        const updatedSegments = segments.map((orig) => {
          const matched = response.segments.find((s) => s.id === orig.id);
          return {
            ...orig,
            translatedText: matched ? matched.translated_text : orig.translatedText,
          };
        });

        setTranslateData({
          targetLanguage,
          llmProvider: selectedProvider,
          llmModel: selectedModel,
          customPrompt: promptText,
          segments: updatedSegments,
        });

        setProcessing(false, 100, "Đã hoàn thành dịch thuật toàn bộ các phân đoạn!");
      }
    } catch (err: any) {
      setError(err?.message || "Đã xảy ra lỗi khi gọi máy chủ dịch thuật.");
    } finally {
      setProcessing(false);
    }
  };

  const filteredSegments = segments.filter((seg) => {
    if (!filterQuery) return true;
    const q = filterQuery.toLowerCase();
    return seg.originalText.toLowerCase().includes(q) || seg.translatedText?.toLowerCase().includes(q);
  });

  const hasTranslations = segments.some((s) => s.translatedText && s.translatedText.trim().length > 0);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header card */}
      <div className="bg-[#121215] border border-zinc-800 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-blue-600/10 text-blue-400 border border-blue-500/20">
              PHASE 03
            </span>
            <h2 className="text-base font-bold text-zinc-100">
              Dịch thuật Ngữ cảnh (Context-Aware Translation)
            </h2>
          </div>
          <p className="text-xs text-zinc-400 mt-1">
            Dịch song ngữ theo ngữ cảnh từng phân đoạn, giữ trọn vẹn mốc thời gian và cho phép chỉnh sửa trực tiếp.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setCurrentStep("transcribe")}
            className="px-3.5 py-1.5 text-xs rounded-xl bg-[#09090b] hover:bg-zinc-800 text-zinc-300 transition-colors border border-zinc-800 cursor-pointer flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại STT</span>
          </button>
          <button
            onClick={() => setCurrentStep("tts")}
            disabled={!hasTranslations || isProcessing}
            className={`px-4 py-2 text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer ${
              hasTranslations && !isProcessing
                ? "bg-blue-600 hover:bg-blue-500 text-white"
                : "bg-zinc-800 text-zinc-500 cursor-not-allowed border border-zinc-700"
            }`}
          >
            <span>Tiếp tục: Lồng tiếng (TTS)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Control Toolbar */}
      <div className="bg-[#121215] border border-zinc-800 rounded-2xl p-5 shadow-lg space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Provider */}
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
              Công cụ dịch (Provider)
            </label>
            <select
              value={selectedProvider}
              onChange={(e) => setSelectedProvider(e.target.value as LLMProvider)}
              className="w-full bg-[#09090b] border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              <option value="google_translate">Google Translate (Miễn phí / Trực tiếp)</option>
              <option value="openai">OpenAI (GPT-4o / GPT-4o-mini)</option>
              <option value="anthropic">Anthropic (Claude 3.5 Sonnet)</option>
              <option value="gemini">Google Gemini (Flash / Pro)</option>
            </select>
          </div>

          {/* Model selection if LLM */}
          {selectedProvider === "openai" && (
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Mô hình AI (Model)
              </label>
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="w-full bg-[#09090b] border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                <option value="gpt-4o-mini">GPT-4o Mini (Nhanh & Tối ưu)</option>
                <option value="gpt-4o">GPT-4o (Chất lượng cao nhất)</option>
              </select>
            </div>
          )}

          {/* Search Filter */}
          <div className={selectedProvider === "openai" ? "" : "md:col-span-2"}>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
              Tìm kiếm phân đoạn
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Lọc từ khóa gốc hoặc bản dịch..."
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                className="w-full bg-[#09090b] border border-zinc-800 rounded-xl pl-8 pr-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Custom Prompt */}
        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
            Chỉ dẫn phong cách dịch (Prompt tùy chỉnh)
          </label>
          <textarea
            rows={2}
            placeholder="Ví dụ: Dịch phong cách review phim ngắn cuốn hút, giọng điệu tự nhiên, câu từ mạch lạc..."
            value={promptText}
            onChange={(e) => setPromptText(e.target.value)}
            className="w-full bg-[#09090b] border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-blue-500 placeholder-zinc-600 resize-none"
          />
        </div>

        {/* Action Button */}
        <div className="flex items-center justify-between pt-1">
          <span className="text-xs text-zinc-400">
            Tổng cộng: <strong className="text-zinc-200">{segments.length}</strong> phân đoạn ({filteredSegments.length} hiển thị)
          </span>

          <button
            onClick={handleTranslateAll}
            disabled={isProcessing || segments.length === 0}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center gap-2 cursor-pointer"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>{statusMessage || `Đang xử lý ${progressPercent}%...`}</span>
              </>
            ) : (
              <>
                <Languages className="w-4 h-4" />
                <span>Dịch toàn bộ ({segments.length} câu)</span>
              </>
            )}
          </button>
        </div>

        {/* Progress bar */}
        {isProcessing && (
          <div className="w-full bg-zinc-800 rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-blue-600 h-full transition-all duration-300"
              style={{ width: `${Math.max(5, progressPercent)}%` }}
            />
          </div>
        )}

        {errorMessage && (
          <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs rounded-xl">
            {errorMessage}
          </div>
        )}
      </div>

      {/* Side-by-side Segment Table */}
      <div className="bg-[#121215] border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="grid grid-cols-12 bg-[#09090b] px-4 py-3 border-b border-zinc-800 text-xs font-bold text-zinc-400 uppercase tracking-wider">
          <div className="col-span-1 text-center">#</div>
          <div className="col-span-2 text-center">Thời gian</div>
          <div className="col-span-4">Văn bản gốc ({sourceLanguage.toUpperCase()})</div>
          <div className="col-span-5">Bản dịch Tiếng Việt (Chỉnh sửa trực tiếp)</div>
        </div>

        <div className="divide-y divide-zinc-800/60 max-h-[520px] overflow-y-auto">
          {filteredSegments.length === 0 ? (
            <div className="p-8 text-center text-zinc-500 text-xs">
              Không có phân đoạn nào phù hợp với bộ lọc tìm kiếm.
            </div>
          ) : (
            filteredSegments.map((seg) => (
              <div
                key={seg.id}
                className="grid grid-cols-12 px-4 py-3.5 items-start gap-3 hover:bg-zinc-800/30 transition-colors"
              >
                {/* ID */}
                <div className="col-span-1 text-center text-xs font-mono text-zinc-500 pt-2">
                  {seg.id}
                </div>

                {/* Timestamps */}
                <div className="col-span-2 text-center pt-2">
                  <span className="inline-block px-2 py-0.5 text-xs font-mono rounded bg-[#09090b] text-blue-400 border border-zinc-800">
                    {formatTime(seg.start)} → {formatTime(seg.end)}
                  </span>
                  <span className="block text-[10px] text-zinc-500 mt-1">
                    {(seg.end - seg.start).toFixed(2)}s
                  </span>
                </div>

                {/* Original Text */}
                <div className="col-span-4 text-xs text-zinc-300 pt-1.5 leading-relaxed break-words font-medium">
                  {seg.originalText}
                </div>

                {/* Translated Text (Editable) */}
                <div className="col-span-5">
                  <textarea
                    rows={2}
                    value={seg.translatedText || ""}
                    onChange={(e) => updateSegmentTranslatedText(seg.id, e.target.value)}
                    placeholder="Nhập bản dịch tiếng Việt..."
                    className="w-full bg-[#09090b] border border-zinc-800 focus:border-blue-500 rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none transition-colors resize-y leading-relaxed"
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
