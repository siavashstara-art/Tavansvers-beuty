"""Voice Character — GPU-only (اغلب).
نیاز: TTS model (Coqui XTTS, Piper, Bark, ...).
توجه: Piper روی CPU هم اجرا می‌شود ولی برای کیفیت بالا GPU بهتر است.
وضعیت: SCAFFOLDED (remote)؛ گزینه CPU-only آینده (Piper).
"""
from typing import Any, Dict

from core.config import load_config
from core.contracts import BaseEngine, EngineCapabilities
from core.gpu_client import post_to_gpu


class VoiceCharacterEngine(BaseEngine):
    def capabilities(self) -> EngineCapabilities:
        return EngineCapabilities(
            name="voice-character",
            supports_local=False,
            supports_remote=True,
            min_ram_mb_local=0,
            requires_gpu=True,
            notes="GPU recommended. Piper (CPU TTS) could run locally in a future version.",
        )

    def run_local(self, data: Dict[str, Any]) -> Dict[str, Any]:
        raise NotImplementedError(
            "voice-character is GPU-only in v1. Use run_remote()."
        )

    def run_remote(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """data = {"text": "...", "voice_id": "...", "speed": 1.0}"""
        return post_to_gpu(load_config(), "voice-character", data)
