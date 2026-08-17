const BASE_URL = process.env.NEXT_PUBLIC_SIDECAR_URL || "http://127.0.0.1:8000/api";

export interface ApiPreparePayload {
  video_path?: string;
  url?: string;
  output_dir?: string;
}

export interface ApiTranscribePayload {
  audio_path: string;
  language?: string;
  model_size?: string;
}

export interface ApiSegmentItem {
  id: number;
  start: number;
  end: number;
  original_text: string;
  translated_text: string;
}

export interface ApiTranslatePayload {
  segments: ApiSegmentItem[];
  source_language?: string;
  target_language?: string;
  provider?: string;
  model_name?: string;
  custom_prompt?: string;
}

export interface ApiTTSPayload {
  segments: ApiSegmentItem[];
  provider?: string;
  voice_id?: string;
  speed_rate?: number;
  output_dir?: string;
}

export interface ApiExportPayload {
  video_path: string;
  audio_path: string;
  segments?: ApiSegmentItem[];
  preset?: string;
  burn_subtitles?: boolean;
  output_path?: string;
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
      throw new Error(errorData.detail || `Lỗi từ máy chủ: ${res.status}`);
    }

    return await res.json();
  } catch (err: any) {
    console.error(`[API Error ${endpoint}]:`, err);
    throw new Error(err.message || "Không thể kết nối đến Python Sidecar");
  }
}

export const sidecarApi = {
  checkHealth: () => request<any>("/health", { method: "GET" }),

  prepareMedia: (payload: ApiPreparePayload) =>
    request<any>("/prepare", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  transcribeAudio: (payload: ApiTranscribePayload) =>
    request<any>("/transcribe", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  translateSegments: (payload: ApiTranslatePayload) =>
    request<any>("/translate", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  synthesizeTTS: (payload: ApiTTSPayload) =>
    request<any>("/tts", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  exportVideo: (payload: ApiExportPayload) =>
    request<any>("/export", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
