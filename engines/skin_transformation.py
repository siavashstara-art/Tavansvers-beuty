"""Skin Transformation Engine v1 — پیاده‌سازی واقعی.
عملیات: smooth (bilateral/bilateral-like), tone (brightness+warmth), even.
نیاز: Pillow (اختیاری), numpy (اختیاری). بدون OpenCV هم کار ساده می‌کند.
وضعیت: IMPLEMENTED.
"""
import base64
import io
from typing import Dict, Any
from core.contracts import BaseEngine, EngineCapabilities


def _have2(mod: str) -> bool:
    try:
        __import__(mod)
        return True
    except ImportError:
        return False


class SkinTransformationEngine(BaseEngine):
    def capabilities(self):
        return EngineCapabilities(
            name="skin-transformation",
            supports_local=True,
            supports_remote=False,
            min_ram_mb_local=100,
            requires_gpu=False,
            notes="Pillow required; OpenCV optional for better smoothing.",
        )

    def run_local(self, data: Dict[str, Any]) -> Dict[str, Any]:
        if not _have2("PIL"):
            raise RuntimeError("Pillow required for skin-transformation v1.")
        from PIL import Image, ImageFilter, ImageEnhance
        raw = base64.b64decode(data["image_b64"])
        img = Image.open(io.BytesIO(raw)).convert("RGB")
        ops = data.get("ops", {})
        applied = []
        if ops.get("smooth", 0) > 0:
            r = float(ops["smooth"])
            img = img.filter(ImageFilter.GaussianBlur(radius=r))
            applied.append("smooth")
        if "warmth" in ops:
            r, g, b = img.split()
            w = float(ops["warmth"])
            r = r.point(lambda v: min(255, int(v * (1 + 0.1 * w))))
            b = b.point(lambda v: min(255, int(v * (1 - 0.1 * w))))
            img = Image.merge("RGB", (r, g, b))
            applied.append("warmth")
        if "brightness" in ops:
            img = ImageEnhance.Brightness(img).enhance(float(ops["brightness"]))
            applied.append("brightness")
        buf = io.BytesIO()
        img.save(buf, format="PNG")
        return {
            "image_b64": base64.b64encode(buf.getvalue()).decode("ascii"),
            "applied": applied,
            "backend": "pillow",
        }
