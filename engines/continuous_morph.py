"""Continuous Morph — GPU-only.
نیاز: frame interpolation + warp (RIFE, FILM, یا مدل مشابه).
وضعیت: SCAFFOLDED (remote کد کامل).
"""
from typing import Any, Dict

from core.config import load_config
from core.contracts import BaseEngine, EngineCapabilities
from core.gpu_client import post_to_gpu


class ContinuousMorphEngine(BaseEngine):
    def capabilities(self) -> EngineCapabilities:
        return EngineCapabilities(
            name="continuous-morph",
            supports_local=False,
            supports_remote=True,
            min_ram_mb_local=0,
            requires_gpu=True,
            notes="GPU-only. Requires frame interpolation / geometric warp model on server.",
        )

    def run_local(self, data: Dict[str, Any]) -> Dict[str, Any]:
        raise NotImplementedError(
            "continuous-morph is GPU-only. Configure TAVANA_GPU_URL and use run_remote()."
        )

    def run_remote(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """data = {"frame_a_b64": "...", "frame_b_b64": "...", "steps": 8}"""
        return post_to_gpu(load_config(), "continuous-morph", data)
