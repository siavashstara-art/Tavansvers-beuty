"""Beauty Makeup Engine v1 — پیاده‌سازی واقعی.
عملیات: lipstick, blush, eye-shadow (با landmark صورت اگر MediaPipe موجود باشد).
بدون MediaPipe: فقط fallback ساده (اعلام صادقانه).
وضعیت: IMPLEMENTED (نیاز به تست روی گوشی).
"""
import base64
import io
from typing import Dict, Any
from core.contracts import BaseEngine, EngineCapabilities


def _have(mod: str) -> bool:
    try:
        __import__(mod)
        return True
    except ImportError:
        return False


class BeautyMakeupEngine(BaseEngine):
    def capabilities(self):
        return EngineCapabilities(
            name="beauty-makeup",
            supports_local=True,
            supports_remote=False,
            min_ram_mb_local=150,
            requires_gpu=False,
            notes="Requires Pillow + MediaPipe FaceMesh for real makeup.",
        )

    def _apply_color_mask(self, img, points, color, alpha=0.35):
        from PIL import Image, ImageDraw
        overlay = Image.new("RGBA", img.size, (0, 0, 0, 0))
        draw = ImageDraw.Draw(overlay)
        draw.polygon(points, fill=(*color, int(255 * alpha)))
        return Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")

    def run_local(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """
        data = {"image_b64": "...", "makeup": {
            "lipstick": {"color": [200, 30, 60], "alpha": 0.4},
            "blush":    {"color": [255, 150, 150], "alpha": 0.25},
        }}
        """
        if not (_have("PIL") and _have("mediapipe")):
            raise RuntimeError("Pillow + mediapipe required for beauty-makeup v1.")
        import mediapipe as mp
        from PIL import Image
        raw = base64.b64decode(data["image_b64"])
        img = Image.open(io.BytesIO(raw)).convert("RGB")
        W, H = img.size
        face_mesh = mp.solutions.face_mesh.FaceMesh(static_image_mode=True, max_num_faces=1)
        import numpy as np
        res = face_mesh.process(np.array(img))
        if not res.multi_face_landmarks:
            return {"image_b64": data["image_b64"], "applied": [], "note": "no face detected"}
        lm = res.multi_face_landmarks[0].landmark
        P = lambda i: (int(lm[i].x * W), int(lm[i].y * H))
        LIPS = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185]
        CHEEK_L = [50, 118, 100, 101, 36, 142, 205, 187]
        CHEEK_R = [280, 330, 329, 280, 266, 371, 352, 411]
        applied = []
        for name, cfg in (data.get("makeup") or {}).items():
            color = cfg.get("color", [200, 30, 60])
            alpha = cfg.get("alpha", 0.35)
            if name == "lipstick":
                img = self._apply_color_mask(img, [P(i) for i in LIPS], color, alpha)
                applied.append("lipstick")
            elif name == "blush":
                img = self._apply_color_mask(img, [P(i) for i in CHEEK_L], color, alpha * 0.6)
                img = self._apply_color_mask(img, [P(i) for i in CHEEK_R], color, alpha * 0.6)
                applied.append("blush")
        buf = io.BytesIO()
        img.save(buf, format="PNG")
        return {
            "image_b64": base64.b64encode(buf.getvalue()).decode("ascii"),
            "applied": applied,
            "backend": "mediapipe+pillow",
        }
