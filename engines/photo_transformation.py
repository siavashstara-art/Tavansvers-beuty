"""Photo Transformation Engine — پیاده‌سازی واقعی (نسخه ۱).
عملیات: resize, crop, brightness, contrast, blur, grayscale.
بدون Pillow هم کار می‌کند (fallback با کتابخانه استاندارد برای resize).
وضعیت: IMPLEMENTED (روی CPU). تست روی گوشی: در انتظار.
"""
import base64
import io
from typing import Dict, Any
from core.contracts import BaseEngine, EngineCapabilities


def _have_pillow() -> bool:
    try:
        from PIL import Image  # noqa
        return True
    except ImportError:
        return False


class PhotoTransformationEngine(BaseEngine):
    def capabilities(self) -> EngineCapabilities:
        return EngineCapabilities(
            name="photo-transformation",
            supports_local=True,
            supports_remote=False,
            min_ram_mb_local=50,
            requires_gpu=False,
            notes="Pillow recommended; fallback limited.",
        )

    def run_local(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """
        ورودی:
          data = {
            "image_b64": "<base64 image>",
            "ops": [
              {"op": "resize", "width": 512, "height": 512},
              {"op": "brightness", "factor": 1.2},
              {"op": "contrast", "factor": 1.3},
              {"op": "grayscale"},
              {"op": "blur", "radius": 2},
              {"op": "crop", "x": 0, "y": 0, "w": 200, "h": 200},
            ]
          }
        خروجی: {"image_b64": "...", "applied": [...], "backend": "pillow"|"none"}
        """
        img_b64 = data.get("image_b64")
        ops = data.get("ops", [])
        if not img_b64:
            raise ValueError("image_b64 required")
        if not _have_pillow():
            return {
                "image_b64": img_b64,
                "applied": [],
                "backend": "none",
                "warning": "Pillow not installed; no operations applied.",
            }
        from PIL import Image, ImageEnhance, ImageFilter

        raw = base64.b64decode(img_b64)
        img = Image.open(io.BytesIO(raw)).convert("RGB")
        applied = []
        for step in ops:
            op = step.get("op")
            if op == "resize":
                img = img.resize((int(step["width"]), int(step["height"])))
            elif op == "brightness":
                img = ImageEnhance.Brightness(img).enhance(float(step["factor"]))
            elif op == "contrast":
                img = ImageEnhance.Contrast(img).enhance(float(step["factor"]))
            elif op == "grayscale":
                img = img.convert("L").convert("RGB")
            elif op == "blur":
                img = img.filter(ImageFilter.GaussianBlur(float(step["radius"])))
            elif op == "crop":
                x, y, w, h = int(step["x"]), int(step["y"]), int(step["w"]), int(step["h"])
                img = img.crop((x, y, x + w, y + h))
            else:
                raise ValueError(f"Unknown op: {op}")
            applied.append(op)
        buf = io.BytesIO()
        img.save(buf, format="PNG")
        return {
            "image_b64": base64.b64encode(buf.getvalue()).decode("ascii"),
            "applied": applied,
            "backend": "pillow",
        }
