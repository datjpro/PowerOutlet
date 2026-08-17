"use client";

import React, { useState } from "react";
import { usePipelineStore } from "@/stores/usePipelineStore";
import { sidecarApi } from "@/lib/api/sidecarClient";
import { UploadCloud, Link as LinkIcon, FileAudio, ArrowRight, Loader2, CheckCircle2 } from "lucide-react";

export const PrepareStep: React.FC = () => {
  const [inputType, setInputType] = useState<"file" | "url">("file");
  const [filePath, setFilePath] = useState("");
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);

  const videoPath = usePipelineStore((state) => state.videoPath);
  const audioPath = usePipelineStore((state) => state.audioPath);
  const duration = usePipelineStore((state) => state.duration);
  const setPrepareData = usePipelineStore((state) => state.setPrepareData);
  const setCurrentStep = usePipelineStore((state) => state.setCurrentStep);
  const setError = usePipelineStore((state) => state.setError);

  const handleProcess = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await sidecarApi.prepareMedia({
        video_path: inputType === "file" ? filePath : undefined,
        url: inputType === "url" ? url : undefined,
      });

      setPrepareData({
        videoPath: res.video_path,
        videoUrl: inputType === "url" ? url : undefined,
        audioPath: res.audio_path,
        duration: res.duration,
      });
    } catch (err: any) {
      setError(err.message || "Lỗi khi trích xuất âm thanh từ video");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <UploadCloud className="text-blue-500 w-6 h-6" />
            Bước 1: Chuẩn bị Video & Tách Âm Thanh
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Chọn video từ máy tính hoặc dán đường dẫn trực tiếp. Hệ thống sẽ trích xuất file âm thanh 16kHz mono WAV phục vụ nhận diện Whisper.
          </p>
        </div>

        {/* Tab switch */}
        <div className="flex gap-2 p-1 bg-slate-950/60 rounded-xl border border-slate-800/80 w-fit">
          <button
            type="button"
            onClick={() => setInputType("file")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              inputType === "file"
                ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <UploadCloud className="w-4 h-4" />
            Chọn file trên máy
          </button>
          <button
            type="button"
            onClick={() => setInputType("url")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              inputType === "url"
                ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <LinkIcon className="w-4 h-4" />
            Đường dẫn URL (TikTok / YouTube)
          </button>
        </div>

        {/* Input box */}
        {inputType === "file" ? (
          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-300">Đường dẫn file video (MP4, MKV, MOV...)</label>
            <input
              type="text"
              placeholder="VD: D:\Videos\sample_chinese_video.mp4"
              value={filePath}
              onChange={(e) => setFilePath(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-200 focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>
        ) : (
          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-300">Đường dẫn video trực tuyến</label>
            <input
              type="text"
              placeholder="https://www.douyin.com/... hoặc https://youtube.com/..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-200 focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>
        )}

        <button
          type="button"
          disabled={loading || (inputType === "file" ? !filePath : !url)}
          onClick={handleProcess}
          className="w-full py-3.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 transition-all cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Đang trích xuất âm thanh qua FFmpeg...
            </>
          ) : (
            <>
              <FileAudio className="w-5 h-5" />
              Trích xuất âm thanh 16kHz Mono
            </>
          )}
        </button>
      </div>

      {/* Result Card */}
      {audioPath && (
        <div className="bg-emerald-950/30 border border-emerald-800/50 rounded-2xl p-6 shadow-xl flex items-center justify-between gap-4 animate-in fade-in slide-in-from-bottom-2">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-semibold text-emerald-300">Trích xuất âm thanh thành công!</h3>
              <p className="text-xs text-slate-400 mt-1">Đường dẫn WAV: <span className="font-mono text-slate-300">{audioPath}</span></p>
              <p className="text-xs text-slate-400">Thời lượng: <span className="font-semibold text-slate-200">{duration.toFixed(2)}s</span></p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCurrentStep("transcribe")}
            className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-emerald-600/20 transition-all shrink-0 cursor-pointer"
          >
            Tiếp tục sang Nhận diện STT
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
