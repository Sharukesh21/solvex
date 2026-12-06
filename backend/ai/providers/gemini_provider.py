"""Google Gemini implementation of LLMProvider."""
import json
import os
from typing import AsyncIterator, Dict, List, Any, Optional
import httpx
from google import genai
from google.genai import types

from backend.ai.providers.base import LLMProvider


class GeminiProvider(LLMProvider):
    def __init__(self, api_key: Optional[str] = None, default_model: Optional[str] = None):
        self.api_key = api_key or os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY")
        self.default_model = default_model or os.getenv("GEMINI_CHAT_MODEL", "gemini-3.1-flash-lite")

    async def generate(self, messages: List[Dict[str, Any]], config: Optional[Dict[str, Any]] = None) -> str:
        if not self.api_key:
            raise RuntimeError("GEMINI_API_KEY / GOOGLE_API_KEY not configured")
        model = (config or {}).get("model", self.default_model)
        client = genai.Client(api_key=self.api_key)
        resp = client.models.generate_content(model=model, contents=messages)
        return resp.text or ""

    async def stream(self, messages: List[Dict[str, Any]], config: Optional[Dict[str, Any]] = None) -> AsyncIterator[str]:
        if not self.api_key:
            raise RuntimeError("GEMINI_API_KEY / GOOGLE_API_KEY not configured")
        model = (config or {}).get("model", self.default_model)
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:streamGenerateContent?alt=sse&key={self.api_key}"
        async with httpx.AsyncClient(timeout=45.0) as client:
            async with client.stream("POST", url, json={"contents": messages}) as resp:
                if resp.status_code != 200:
                    raise RuntimeError(f"Gemini SSE returned HTTP {resp.status_code}")
                async for raw_line in resp.aiter_lines():
                    line = raw_line.strip()
                    if not line or not line.startswith("data:"):
                        continue
                    try:
                        parsed = json.loads(line.replace("data:", "").strip())
                        for p in parsed.get("candidates", [{}])[0].get("content", {}).get("parts", []):
                            if p.get("text"):
                                yield p["text"]
                    except Exception:
                        continue

    async def generate_with_tools(
        self,
        messages: List[Dict[str, Any]],
        tools: List[Dict[str, Any]],
        config: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        text = await self.generate(messages, config=config)
        return {"text": text, "tool_calls": []}
