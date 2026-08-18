import json
import os
from typing import Callable, List, Optional
import httpx
from sidecar.app.models.translate import TranslatedSegment
from sidecar.app.services.settings_service import SettingsManager


async def translate_text_google_free(
    text: str, source_lang: str = "auto", target_lang: str = "vi", client: Optional[httpx.AsyncClient] = None
) -> str:
    """Translates text using Google Translate free endpoint with fallback."""
    if not text.strip():
        return ""

    url = "https://translate.googleapis.com/translate_a/single"
    params = {
        "client": "gtx",
        "sl": source_lang if source_lang != "zh" else "zh-CN",
        "tl": target_lang,
        "dt": "t",
        "q": text,
    }
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    }

    try:
        if client:
            resp = await client.get(url, params=params, headers=headers, timeout=10.0)
        else:
            async with httpx.AsyncClient() as c:
                resp = await c.get(url, params=params, headers=headers, timeout=10.0)

        if resp.status_code == 200:
            data = resp.json()
            # Google Translate returns list of sentence chunks in data[0]
            translated_chunks = [part[0] for part in data[0] if part and part[0]]
            return "".join(translated_chunks)
    except Exception as e:
        print(f"[TranslateService] Google Free Translate fallback error for text '{text[:20]}...': {e}")

    return text


async def translate_with_openai(
    segments: List[TranslatedSegment],
    source_language: str,
    target_language: str,
    api_key: str,
    model_name: Optional[str] = None,
    custom_prompt: Optional[str] = None,
) -> List[TranslatedSegment]:
    """Context-aware segment translation using OpenAI Chat Completions API."""
    model = model_name or "gpt-4o-mini"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }

    prompt_segments = [{"id": s.id, "text": s.original_text} for s in segments]
    
    system_instruction = (
        f"You are a professional video translator and localizer specializing in translating {source_language} video content "
        f"into natural, engaging, and culturally relevant {target_language} for TikTok, Facebook Reels, and YouTube. "
        "Maintain the exact sentence meaning and tone. Return a strict JSON object with key 'translations', "
        "which is an array of objects with 'id' and 'translated_text'. Do not change the IDs or number of items."
    )
    if custom_prompt:
        system_instruction += f"\nAdditional guidelines from creator: {custom_prompt}"

    user_payload = json.dumps(prompt_segments, ensure_ascii=False)

    payload = {
        "model": model,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": system_instruction},
            {"role": "user", "content": user_payload},
        ],
        "temperature": 0.3,
    }

    async with httpx.AsyncClient(timeout=45.0) as client:
        resp = await client.post("https://api.openai.com/v1/chat/completions", headers=headers, json=payload)
        resp.raise_for_status()
        data = resp.json()
        raw_content = data["choices"][0]["message"]["content"]
        parsed = json.loads(raw_content)
        
        # Handle variations of list response
        items = parsed.get("translations") or parsed.get("segments") or parsed.get("data") or []
        id_to_text = {item.get("id"): item.get("translated_text", "") for item in items if "id" in item}

        results = []
        for s in segments:
            tr_text = id_to_text.get(s.id, s.original_text)
            results.append(
                TranslatedSegment(
                    id=s.id,
                    start=s.start,
                    end=s.end,
                    original_text=s.original_text,
                    translated_text=tr_text or s.original_text,
                )
            )
        return results


async def translate_segments(
    segments: List[TranslatedSegment],
    source_language: str = "zh",
    target_language: str = "vi",
    provider: str = "google_translate",
    model_name: Optional[str] = None,
    custom_prompt: Optional[str] = None,
    progress_callback: Optional[Callable[[int, str], None]] = None,
) -> List[TranslatedSegment]:
    """
    Translates segments while strictly preserving timestamps and segment IDs.
    Supports Google Translate (free fallback) and LLM providers.
    """
    settings = SettingsManager.get_instance().get_settings()
    openai_key = os.getenv("OPENAI_API_KEY") or settings.openai_api_key

    # If user selected OpenAI and has key, attempt OpenAI translation
    if provider == "openai" and openai_key:
        try:
            if progress_callback:
                progress_callback(30, "Đang dịch qua OpenAI LLM...")
            results = await translate_with_openai(
                segments=segments,
                source_language=source_language,
                target_language=target_language,
                api_key=openai_key,
                model_name=model_name,
                custom_prompt=custom_prompt,
            )
            if progress_callback:
                progress_callback(100, "Dịch thuật hoàn tất qua OpenAI")
            return results
        except Exception as e:
            print(f"[TranslateService] OpenAI API translation failed: {e}. Falling back to Google Translate.")

    # Fallback to Google Translate (Free async batching)
    results: List[TranslatedSegment] = []
    total = len(segments)
    
    async with httpx.AsyncClient() as client:
        for idx, seg in enumerate(segments):
            translated_str = await translate_text_google_free(
                text=seg.original_text,
                source_lang=source_language,
                target_lang=target_language,
                client=client,
            )
            results.append(
                TranslatedSegment(
                    id=seg.id,
                    start=seg.start,
                    end=seg.end,
                    original_text=seg.original_text,
                    translated_text=translated_str,
                )
            )
            if progress_callback and total > 0:
                pct = int(((idx + 1) / total) * 100)
                progress_callback(pct, f"Đang dịch segment {idx + 1}/{total}...")

    return results
