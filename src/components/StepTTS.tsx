"use client";

import React, { useState } from "react";
import { usePipelineStore } from "@/stores/usePipelineStore";
import { sidecarApi, ApiTranslateSegment } from "@/lib/api/sidecarClient";
import { TTSProvider } from "@/types/pipeline";
import { Volume2, ArrowRight, ArrowLeft, Loader2, Play, CheckCircle } from "lucide-react";

export const StepTTS: React.FC = () => {
  const {
    segments,
    ttsProvider,
    ttsVoiceId,
    ttsSpeedRate,
    ttsAudioPath,
    isProcessing,
    progressPercent,
    statusMessage,
    errorMessage,
    setCurrentStep,
    setTTSData,
    setProcessing,
    setError,
  } = usePipelineStore();

  const [provider, setProvider] = useState<TTSProvider>(ttsProvider || "edge_tts");
  const [voiceId, setVoiceId] = useState<string>(ttsVoiceId || "vi-VN-HoaiMyNeural");
  const [speedRate, setSpeedRate] = useState<number>(ttsSpeedRate || 1.0);
  const [playingSegmentId, setPlayingSegmentId] = useState<number | null>(null);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    const ms = Math.floor((secs % 1) * 10);
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}.${ms}`;
  };

  const handleAuditionSegment = async (segId: number, text: string) => {
    if (!text || !text.trim()) return;

    setPlayingSegmentId(segId);
    try {
      await sidecarApi.previewSegment({
        text,
        voice_id: voiceId,
        speed_rate: speedRate,
      });
    } catch (err: any) {
      console.warn("Preview failed:", err);
    } finally {
      setPlayingSegmentId(null);
    }
  };

  const handleGenerateFullAudio = async () => {
    if (!segments || segments.length === 0) {
      setError("Không có phân đoạn nào để tạo giọng đọc!");
      return;
    }

    setProcessing(true, 5, "Đang khởi tạo tiến trình lồng tiếng và căn chỉnh thời gian...");
    setError(null);

    const payloadSegments: ApiTranslateSegment[] = segments.map((seg) => ({
      id: seg.id,
      start: seg.start,
      end: seg.end,
      original_text: seg.originalText,
      translated_text: seg.translatedText || seg.originalText,
    }));

    try {
      const response = await sidecarApi.synthesizeTTS({
        segments: payloadSegments,
        provider,
        voice_id: voiceId,
        speed_rate: speedRate,
      });

      if (response.success && response.full_audio_path) {
        setTTSData({
          ttsProvider: provider,
          ttsVoiceId: voiceId,
          ttsSpeedRate: speedRate,
          ttsAudioPath: response.full_audio_path,
        });

        setProcessing(false, 100, "Tạo bản lồng tiếng đồng bộ hoàn tất!");
      }
    } catch (err: any) {
      setError(err?.message || "Đã xảy ra lỗi khi tạo giọng đọc lồng tiếng.");
    } finally {
      setProcessing(false);
    }
  };

  const hasTTSAudio = Boolean(ttsAudioPath);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header card */}
      <div className="bg-[#121215] border border-zinc-800 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-blue-600/10 text-blue-400 border border-blue-500/20">
              PHASE 04
            </span>
            <h2 className="text-base font-bold text-zinc-100">
              Lồng tiếng & Đồng bộ Dòng thời gian (TTS & Audio Sync)
            </h2>
          </div>
          <p className="text-xs text-zinc-400 mt-1">
            Tổng hợp giọng đọc tiếng Việt tự nhiên, tự động điều chỉnh tốc độ khớp với khung thời gian gốc và bù khoảng lặng chính xác.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setCurrentStep("translate")}
            className="px-3.5 py-1.5 text-xs rounded-xl bg-[#09090b] hover:bg-zinc-800 text-zinc-300 transition-colors border border-zinc-800 cursor-pointer flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại Dịch</span>
          </button>
          <button
            onClick={() => setCurrentStep("export")}
            disabled={!hasTTSAudio || isProcessing}
            className={`px-4 py-2 text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer ${
              hasTTSAudio && !isProcessing
                ? "bg-blue-600 hover:bg-blue-500 text-white"
                : "bg-zinc-800 text-zinc-500 cursor-not-allowed border border-zinc-700"
            }`}
          >
            <span>Tiếp tục: Xuất bản Video</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Settings Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Voice Selector Card */}
        <div className="bg-[#121215] border border-zinc-800 rounded-2xl p-5 shadow-lg space-y-4">
          <h3 className="text-xs font-bold text-zinc-200 uppercase tracking-wider flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-blue-400" />
            <span>Cấu hình Giọng đọc AI</span>
          </h3>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Động cơ TTS</label>
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value as TTSProvider)}
              className="w-full bg-[#09090b] border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              <option value="edge_tts">Microsoft Edge Neural (Khuyên dùng / Miễn phí)</option>
              <option value="google">Google Cloud TTS</option>
              <option value="openai">OpenAI Audio TTS</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Giọng đọc Tiếng Việt</label>
            <select
              value={voiceId}
              onChange={(e) => setVoiceId(e.target.value)}
              className="w-full bg-[#09090b] border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              <option value="vi-VN-HoaiMyNeural">Hoài My (Nữ - Truyền cảm, Tự nhiên)</option>
              <option value="vi-VN-NamMinhNeural">Nam Minh (Nam - Trầm ấm, Trực quan)</option>
            </select>
          </div>

          {/* Speed slider */}
          <div>
            <div className="flex justify-between text-xs text-zinc-400 mb-1.5">
              <span>Tốc độ đọc cơ bản (Speed)</span>
              <span className="font-mono text-blue-400 font-bold">{speedRate.toFixed(2)}x</span>
            </div>
            <input
              type="range"
              min="0.8"
              max="1.4"
              step="0.05"
              value={speedRate}
              onChange={(e) => setSpeedRate(parseFloat(e.target.value))}
              className="w-full accent-blue-600 bg-[#09090b] rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-zinc-500 mt-1 font-mono">
              <span>0.8x</span>
              <span>1.0x (Chuẩn)</span>
              <span>1.4x</span>
            </div>
          </div>
        </div>

        {/* Sync & Generation Status Card */}
        <div className="md:col-span-2 bg-[#121215] border border-zinc-800 rounded-2xl p-5 shadow-lg flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-xs font-bold text-zinc-200 uppercase tracking-wider">
              Đồng bộ Dòng thời gian Khớp Khung hình
            </h3>
            <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
              Hệ thống sẽ tự động so sánh thời lượng audio thực tế với khoảng thời gian gốc <code className="text-blue-400 bg-[#09090b] px-1 py-0.5 rounded font-mono">[start, end]</code>. Nếu câu dịch dài hơn, bộ lọc FFmpeg atempo sẽ co giãn tốc độ tự động để không đè lên câu kế tiếp.
            </p>
          </div>

          {/* Output Track Info */}
          {ttsAudioPath ? (
            <div className="bg-[#09090b] border border-emerald-900/50 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4" />
                  Đã tạo Master Audio Track Tiếng Việt Đồng bộ
                </span>
                <span className="text-[11px] text-zinc-400 font-mono">16kHz PCM WAV</span>
              </div>
              <p className="text-xs font-mono text-zinc-300 break-all bg-[#121215] px-2.5 py-1.5 rounded-lg border border-zinc-800">
                {ttsAudioPath}
              </p>
            </div>
          ) : (
            <div className="bg-[#09090b] border border-dashed border-zinc-800 rounded-xl p-4 text-center text-xs text-zinc-500">
              Chưa tạo file âm thanh lồng tiếng tổng hợp. Nhấn nút bên dưới để bắt đầu.
            </div>
          )}

          {/* Progress & Error */}
          {isProcessing && (
            <div className="space-y-2">
              <div className="flex justify-between text-xs text-zinc-300">
                <span>{statusMessage || "Đang tổng hợp giọng đọc..."}</span>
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

          {/* Action Trigger Button */}
          <button
            onClick={handleGenerateFullAudio}
            disabled={isProcessing || segments.length === 0}
            className="w-full py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>Đang lồng tiếng và khớp timeline...</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4" />
                <span>Tạo toàn bộ audio lồng tiếng ({segments.length} câu)</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Segments Preview List */}
      <div className="bg-[#121215] border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="px-5 py-3.5 bg-[#09090b] border-b border-zinc-800 flex items-center justify-between">
          <span className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
            Danh sách phân đoạn & Nghe thử từng câu (Audition)
          </span>
          <span className="text-xs text-zinc-400 font-mono">{segments.length} segments</span>
        </div>

        <div className="divide-y divide-zinc-800/60 max-h-[380px] overflow-y-auto">
          {segments.map((seg) => (
            <div
              key={seg.id}
              className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-zinc-800/30 transition-colors"
            >
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono text-zinc-500 w-6">#{seg.id}</span>
                <span className="px-2 py-0.5 text-xs font-mono rounded bg-[#09090b] text-blue-400 border border-zinc-800">
                  {formatTime(seg.start)} → {formatTime(seg.end)}
                </span>
                <span className="text-xs text-zinc-200 font-medium">
                  {seg.translatedText || seg.originalText}
                </span>
              </div>

              <button
                onClick={() => handleAuditionSegment(seg.id, seg.translatedText || seg.originalText)}
                disabled={playingSegmentId === seg.id}
                className="px-3 py-1 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-zinc-300 text-xs rounded-lg border border-zinc-700 flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer"
              >
                {playingSegmentId === seg.id ? (
                  <>
                    <Loader2 className="w-3 h-3 animate-spin text-blue-400" />
                    <span>Đang tạo...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3 fill-blue-400 text-blue-400" />
                    <span>Nghe thử</span>
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
