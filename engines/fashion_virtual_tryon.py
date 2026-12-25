"""Fashion Virtual Try-On — GPU-only.
نیاز: مدل try-on (مثلاً IDM-VTON, OOTDiffusion, CatVTON).
لایسنس مدل باید قبل از production بررسی شود.
وضعیت: SCAFFOLDED (remote کد کامل؛ مدل روی سرور GPU نصب می‌شود).
"""
from typing import Any, Dict

from core.config import load_config
from core.contracts import BaseEngine, EngineCapabilities
from core.gpu_client import post_to_gpu


class FashionVirtualTryonEngine(BaseEngine):
    def capabilities(self) -> EngineCapabilities:
        return EngineCapabilities(
            name="fashion-virtual-tryon",
            supports_local=False,
            supports_remote=True,
            min_ram_mb_local=0,
            requires_gpu=True,
            notes="GPU-only. Remote server must host try-on model (e.g., IDM-VTON, CatVTON).",
        )

    def run_local(self, data: Dict[str, Any]) -> Dict[str, Any]:
        raise NotImplementedError(
            "fashion-virtual-tryon is GPU-only. Configure TAVANA_GPU_URL and use run_remote()."
        )

    def run_remote(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """data = {"person_image_b64": "...", "garment_image_b64": "...", "category": "upper"}"""
        return post_to_gpu(load_config(), "fashion-virtual-tryon", data)
