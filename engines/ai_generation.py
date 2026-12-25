"""AI Generation — GPU-only.
نیاز: مدل diffusion (SDXL, SD 1.5, Flux — بسته به لایسنس).
وضعیت: SCAFFOLDED.
هشدار: لایسنس مدل‌های diffusion باید بررسی شود (بعضی محدودیت تجاری دارند).
"""
from typing import Any, Dict

from core.config import load_config
from core.contracts import BaseEngine, EngineCapabilities
from core.gpu_client import post_to_gpu


class AIGenerationEngine(BaseEngine):
    def capabilities(self) -> EngineCapabilities:
        return EngineCapabilities(
            name="ai-generation",
            supports_local=False,
            supports_remote=True,
            min_ram_mb_local=0,
            requires_gpu=True,
            notes="GPU-only. Diffusers pipeline on server. Check model license before commercial use.",
        )

    def run_local(self, data: Dict[str, Any]) -> Dict[str, Any]:
        raise NotImplementedError(
            "ai-generation is GPU-only. Configure TAVANA_GPU_URL and use run_remote()."
        )

    def run_remote(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """data = {"prompt": "...", "negative_prompt": "...", "width": 768, "height": 768, "steps": 25}"""
        return post_to_gpu(load_config(), "ai-generation", data)
