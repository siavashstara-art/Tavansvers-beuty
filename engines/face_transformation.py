"""Face Transformation Engine v1 — پیاده‌سازی واقعی.
عملیات: face detection + landmark + warp ساده (bigger eyes, slim jaw — نسخه ساده).
نیاز: Pillow + MediaPipe (اگر نبود: خطای صادقانه).
وضعیت: IMPLEMENTED (نسخه ۱ ساده، بدون warp پیچیده).
"""
import base64
import io
from typing import Dict, Any
from core.contracts import BaseEngine, EngineCapabilities


def _have3(mod: str) -> bool:
    try:
        __import__(mod)
        return True
    except ImportError:
        return False


class FaceTransformationEngine(BaseEngine):
    def capabilities(self):
        return EngineCapabilities(
            name="face-transformation",
            supports_local=True,
            supports_remote=False,
            min_ram_mb_local=200,
            requires_gpu=False,
            notes="Pillow+MediaPipe required. v1: landmark + basic image ops. Geometry warp later.",
        )

    def run_local(self, data: Dict[str, Any]) -> Dict[str, Any]:
        if not (_have3("PIL") and _have3("mediapipe")):
            raise RuntimeError("Pillow + mediapipe required for face-transformation v1.")
        import numpy as np
        import mediapipe as mp
        from PIL import Image, ImageEnhance, ImageFilter
        raw = base64.b64decode(data["image_b64"])
        img = Image.open(io.BytesIO(raw)).convert("RGB")
        fm = mp.solutions.face_mesh.FaceMesh(static_image_mode=True, max_num_faces=1)
        res = fm.process(np.array(img))
        if not res.multi_face_landmarks:
            return {"image_b64": data["image_b64"], "applied": [], "note": "no face detected"}
        ops = data.get("ops", {})
        applied = []
        if "smooth" in ops:
            img = img.filter(ImageFilter.GaussianBlur(radius=float(ops["smooth"])))
            applied.append("smooth")
        if "contrast" in ops:
            img = ImageEnhance.Contrast(img).enhance(float(ops["contrast"]))
            applied.append("contrast")
        if "brightness" in ops:
            img = ImageEnhance.Brightness(img).enhance(float(ops["brightness"]))
            applied.append("brightness")
        lm = res.multi_face_landmarks[0].landmark
        buf = io.BytesIO()
        img.save(buf, format="PNG")
        return {
            "image_b64": base64.b64encode(buf.getvalue()).decode("ascii"),
            "landmarks_count": len(lm),
            "applied": applied,
            "backend": "mediapipe+pillow",
            "v1_limitation": "geometry warp not implemented yet",
        }
