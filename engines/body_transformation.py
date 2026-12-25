"""
Body Transformation Engine v1 — پیاده‌سازی واقعی (محدود).
عملیات: pose detection با MediaPipe Pose + عملیات ساده (resize/brightness/blur).
warp هندسی واقعی (waist, hips) در v2 — نیازمند GPU.
وضعیت: IMPLEMENTED (v1 detection + simple ops); geometry warp NOT implemented.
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


class BodyTransformationEngine(BaseEngine):
    def capabilities(self):
        return EngineCapabilities(
            name="body-transformation",
            supports_local=True,
            supports_remote=False,
            min_ram_mb_local=350,
            requires_gpu=False,
            notes="v1: pose detect + simple ops. Geometry warp needs v2/GPU.",
        )

    def run_local(self, data: Dict[str, Any]) -> Dict[str, Any]:
        if not (_have("PIL") and _have("mediapipe")):
            raise RuntimeError("Pillow + mediapipe required for body-transformation v1.")
        import numpy as np
        import mediapipe as mp
        from PIL import Image, ImageEnhance, ImageFilter
        raw = base64.b64decode(data["image_b64"])
        img = Image.open(io.BytesIO(raw)).convert("RGB")
        pose = mp.solutions.pose.Pose(static_image_mode=True, model_complexity=0)
        res = pose.process(np.array(img))
        if not res.pose_landmarks:
            return {"image_b64": data["image_b64"], "applied": [], "note": "no pose detected"}

        ops = data.get("ops", {})
        applied = []
        if "brightness" in ops:
            img = ImageEnhance.Brightness(img).enhance(float(ops["brightness"]))
            applied.append("brightness")
        if "smooth" in ops:
            img = img.filter(ImageFilter.GaussianBlur(radius=float(ops["smooth"])))
            applied.append("smooth")

        buf = io.BytesIO()
        img.save(buf, format="PNG")
        return {
            "image_b64": base64.b64encode(buf.getvalue()).decode("ascii"),
            "keypoints_count": len(res.pose_landmarks.landmark),
            "applied": applied,
            "backend": "mediapipe-pose+pillow",
            "v1_limitation": "body geometry warp not implemented yet (v2)",
        }
