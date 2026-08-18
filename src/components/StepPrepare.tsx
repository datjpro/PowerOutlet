"use client";

import React, { useState, useEffect } from "react";
import { usePipelineStore } from "@/stores/usePipelineStore";
import { sidecarApi } from "@/lib/api/sidecarClient";
import {
  Link2,
  FolderOpen,
  ArrowRight,
  Music,
  Video,
  Clock,
  Sparkles,
  CheckCircle,
  AlertCircle,
  Loader2,
} from "lucide-react";

export const StepPrepare: React.FC = () => {
  const {
    videoPath,
    videoUrl,
    audioPath,
    duration,
    isProcessing,
    progressPercent,
    statusMessage,
    errorMessage,
    setPrepareData,
    setCurrentStep,
    setProcessing,
    setError,
  } = usePipelineStore();

  const [inputMode, setInputMode] = useState<"url" | "file">("url");
  const [urlInput, setUrlInput] = useState<string>("");
  const [fileInput, setFileInput] = useState<string>("");
  const [videoTitle, setVideoTitle] = useState<string>("");

  // Sync state from Zustand storage upon hydration / changes
  useEffect(() => {
    if (videoUrl) {
      setUrlInput(videoUrl);
      setInputMode("url");
    } else if (videoPath) {
      setFileInput(videoPath);
      setInputMode("file");
    }
  }, [videoUrl, videoPath]);

  const handleStartPrepare = async () => {
    setError(null);
    if (inputMode === "url" && !urlInput.trim()) {
      setError("Vui lòng nhập đường dẫn URL video");
      return;
    }
    if (inputMode === "file" && !fileInput.trim()) {
      setError("Vui lòng nhập hoặc chọn đường dẫn file video");
      return;
    }

    setProcessing(true, 5, "Đang khởi tạo yêu cầu...");

    try {
      const payload =
        inputMode === "url"
          ? { url: urlInput.trim() }
          : { video_path: fileInput.trim() };

      const res = await sidecarApi.prepareMedia(payload);

      if (res.success) {
        setPrepareData({
          videoPath: res.video_path,
          videoUrl: inputMode === "url" ? urlInput.trim() : undefined,
          audioPath: res.audio_path,
          duration: res.duration,
        });
        if (res.title) setVideoTitle(res.title);
        setProcessing(false, 100, "Chuẩn bị dữ liệu hoàn tất!");
      } else {
        throw new Error(res.message || "Xử lý chuẩn bị video thất bại");
      }
    } catch (err: any) {
      setError(err.message || "Lỗi khi chuẩn bị file media");
      setProcessing(false, 0, "");
    }
  };

  const formatDuration = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = Math.floor(secs % 60);
    return `${mins}:${remainingSecs < 10 ? "0" : ""}${remainingSecs}`;
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-sm space-y-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
              Bước 1 / 5
            </span>
            <h2 className="text-lg font-semibold text-slate-100">
              Chuẩn bị nguồn Video & Audio
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            Tải video từ link mạng xã hội hoặc chọn file video trên máy tính. Hệ thống sẽ tự động trích xuất âm thanh 16kHz mono WAV chuẩn cho Whisper STT.
          </p>
        </div>

        {/* Input Mode Selector */}
        <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800/80 w-fit">
          <button
            onClick={() => setInputMode("url")}
            disabled={isProcessing}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-medium transition-all ${
              inputMode === "url"
                ? "bg-slate-800 text-white shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Tải qua Link (URL)</span>
          </button>
          <button
            onClick={() => setInputMode("file")}
            disabled={isProcessing}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-medium transition-all ${
              inputMode === "file"
                ? "bg-slate-800 text-white shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>File trên máy tính</span>
          </button>
        </div>

        {/* Inputs */}
        {inputMode === "url" ? (
          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-300">
              Đường dẫn Video (Hỗ trợ TikTok, YouTube, Douyin, Bilibili...)
            </label>
            <div className="relative">
              <input
                type="text"
                placeholder="https://www.tiktok.com/@... hoặc https://youtu.be/..."
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                disabled={isProcessing}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500/80 transition-colors"
              />
            </div>
            <div className="flex gap-2 text-[11px] text-slate-500">
              <span>Ví dụ nhanh:</span>
              <button
                type="button"
                onClick={() =>
                  setUrlInput("https://www.youtube.com/watch?v=dQw4w9WgXcQ")
                }
                className="text-blue-400 hover:underline"
              >
                YouTube mẫu
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-300">
              Đường dẫn file video cục bộ (.mp4, .mkv, .mov, .webm)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="D:\Videos\sample_video.mp4"
                value={fileInput}
                onChange={(e) => setFileInput(e.target.value)}
                disabled={isProcessing}
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500/80 transition-colors font-mono"
              />
            </div>
          </div>
        )}

        {/* Action Button */}
        <div className="pt-2">
          <button
            onClick={handleStartPrepare}
            disabled={isProcessing}
            className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang xử lý chuẩn bị video & trích xuất audio...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Bắt đầu Chuẩn bị & Trích xuất Audio (16kHz Mono)</span>
              </>
            )}
          </button>
        </div>

        {/* Progress Bar & Status */}
        {isProcessing && (
          <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800/80 space-y-2.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-300 flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-400" />
                {statusMessage || "Đang xử lý..."}
              </span>
              <span className="font-mono text-blue-400 font-semibold">
                {progressPercent}%
              </span>
            </div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-blue-500 to-indigo-500 h-full rounded-full transition-all duration-300"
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

        {/* Success Result Box */}
        {audioPath && !isProcessing && (
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl space-y-3">
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold">
              <CheckCircle className="w-4 h-4" />
              <span>Dữ liệu đã sẵn sàng cho bước Nhận dạng STT!</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
              <div className="p-2.5 bg-slate-950/60 rounded-lg border border-slate-800 space-y-1">
                <span className="text-[11px] text-slate-400 flex items-center gap-1.5">
                  <Video className="w-3 h-3 text-blue-400" /> File Video
                </span>
                <p className="font-mono text-[11px] text-slate-200 truncate" title={videoPath}>
                  {videoTitle || videoPath.split(/[\\/]/).pop()}
                </p>
              </div>

              <div className="p-2.5 bg-slate-950/60 rounded-lg border border-slate-800 space-y-1">
                <span className="text-[11px] text-slate-400 flex items-center gap-1.5">
                  <Music className="w-3 h-3 text-indigo-400" /> Audio 16kHz
                </span>
                <p className="font-mono text-[11px] text-slate-200 truncate" title={audioPath}>
                  {audioPath.split(/[\\/]/).pop()}
                </p>
              </div>

              <div className="p-2.5 bg-slate-950/60 rounded-lg border border-slate-800 space-y-1">
                <span className="text-[11px] text-slate-400 flex items-center gap-1.5">
                  <Clock className="w-3 h-3 text-amber-400" /> Thời lượng
                </span>
                <p className="font-mono text-[11px] text-slate-200">
                  {formatDuration(duration)} ({duration.toFixed(1)}s)
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                onClick={() => setCurrentStep("transcribe")}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
              >
                <span>Chuyển sang Bước 2: Nhận dạng (STT)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
