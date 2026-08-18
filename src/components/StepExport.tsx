"use client";

import React, { useState } from "react";
import { usePipelineStore } from "@/stores/usePipelineStore";
import { sidecarApi, ApiTranslateSegment } from "@/lib/api/sidecarClient";
import { ExportPreset } from "@/types/pipeline";
import { Film, ArrowLeft, Loader2, CheckCircle, Video, FileText } from "lucide-react";

export const StepExport: React.FC = () => {
  const {
    videoPath,
    audioPath,
    ttsAudioPath,
    segments,
    exportPreset,
    burnSubtitles,
    duckOriginalAudio,
    duckVolumePercent,
    exportVideoPath,
    exportSrtPath,
    storageDirectory,
    isProcessing,
    progressPercent,
    statusMessage,
    errorMessage,
    setCurrentStep,
    setExportSettings,
    setProcessing,
    setError,
    setSettingsOpen,
  } = usePipelineStore();

  const [preset, setPreset] = useState<ExportPreset>(exportPreset || "original");
  const [shouldBurnSubtitles, setShouldBurnSubtitles] = useState<boolean>(burnSubtitles ?? false);
  const [enableDucking, setEnableDucking] = useState<boolean>(duckOriginalAudio ?? true);
  const [duckVolume, setDuckVolume] = useState<number>(duckVolumePercent ?? 15);
  const [customOutDir, setCustomOutDir] = useState<string>(storageDirectory || "");

  const handleExport = async () => {
    if (!videoPath) {
      setError("Không tìm thấy file video gốc!");
      return;
    }
    const finalAudio = ttsAudioPath || audioPath;
    if (!finalAudio) {
      setError("Không tìm thấy file audio lồng tiếng!");
      return;
    }

    setProcessing(true, 5, "Đang khởi tạo FFmpeg muxing và đóng gói video...");
    setError(null);

    const payloadSegments: ApiTranslateSegment[] = segments.map((seg) => ({
      id: seg.id,
      start: seg.start,
      end: seg.end,
      original_text: seg.originalText,
      translated_text: seg.translatedText || seg.originalText,
    }));

    try {
      const response = await sidecarApi.exportVideo({
        video_path: videoPath,
        audio_path: finalAudio,
        segments: payloadSegments,
        preset,
        burn_subtitles: shouldBurnSubtitles,
        duck_original_audio: enableDucking,
        duck_volume_percent: duckVolume,
        output_dir: customOutDir || undefined,
      });

      if (response.success && response.video_path) {
        setExportSettings({
          exportPreset: preset,
          burnSubtitles: shouldBurnSubtitles,
          duckOriginalAudio: enableDucking,
          duckVolumePercent: duckVolume,
          exportVideoPath: response.video_path,
          exportSrtPath: response.srt_path || "",
        });

        setProcessing(false, 100, "Xuất bản video thành công!");
      }
    } catch (err: any) {
      setError(err?.message || "Đã xảy ra lỗi khi render video FFmpeg.");
    } finally {
      setProcessing(false);
    }
  };

  const isExportReady = Boolean(videoPath && (ttsAudioPath || audioPath));

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header card */}
      <div className="bg-[#121215] border border-zinc-800 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-blue-600/10 text-blue-400 border border-blue-500/20">
              PHASE 05
            </span>
            <h2 className="text-base font-bold text-zinc-100">
              Xuất bản Video & Phụ đề (FFmpeg Export)
            </h2>
          </div>
          <p className="text-xs text-zinc-400 mt-1">
            Ghép video gốc với track lồng tiếng, hòa âm giảm nhỏ âm thanh gốc (ducking), gắn phụ đề cứng và xuất theo kích thước chuẩn mạng xã hội.
          </p>
        </div>

        <button
          onClick={() => setCurrentStep("tts")}
          className="px-3.5 py-1.5 text-xs rounded-xl bg-[#09090b] hover:bg-zinc-800 text-zinc-300 transition-colors border border-zinc-800 cursor-pointer flex items-center gap-1.5 shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Quay lại Lồng tiếng</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Configuration Controls (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Preset Selector */}
          <div className="bg-[#121215] border border-zinc-800 rounded-2xl p-5 shadow-lg space-y-3">
            <h3 className="text-xs font-bold text-zinc-200 uppercase tracking-wider">
              1. Tỉ lệ khung hình (Aspect Ratio Presets)
            </h3>

            <div className="grid grid-cols-3 gap-3">
              {/* Original */}
              <button
                type="button"
                onClick={() => setPreset("original")}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                  preset === "original"
                    ? "bg-zinc-800/90 border-blue-500 text-zinc-100 shadow-sm"
                    : "bg-[#09090b] border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                }`}
              >
                <div className="text-xs font-bold text-zinc-200">Gốc (Original)</div>
                <div className="text-[11px] text-zinc-400 mt-1">Giữ nguyên tỉ lệ</div>
                <span className="inline-block mt-2 px-1.5 py-0.5 bg-zinc-800 rounded text-[10px] font-mono text-zinc-300">
                  Original Res
                </span>
              </button>

              {/* TikTok 9:16 */}
              <button
                type="button"
                onClick={() => setPreset("tiktok_9_16")}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                  preset === "tiktok_9_16"
                    ? "bg-zinc-800/90 border-blue-500 text-zinc-100 shadow-sm"
                    : "bg-[#09090b] border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                }`}
              >
                <div className="text-xs font-bold text-zinc-200">TikTok / Reels</div>
                <div className="text-[11px] text-zinc-400 mt-1">Dọc 9:16 (1080x1920)</div>
                <span className="inline-block mt-2 px-1.5 py-0.5 bg-blue-950/60 border border-blue-800/60 rounded text-[10px] font-mono text-blue-300">
                  9:16 Vertical
                </span>
              </button>

              {/* YouTube 16:9 */}
              <button
                type="button"
                onClick={() => setPreset("youtube_16_9")}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                  preset === "youtube_16_9"
                    ? "bg-zinc-800/90 border-blue-500 text-zinc-100 shadow-sm"
                    : "bg-[#09090b] border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                }`}
              >
                <div className="text-xs font-bold text-zinc-200">YouTube Widescreen</div>
                <div className="text-[11px] text-zinc-400 mt-1">Ngang 16:9 (1920x1080)</div>
                <span className="inline-block mt-2 px-1.5 py-0.5 bg-emerald-950/60 border border-emerald-800/60 rounded text-[10px] font-mono text-emerald-300">
                  16:9 Landscape
                </span>
              </button>
            </div>
          </div>

          {/* Subtitle & Audio Ducking Options */}
          <div className="bg-[#121215] border border-zinc-800 rounded-2xl p-5 shadow-lg space-y-4">
            <h3 className="text-xs font-bold text-zinc-200 uppercase tracking-wider">
              2. Hòa âm & Xử lý Phụ đề
            </h3>

            {/* Subtitle toggle */}
            <div className="flex items-center justify-between p-3.5 bg-[#09090b] rounded-xl border border-zinc-800">
              <div>
                <div className="text-xs font-semibold text-zinc-200">Gắn phụ đề cứng vào video (Hardsub)</div>
                <div className="text-[11px] text-zinc-400">Hiển thị phụ đề tiếng Việt trực tiếp lên khung hình video</div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={shouldBurnSubtitles}
                  onChange={(e) => setShouldBurnSubtitles(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-10 h-5 bg-zinc-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            {/* Audio Ducking */}
            <div className="p-3.5 bg-[#09090b] rounded-xl border border-zinc-800 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-zinc-200">Giữ âm thanh nền video gốc (Audio Ducking)</div>
                  <div className="text-[11px] text-zinc-400">Giảm nhỏ âm lượng nền gốc để làm nổi bật giọng lồng tiếng Việt</div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableDucking}
                    onChange={(e) => setEnableDucking(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-10 h-5 bg-zinc-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>

              {enableDucking && (
                <div className="pt-2 border-t border-zinc-800/80">
                  <div className="flex justify-between text-xs text-zinc-400 mb-1">
                    <span>Âm lượng gốc nền:</span>
                    <span className="font-mono text-blue-400 font-bold">{duckVolume}%</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="40"
                    step="1"
                    value={duckVolume}
                    onChange={(e) => setDuckVolume(parseInt(e.target.value))}
                    className="w-full accent-blue-600 bg-[#121215] rounded-lg cursor-pointer"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Storage Directory config */}
          <div className="bg-[#121215] border border-zinc-800 rounded-2xl p-5 shadow-lg space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-zinc-200 uppercase tracking-wider">
                3. Thư mục lưu trữ video xuất bản
              </h3>
              <button
                onClick={() => setSettingsOpen(true)}
                className="text-xs text-blue-400 hover:text-blue-300 cursor-pointer"
              >
                Cài đặt
              </button>
            </div>
            <input
              type="text"
              value={customOutDir}
              onChange={(e) => setCustomOutDir(e.target.value)}
              placeholder="Mặc định lưu vào thư mục storage/exports..."
              className="w-full bg-[#09090b] border border-zinc-800 rounded-xl px-3.5 py-2 text-xs font-mono text-zinc-200 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Right Column: Execution & Result Summary (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Action Trigger Card */}
          <div className="bg-[#121215] border border-zinc-800 rounded-2xl p-5 shadow-xl space-y-4">
            <h3 className="text-xs font-bold text-zinc-200 uppercase tracking-wider flex items-center gap-2">
              <Film className="w-4 h-4 text-blue-400" />
              <span>Tiến hành Xuất bản Video</span>
            </h3>

            <div className="space-y-2 text-xs text-zinc-400 bg-[#09090b] p-3.5 rounded-xl border border-zinc-800">
              <div className="flex justify-between">
                <span>Video gốc:</span>
                <span className="text-zinc-200 font-mono truncate max-w-[180px]">{videoPath || "Chưa có"}</span>
              </div>
              <div className="flex justify-between">
                <span>Audio lồng tiếng:</span>
                <span className="text-emerald-400 font-mono">
                  {ttsAudioPath ? "Đã sẵn sàng" : "Chưa tạo"}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Số câu phụ đề:</span>
                <span className="text-zinc-200 font-mono">{segments.length} segments</span>
              </div>
              <div className="flex justify-between">
                <span>Preset:</span>
                <span className="text-blue-400 font-mono uppercase">{preset}</span>
              </div>
            </div>

            {/* Progress Bar */}
            {isProcessing && (
              <div className="space-y-2 pt-2">
                <div className="flex justify-between text-xs text-zinc-300">
                  <span>{statusMessage || "Đang render video..."}</span>
                  <span className="font-mono">{progressPercent}%</span>
                </div>
                <div className="w-full bg-zinc-800 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-blue-600 h-full transition-all duration-300"
                    style={{ width: `${Math.max(5, progressPercent)}%` }}
                  />
                </div>
              </div>
            )}

            {errorMessage && (
              <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs rounded-xl">
                {errorMessage}
              </div>
            )}

            <button
              onClick={handleExport}
              disabled={!isExportReady || isProcessing}
              className="w-full py-3.5 bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>Đang xuất video FFmpeg...</span>
                </>
              ) : (
                <>
                  <Film className="w-4 h-4" />
                  <span>Bắt đầu Render & Xuất Video</span>
                </>
              )}
            </button>
          </div>

          {/* Export Output Result Showcase */}
          {exportVideoPath && (
            <div className="bg-[#121215] border border-emerald-800/60 rounded-2xl p-5 shadow-xl space-y-3">
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-wider">
                <CheckCircle className="w-4 h-4" />
                <span>Video Đã Xuất Bản Thành Công!</span>
              </div>

              <div className="space-y-2 text-xs">
                <div>
                  <span className="text-zinc-400 block mb-1 flex items-center gap-1">
                    <Video className="w-3.5 h-3.5 text-blue-400" />
                    File Video:
                  </span>
                  <div className="p-2.5 bg-[#09090b] border border-zinc-800 rounded-lg font-mono text-zinc-200 break-all select-all text-[11px]">
                    {exportVideoPath}
                  </div>
                </div>

                {exportSrtPath && (
                  <div>
                    <span className="text-zinc-400 block mb-1 flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5 text-emerald-400" />
                      File Phụ đề (.srt):
                    </span>
                    <div className="p-2.5 bg-[#09090b] border border-zinc-800 rounded-lg font-mono text-zinc-200 break-all select-all text-[11px]">
                      {exportSrtPath}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
