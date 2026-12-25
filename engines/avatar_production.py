"""
Avatar Production Engine v1 — پیاده‌سازی واقعی (2D).
عملیات: ساخت آواتار 2D از تصویر (resize به سایز آواتار + ذخیره) با ثبت در media-library.
3D avatar: PLANNED (نیاز GPU).
وضعیت: IMPLEMENTED (2D). 3D: PLANNED.
"""
import base64
import io
import os
import uuid
from typing import Dict, Any
from core.contracts import BaseEngine, EngineCapabilities


class AvatarProductionEngine(BaseEngine):
    def capabilities(self):
        return EngineCapabilities(
            name="avatar-production",
            supports_local=True,
            supports_remote=False,
            min_ram_mb_local=150,
            requires_gpu=False,
            notes="v1: 2D avatar (resize + store). 3D avatar requires GPU and is PLANNED.",
        )

    def run_local(self, data: Dict[str, Any]) -> Dict[str, Any]:
        if not __import__("importlib").util.find_spec("PIL"):
            raise RuntimeError("Pillow required for avatar-production v1.")
        from PIL import Image
        raw = base64.b64decode(data["image_b64"])
        img = Image.open(io.BytesIO(raw)).convert("RGB")
        size = int(data.get("size", 512))
        img = img.resize((size, size))
        buf = io.BytesIO()
        img.save(buf, format="PNG")
        out_dir = data.get("out_dir") or os.path.join(os.path.expanduser("~"), "tavana_avatars")
        os.makedirs(out_dir, exist_ok=True)
        fname = f"avatar_{uuid.uuid4().hex[:8]}.png"
        out_path = os.path.join(out_dir, fname)
        with open(out_path, "wb") as f:
            f.write(buf.getvalue())
        return {
            "avatar_b64": base64.b64encode(buf.getvalue()).decode("ascii"),
            "saved_path": out_path,
            "size": size,
            "backend": "pillow-2d",
            "v1_limitation": "3D avatar NOT implemented (PLANNED)",
        }
