"use client";

import React, { useState, useEffect } from "react";
import { usePipelineStore } from "@/stores/usePipelineStore";
import { sidecarApi } from "@/lib/api/sidecarClient";
import { Segment } from "@/types/pipeline";
import {
  Mic,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Layers,
  Trash2,
  Plus,
  Clock,
  Volume2,
  AlertCircle,
  Loader2,
  Search,
  CheckCircle2,
} from "lucide-react";

export const StepTranscribe: React.FC = () => {
  const {
    audioPath,
    duration,
    sourceLanguage,
    whisperModel,
    segments,
    isProcessing,
    progressPercent,
    statusMessage,
    errorMessage,
    setTranscribeData,
    updateSegmentOriginalText,
    updateSegmentTimestamp,
    setCurrentStep,
    setProcessing,
    setError,
  } = usePipelineStore();

  const [selectedLang, setSelectedLang] = useState<string>(sourceLanguage || "zh");
  const [selectedModel, setSelectedModel] = useState<string>(whisperModel || "large-v3-turbo");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeWordId, setActiveWordId] = useState<number | null>(null);

  // Sync state from Zustand storage upon hydration / changes
  useEffect(() => {
    if (sourceLanguage) setSelectedLang(sourceLanguage);
    if (whisperModel) setSelectedModel(whisperModel);
  }, [sourceLanguage, whisperModel]);

  const handleStartTranscribe = async () => {
    if (!audioPath) {
      setError("Chưa có file audio để nhận dạng. Vui lòng quay lại Bước 1.");
      return;
    }

    setError(null);
    setProcessing(true, 5, "Đang khởi tạo model Whisper...");

    try {
      const res = await sidecarApi.transcribeAudio({
        audio_path: audioPath,
        language: selectedLang === "auto" ? undefined : selectedLang,
        model_size: selectedModel,
      });

      if (res.success) {
        const formattedSegments: Segment[] = res.segments.map((seg) => ({
          id: seg.id,
          start: seg.start,
          end: seg.end,
          originalText: seg.text,
          translatedText: "",
          words: seg.words,
        }));

        setTranscribeData({
          sourceLanguage: res.language || selectedLang,
          whisperModel: selectedModel,
          segments: formattedSegments,
        });

        setProcessing(false, 100, "Nhận dạng giọng nói hoàn tất!");
      } else {
        throw new Error(res.message || "Quá trình nhận diện giọng nói thất bại");
      }
    } catch (err: any) {
      setError(err.message || "Lỗi trong quá trình nhận dạng giọng nói");
      setProcessing(false, 0, "");
    }
  };

  const handleAddSegment = () => {
    const lastSeg = segments[segments.length - 1];
    const newStart = lastSeg ? lastSeg.end : 0;
    const newEnd = lastSeg ? Number((lastSeg.end + 2.0).toFixed(2)) : 2.0;

    const newSegment: Segment = {
      id: segments.length > 0 ? Math.max(...segments.map((s) => s.id)) + 1 : 1,
      start: newStart,
      end: newEnd,
      originalText: "",
      translatedText: "",
      words: [],
    };

    setTranscribeData({
      sourceLanguage: selectedLang,
      whisperModel: selectedModel,
      segments: [...segments, newSegment],
    });
  };

  const handleDeleteSegment = (id: number) => {
    setTranscribeData({
      sourceLanguage: selectedLang,
      whisperModel: selectedModel,
      segments: segments.filter((s) => s.id !== id),
    });
  };

  const formatTimecode = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = (seconds % 60).toFixed(2);
    const secStr = Number(secs) < 10 ? `0${secs}` : secs;
    return `${mins}:${secStr}`;
  };

  const filteredSegments = segments.filter((seg) =>
    seg.originalText.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Top Config Card */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-sm space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                Bước 2 / 5
              </span>
              <h2 className="text-lg font-semibold text-slate-100">
                Nhận dạng Giọng nói (STT với Whisper)
              </h2>
            </div>
            <p className="text-xs text-slate-400">
              Sử dụng faster-whisper CTranslate2 nạp model một lần trong RAM, trích xuất chính xác timestamp theo từng từ.
            </p>
          </div>

          <button
            onClick={() => setCurrentStep("prepare")}
            disabled={isProcessing}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs rounded-xl transition-colors cursor-pointer w-fit"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại Bước 1</span>
          </button>
        </div>

        {/* Model & Language Settings Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-slate-950/70 border border-slate-800/80 rounded-xl">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-300">
              Ngôn ngữ gốc của Video:
            </label>
            <select
              value={selectedLang}
              onChange={(e) => setSelectedLang(e.target.value)}
              disabled={isProcessing}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500/80 transition-colors"
            >
              <option value="zh">Tiếng Trung Quốc (Chinese - zh)</option>
              <option value="en">Tiếng Anh (English - en)</option>
              <option value="ja">Tiếng Nhật (Japanese - ja)</option>
              <option value="ko">Tiếng Hàn (Korean - ko)</option>
              <option value="auto">Tự động phát hiện (Auto-Detect)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-300">
              Phiên bản Model Whisper:
            </label>
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              disabled={isProcessing}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500/80 transition-colors font-mono"
            >
              <option value="base">base (~140MB - Siêu nhanh, nhận diện trong vài giây)</option>
              <option value="small">small (~460MB - Nhanh & chuẩn tốt cho CPU)</option>
              <option value="medium">medium (~1.5GB - Chuẩn cao)</option>
              <option value="large-v3-turbo">large-v3-turbo (~1.6GB - Chuẩn cao nhất, tải lần đầu)</option>
              <option value="large-v3">large-v3 (~3.0GB - Model đầy đủ, cần nhiều VRAM/RAM)</option>
              <option value="tiny">tiny (~75MB - Siêu nhẹ, chỉ để kiểm thử)</option>
            </select>
          </div>
        </div>

        {/* Start STT Button */}
        <div>
          <button
            onClick={handleStartTranscribe}
            disabled={isProcessing || !audioPath}
            className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang thực hiện nhận diện giọng nói...</span>
              </>
            ) : (
              <>
                <Mic className="w-4 h-4" />
                <span>Bắt đầu Nhận diện Phụ đề (Transcribe)</span>
              </>
            )}
          </button>
        </div>

        {/* Progress Display */}
        {isProcessing && (
          <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800/80 space-y-2.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-300 flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                {statusMessage || "Đang phân tích..."}
              </span>
              <span className="font-mono text-indigo-400 font-semibold">
                {progressPercent}%
              </span>
            </div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-indigo-500 to-blue-500 h-full rounded-full transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}

        {/* Error Alert */}
        {errorMessage && (
          <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-start gap-2.5 text-xs text-rose-300">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-400" />
            <div>
              <p className="font-semibold">Đã xảy ra lỗi:</p>
              <p className="mt-0.5 text-rose-200/90">{errorMessage}</p>
            </div>
          </div>
        )}
      </div>

      {/* Transcription Segments Table & Editor */}
      {segments.length > 0 && (
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-sm space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800">
            <div>
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-400" />
                <span>Bảng chỉnh sửa Phụ đề gốc ({segments.length} đoạn)</span>
              </h3>
              <p className="text-[11px] text-slate-400">
                Bạn có thể sửa trực tiếp nội dung hoặc căn chỉnh mốc thời gian trước khi dịch sang tiếng Việt.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Tìm kiếm nội dung..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500/80 w-48 transition-colors"
                />
              </div>

              <button
                onClick={handleAddSegment}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-indigo-400" />
                <span>Thêm đoạn</span>
              </button>
            </div>
          </div>

          {/* Segment List */}
          <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
            {filteredSegments.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-xs">
                Không tìm thấy đoạn phụ đề nào khớp với từ khóa tìm kiếm.
              </div>
            ) : (
              filteredSegments.map((seg) => (
                <div
                  key={seg.id}
                  className="p-3.5 bg-slate-950/70 border border-slate-800/90 hover:border-slate-700/90 rounded-xl transition-colors space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-md bg-slate-800 text-slate-300 font-mono text-[11px] font-semibold flex items-center justify-center">
                        #{seg.id}
                      </span>
                      <div className="flex items-center gap-1 font-mono text-[11px] text-slate-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                        <Clock className="w-3 h-3 text-indigo-400" />
                        <input
                          type="number"
                          step="0.1"
                          value={seg.start}
                          onChange={(e) =>
                            updateSegmentTimestamp(
                              seg.id,
                              parseFloat(e.target.value) || 0,
                              seg.end
                            )
                          }
                          className="w-14 bg-transparent text-slate-200 focus:outline-none text-center"
                        />
                        <span>-</span>
                        <input
                          type="number"
                          step="0.1"
                          value={seg.end}
                          onChange={(e) =>
                            updateSegmentTimestamp(
                              seg.id,
                              seg.start,
                              parseFloat(e.target.value) || 0
                            )
                          }
                          className="w-14 bg-transparent text-slate-200 focus:outline-none text-center"
                        />
                        <span className="text-slate-500">s</span>
                      </div>
                      <span className="text-[11px] text-slate-500">
                        ({(seg.end - seg.start).toFixed(2)}s)
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {seg.words && seg.words.length > 0 && (
                        <button
                          onClick={() =>
                            setActiveWordId(
                              activeWordId === seg.id ? null : seg.id
                            )
                          }
                          className="text-[11px] text-indigo-400 hover:underline px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20"
                        >
                          {seg.words.length} từ (timestamps)
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteSegment(seg.id)}
                        className="p-1 text-slate-400 hover:text-rose-400 rounded transition-colors"
                        title="Xóa đoạn này"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Editable Segment Text */}
                  <textarea
                    rows={2}
                    value={seg.originalText}
                    onChange={(e) =>
                      updateSegmentOriginalText(seg.id, e.target.value)
                    }
                    placeholder="Nội dung phụ đề tiếng gốc..."
                    className="w-full bg-slate-900/90 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500/80 transition-colors resize-none leading-relaxed"
                  />

                  {/* Word-level Timestamps Drawer */}
                  {activeWordId === seg.id && seg.words && (
                    <div className="p-2.5 bg-slate-900/90 rounded-lg border border-slate-800 flex flex-wrap gap-1.5">
                      {seg.words.map((w, wIdx) => (
                        <span
                          key={wIdx}
                          className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-300 flex items-center gap-1"
                        >
                          <span className="text-slate-100 font-sans">{w.word}</span>
                          <span className="text-[10px] text-slate-500">
                            {w.start}s - {w.end}s
                          </span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Bottom Action */}
          <div className="pt-4 flex justify-between items-center border-t border-slate-800">
            <div className="text-xs text-slate-400">
              Đã xác nhận <span className="font-semibold text-slate-200">{segments.length}</span> đoạn phụ đề.
            </div>

            <button
              onClick={() => setCurrentStep("translate")}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-md shadow-blue-600/20 transition-all cursor-pointer"
            >
              <span>Chuyển sang Bước 3: Dịch thuật (Translate)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
