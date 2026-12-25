"""Accessories & Styling Engine v1 — پیاده‌سازی واقعی.
عملیات: قرار دادن عینک/جواهر روی صورت با استفاده از landmark های MediaPipe.
نیاز: Pillow + MediaPipe FaceMesh.
وضعیت: IMPLEMENTED (v1: عینک و گوشواره ساده).
"""
import base64
import io
from typing import Any, Dict

from core.contracts import BaseEngine, EngineCapabilities


def _have(mod: str) -> bool:
    try:
        __import__(mod)
        return True
    except ImportError:
        return False


class AccessoriesStylingEngine(BaseEngine):
    def capabilities(self) -> EngineCapabilities:
        return EngineCapabilities(
            name="accessories-styling",
            supports_local=True,
            supports_remote=False,
            min_ram_mb_local=200,
            requires_gpu=False,
            notes="Pillow + MediaPipe FaceMesh. v1: glasses, earrings.",
        )

    def _paste_scaled(self, base_img, asset_img, center_xy, width: int):
        if width <= 0 or asset_img.width <= 0:
            return base_img
        ratio = width / asset_img.width
        new_h = max(1, int(asset_img.height * ratio))
        asset = asset_img.resize((int(width), new_h))
        x = int(center_xy[0] - asset.width / 2)
        y = int(center_xy[1] - asset.height / 2)
        base_img.paste(asset, (x, y), asset if asset.mode == "RGBA" else None)
        return base_img

    def run_local(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """
        data = {"image_b64": "...", "accessories": [
            {"type": "glasses", "asset_b64": "...", "scale": 1.0},
            {"type": "earrings", "asset_b64": "...", "scale": 0.8}
        ]}
        """
        if not (_have("PIL") and _have("mediapipe")):
            raise RuntimeError("Pillow + mediapipe required.")
        import mediapipe as mp
        import numpy as np
        from PIL import Image

        raw = base64.b64decode(data["image_b64"])
        img = Image.open(io.BytesIO(raw)).convert("RGBA")
        W, H = img.size
        fm = mp.solutions.face_mesh.FaceMesh(static_image_mode=True, max_num_faces=1)
        res = fm.process(np.array(img.convert("RGB")))
        if not res.multi_face_landmarks:
            return {"image_b64": data["image_b64"], "applied": [], "note": "no face detected"}

        lm = res.multi_face_landmarks[0].landmark
        P = lambda i: (int(lm[i].x * W), int(lm[i].y * H))
        left_eye, right_eye = P(33), P(263)
        left_ear, right_ear = P(234), P(454)
        eye_dist = abs(right_eye[0] - left_eye[0])
        eye_mid = ((left_eye[0] + right_eye[0]) // 2, (left_eye[1] + right_eye[1]) // 2)

        applied = []
        for acc in data.get("accessories", []):
            if not acc.get("asset_b64"):
                continue
            a_img = Image.open(io.BytesIO(base64.b64decode(acc["asset_b64"]))).convert("RGBA")
            acc_type = acc.get("type", "glasses")
            scale = float(acc.get("scale", 1.0))
            if acc_type == "glasses":
                width = int(eye_dist * 1.4 * scale)
                img = self._paste_scaled(img, a_img, eye_mid, width)
                applied.append("glasses")
            elif acc_type == "earrings":
                width = int(W * 0.1 * scale)
                img = self._paste_scaled(img, a_img, left_ear, width)
                img = self._paste_scaled(img, a_img, right_ear, width)
                applied.append("earrings")

        buf = io.BytesIO()
        img.convert("RGB").save(buf, format="PNG")
        return {
            "image_b64": base64.b64encode(buf.getvalue()).decode("ascii"),
            "applied": applied,
            "backend": "mediapipe+pillow",
        }
