"""Motion Tracking Engine v1 — پیاده‌سازی واقعی (روی تصویر/فریم).
عملیات: pose detection + landmark extraction + ذخیره سری زمانی در SQLite.
برای ویدیو: در نسخه بعد با video engine ترکیب می‌شود.
نیاز: MediaPipe Pose + Pillow.
وضعیت: IMPLEMENTED (single frame); video pipeline: PLANNED.
"""
import base64
import io
import json
import os
import sqlite3
import time
from typing import Any, Dict, Optional

from core.contracts import BaseEngine, EngineCapabilities


def _have_m(mod: str) -> bool:
    try:
        __import__(mod)
        return True
    except ImportError:
        return False


class MotionTrackingEngine(BaseEngine):
    def __init__(self, db_path: Optional[str] = None):
        self.db_path = db_path or os.path.join(os.path.expanduser("~"), "tavana_motion.db")
        self._ensure()

    def capabilities(self) -> EngineCapabilities:
        return EngineCapabilities(
            name="motion-tracking",
            supports_local=True,
            supports_remote=False,
            min_ram_mb_local=250,
            requires_gpu=False,
            notes="Single-frame pose tracking. Video sequence: PLANNED.",
        )

    def _ensure(self) -> None:
        with sqlite3.connect(self.db_path) as c:
            c.execute(
                """CREATE TABLE IF NOT EXISTS frames (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    session_id TEXT,
                    ts REAL,
                    landmarks TEXT
                )"""
            )

    def run_local(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """
        data = {"image_b64": "...", "session_id": "s1"}  (یک فریم)
        خروجی: 33 keypoint + ذخیره در DB
        """
        if not (_have_m("PIL") and _have_m("mediapipe")):
            raise RuntimeError("Pillow + mediapipe required.")
        import mediapipe as mp
        import numpy as np
        from PIL import Image

        raw = base64.b64decode(data["image_b64"])
        img = Image.open(io.BytesIO(raw)).convert("RGB")
        W, H = img.size
        pose = mp.solutions.pose.Pose(static_image_mode=True, model_complexity=0)
        res = pose.process(np.array(img))
        if not res.pose_landmarks:
            return {"found": False, "landmarks": []}

        pts = [(int(l.x * W), int(l.y * H), round(l.z, 3)) for l in res.pose_landmarks.landmark]
        sid = data.get("session_id", "default")
        with sqlite3.connect(self.db_path) as c:
            c.execute(
                "INSERT INTO frames(session_id,ts,landmarks) VALUES(?,?,?)",
                (sid, time.time(), json.dumps(pts)),
            )
        return {
            "found": True,
            "landmarks_count": len(pts),
            "landmarks": pts[:5],
            "session_id": sid,
            "backend": "mediapipe-pose",
        }
