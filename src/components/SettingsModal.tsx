"use client";

import React, { useEffect, useState } from "react";
import { usePipelineStore } from "@/stores/usePipelineStore";
import { sidecarApi } from "@/lib/api/sidecarClient";
import { AppSettings } from "@/types/pipeline";
import { Settings as SettingsIcon, X, Check, Folder } from "lucide-react";

export const SettingsModal: React.FC = () => {
  const { isSettingsOpen, setSettingsOpen, setStorageDirectory } = usePipelineStore();

  const [settings, setSettings] = useState<AppSettings>({
    storage_directory: "",
    openai_api_key: "",
    anthropic_api_key: "",
    gemini_api_key: "",
    default_tts_provider: "edge_tts",
    default_tts_voice: "vi-VN-HoaiMyNeural",
    default_export_preset: "original",
    audio_ducking_enabled: true,
    audio_ducking_volume_percent: 15,
    whisper_default_model: "large-v3-turbo",
  });

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [dirValidation, setDirValidation] = useState<string | null>(null);

  useEffect(() => {
    if (isSettingsOpen) {
      setIsLoading(true);
      sidecarApi
        .getSettings()
        .then((data) => {
          setSettings(data);
          setStorageDirectory(data.storage_directory);
        })
        .catch((err) => {
          console.warn("Could not fetch settings:", err);
        })
        .finally(() => setIsLoading(false));
    }
  }, [isSettingsOpen, setStorageDirectory]);

  if (!isSettingsOpen) return null;

  const handleValidateDirectory = async () => {
    if (!settings.storage_directory) return;
    try {
      const resp = await sidecarApi.validateDirectory(settings.storage_directory);
      setDirValidation(resp.message);
    } catch (err: any) {
      setDirValidation(err.message || "Lỗi kiểm tra thư mục");
    }
  };

  const handleSave = async () => {
    setIsLoading(true);
    setSaveStatus(null);
    try {
      const updated = await sidecarApi.updateSettings(settings);
      setSettings(updated);
      setStorageDirectory(updated.storage_directory);
      setSaveStatus("Đã lưu cài đặt thành công vào config.json");
      setTimeout(() => {
        setSaveStatus(null);
        setSettingsOpen(false);
      }, 1200);
    } catch (err: any) {
      setSaveStatus(`Lỗi lưu: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div className="bg-[#121215] border border-zinc-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 bg-[#09090b] border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-blue-600/10 text-blue-400">
              <SettingsIcon className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-zinc-100">Cấu hình Hệ thống PowerOutlet</h2>
              <p className="text-[11px] text-zinc-400">Quản lý thư mục lưu trữ video và khóa API dịch thuật</p>
            </div>
          </div>

          <button
            onClick={() => setSettingsOpen(false)}
            className="text-zinc-500 hover:text-zinc-200 p-1.5 rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          {/* Storage Directory config */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-zinc-300 uppercase tracking-wider">
              Thư mục lưu trữ Video & Dữ liệu (Storage Path)
            </label>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Vị trí lưu trữ các file tải về (yt-dlp), audio 16kHz, bản dịch JSON và video xuất bản cuối cùng.
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={settings.storage_directory || ""}
                onChange={(e) => {
                  setSettings({ ...settings, storage_directory: e.target.value });
                  setDirValidation(null);
                }}
                placeholder="D:/Videos/PowerOutletStorage..."
                className="flex-1 bg-[#09090b] border border-zinc-800 rounded-xl px-3.5 py-2 text-xs font-mono text-zinc-200 focus:outline-none focus:border-blue-500"
              />
              <button
                type="button"
                onClick={handleValidateDirectory}
                className="px-3.5 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium rounded-xl border border-zinc-700 transition-colors shrink-0 cursor-pointer"
              >
                Kiểm tra
              </button>
            </div>
            {dirValidation && (
              <p className="text-xs text-emerald-400 font-medium flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" />
                {dirValidation}
              </p>
            )}
          </div>

          <hr className="border-zinc-800" />

          {/* API Keys */}
          <div className="space-y-3">
            <label className="block text-xs font-bold text-zinc-300 uppercase tracking-wider">
              Cấu hình Khóa API (Tùy chọn cho LLM Translation)
            </label>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">OpenAI API Key</label>
              <input
                type="password"
                value={settings.openai_api_key || ""}
                onChange={(e) => setSettings({ ...settings, openai_api_key: e.target.value })}
                placeholder="sk-..."
                className="w-full bg-[#09090b] border border-zinc-800 rounded-xl px-3.5 py-2 text-xs font-mono text-zinc-200 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Anthropic Claude API Key</label>
              <input
                type="password"
                value={settings.anthropic_api_key || ""}
                onChange={(e) => setSettings({ ...settings, anthropic_api_key: e.target.value })}
                placeholder="sk-ant-..."
                className="w-full bg-[#09090b] border border-zinc-800 rounded-xl px-3.5 py-2 text-xs font-mono text-zinc-200 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Google Gemini API Key</label>
              <input
                type="password"
                value={settings.gemini_api_key || ""}
                onChange={(e) => setSettings({ ...settings, gemini_api_key: e.target.value })}
                placeholder="AIzaSy..."
                className="w-full bg-[#09090b] border border-zinc-800 rounded-xl px-3.5 py-2 text-xs font-mono text-zinc-200 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#09090b] border-t border-zinc-800 flex items-center justify-between">
          <span className="text-xs text-emerald-400 font-medium">{saveStatus}</span>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="px-4 py-2 text-xs font-medium text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isLoading}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-800 text-white text-xs font-bold rounded-xl shadow-sm transition-all cursor-pointer"
            >
              {isLoading ? "Đang lưu..." : "Lưu Cài Đặt"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
