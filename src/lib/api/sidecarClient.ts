import { Segment, WordTimestamp, AppSettings, ExportPreset } from "@/types/pipeline";

const BASE_URL = process.env.NEXT_PUBLIC_SIDECAR_URL || "http://127.0.0.1:8000/api";
const WS_URL = process.env.NEXT_PUBLIC_SIDECAR_WS || "ws://127.0.0.1:8000/ws";

export interface ApiPreparePayload {
  video_path?: string;
  url?: string;
  output_dir?: string;
}

export interface ApiPrepareResponse {
  success: boolean;
  job_id: string;
  audio_path: string;
  video_path: string;
  duration: number;
  title?: string;
  width?: number;
  height?: number;
  fps?: number;
  message?: string;
}

export interface ApiTranscribePayload {
  audio_path: string;
  language?: string;
  model_size?: string;
}

export interface ApiTranscribeResponse {
  success: boolean;
  job_id: string;
  language: string;
  duration: number;
  segments: {
    id: number;
    start: number;
    end: number;
    text: string;
    words: WordTimestamp[];
  }[];
  message?: string;
}

export interface ApiTranslateSegment {
  id: number;
  start: number;
  end: number;
  original_text: string;
  translated_text: string;
}

export interface ApiTranslatePayload {
  segments: ApiTranslateSegment[];
  source_language?: string;
  target_language?: string;
  provider?: string;
  model_name?: string;
  custom_prompt?: string;
}

export interface ApiTranslateResponse {
  success: boolean;
  job_id: string;
  segments: ApiTranslateSegment[];
  message?: string;
}

export interface ApiTTSPayload {
  segments: ApiTranslateSegment[];
  provider?: string;
  voice_id?: string;
  speed_rate?: number;
  output_dir?: string;
}

export interface ApiTTSResponse {
  success: boolean;
  job_id: string;
  full_audio_path: string;
  segment_audios: {
    id: number;
    audio_path: string;
    start: number;
    end: number;
    actual_duration: number;
  }[];
  message?: string;
}

export interface ApiTTSPreviewPayload {
  text: string;
  voice_id?: string;
  speed_rate?: number;
}

export interface ApiTTSPreviewResponse {
  success: boolean;
  audio_path: string;
  message?: string;
}

export interface ApiExportPayload {
  video_path: string;
  audio_path: string;
  segments?: ApiTranslateSegment[];
  preset?: ExportPreset;
  burn_subtitles?: boolean;
  duck_original_audio?: boolean;
  duck_volume_percent?: number;
  output_dir?: string;
  output_path?: string;
}

export interface ApiExportResponse {
  success: boolean;
  job_id: string;
  video_path: string;
  srt_path?: string;
  message?: string;
}

export interface ValidateDirectoryResponse {
  valid: boolean;
  exists: boolean;
  writable: boolean;
  path: string;
  message: string;
}

export interface ProgressMessage {
  job_id: string;
  step: string;
  progress: number;
  message: string;
  status: "pending" | "processing" | "completed" | "failed";
  data?: Record<string, any>;
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  try {
    const res = await fetch(`${BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(errorData.detail || `Lỗi từ máy chủ sidecar: ${res.status}`);
    }

    return await res.json();
  } catch (err: any) {
    if (endpoint !== "/health") {
      console.warn(`[API Warning ${endpoint}]:`, err?.message || err);
    }
    throw new Error(err?.message || "Không thể kết nối đến Python Sidecar");
  }
}

export const sidecarApi = {
  checkHealth: async (): Promise<{ status: string; version?: string; online: boolean }> => {
    try {
      const res = await fetch(`${BASE_URL}/health`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(3000),
      });
      if (res.ok) {
        const data = await res.json();
        return { status: data.status || "ok", version: data.version, online: true };
      }
      return { status: "offline", online: false };
    } catch {
      return { status: "offline", online: false };
    }
  },

  getSettings: () =>
    request<AppSettings>("/settings", {
      method: "GET",
    }),

  updateSettings: (payload: Partial<AppSettings>) =>
    request<AppSettings>("/settings", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  validateDirectory: (directory_path: string) =>
    request<ValidateDirectoryResponse>("/settings/validate-dir", {
      method: "POST",
      body: JSON.stringify({ directory_path }),
    }),

  prepareMedia: (payload: ApiPreparePayload) =>
    request<ApiPrepareResponse>("/prepare", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  transcribeAudio: (payload: ApiTranscribePayload) =>
    request<ApiTranscribeResponse>("/transcribe", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  translateSegments: (payload: ApiTranslatePayload) =>
    request<ApiTranslateResponse>("/translate", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  synthesizeTTS: (payload: ApiTTSPayload) =>
    request<ApiTTSResponse>("/tts", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  previewSegment: (payload: ApiTTSPreviewPayload) =>
    request<ApiTTSPreviewResponse>("/tts/preview-segment", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  exportVideo: (payload: ApiExportPayload) =>
    request<ApiExportResponse>("/export", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  subscribeProgress: (
    onMessage: (msg: ProgressMessage) => void,
    onError?: (err: Event) => void
  ): (() => void) => {
    let ws: WebSocket | null = null;
    let isClosed = false;

    try {
      ws = new WebSocket(WS_URL);
      ws.onmessage = (event) => {
        try {
          const data: ProgressMessage = JSON.parse(event.data);
          onMessage(data);
        } catch (e) {
          // ignore parse errors
        }
      };
      ws.onerror = (err) => {
        if (!isClosed && onError) onError(err);
      };
    } catch {
      // ignore init errors when sidecar is offline
    }

    return () => {
      isClosed = true;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };
  },
};
