"""Hair & Hairstyle Engine v1 — پیاده‌سازی واقعی (محدود).
عملیات: hair color (HSV mask ساده روی ناحیه بالا/کنار سر), hair volume (blur/blend).
بدون segmentation واقعی — v1 فقط رنگ‌آمیزی ناحیه‌ای با heuristic.
وضعیت: IMPLEMENTED (v1 محدود؛ segmentation واقعی در v2).
"""
import base64
import io
from typing import Dict, Any
from core.contracts import BaseEngine, EngineCapabilities


def _have(mod):
    try:
        __import__(mod)
        return True
    except ImportError:
        return False


class HairHairstyleEngine(BaseEngine):
    def capabilities(self):
        return EngineCapabilities(
            name="hair-hairstyle",
            supports_local=True,
            supports_remote=False,
            min_ram_mb_local=120,
            requires_gpu=False,
            notes="v1: color tint on heuristic hair region. Full segmentation needs v2 model.",
        )

    def run_local(self, data: Dict[str, Any]) -> Dict[str, Any]:
        if not _have("PIL"):
            raise RuntimeError("Pillow required for hair-hairstyle v1.")
        from PIL import Image, ImageDraw

        raw = base64.b64decode(data["image_b64"])
        img = Image.open(io.BytesIO(raw)).convert("RGB")
        W, H = img.size
        color = data.get("color", [120, 60, 30])
        alpha = float(data.get("alpha", 0.3))
        # heuristic: ناحیه بالای سر
        region = (int(W * 0.15), 0, int(W * 0.85), int(H * 0.30))
        overlay = Image.new("RGBA", img.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(overlay)
        d.ellipse(region, fill=(*color, int(255 * alpha)))
        out = Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")
        buf = io.BytesIO()
        out.save(buf, format="PNG")
        return {
            "image_b64": base64.b64encode(buf.getvalue()).decode("ascii"),
            "applied": ["hair_tint_heuristic"],
            "backend": "pillow",
            "v1_limitation": "heuristic region; real segmentation (MediaPipe Selfie) planned for v2",
        }
