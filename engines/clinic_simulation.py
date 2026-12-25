"""
Clinic Simulation Engine v1 — پیاده‌سازی واقعی.
عملیات: before/after با اعمال زنجیره‌ای از موتورهای دیگه (skin, beauty, face).
ذخیره تاریخچه در SQLite. خروجی: دو تصویر + متادیتا.
هشدار صادقانه: شبیه‌سازی بصری است، نه پیش‌بینی پزشکی.
وضعیت: IMPLEMENTED (v1).
"""
import base64
import io
import json
import os
import sqlite3
import time
from typing import Dict, Any
from core.contracts import BaseEngine, EngineCapabilities


class ClinicSimulationEngine(BaseEngine):
    def __init__(self, db_path: str = None):
        self.db_path = db_path or os.path.join(os.path.expanduser("~"), "tavana_clinic.db")
        self._ensure()

    def capabilities(self):
        return EngineCapabilities(
            name="clinic-simulation",
            supports_local=True,
            supports_remote=False,
            min_ram_mb_local=300,
            requires_gpu=False,
            notes="Combines skin/beauty/face engines. Visual simulation only — NOT medical advice.",
        )

    def _ensure(self):
        with sqlite3.connect(self.db_path) as c:
            c.execute("""CREATE TABLE IF NOT EXISTS sims (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                created_at REAL, params TEXT, before_b64 TEXT, after_b64 TEXT
            )""")

    def run_local(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """
        data = {"image_b64": "...", "params": {"skin": {...}, "beauty": {...}, "face": {...}}}
        """
        b64 = data["image_b64"]
        params = data.get("params", {})
        cur = b64
        applied = []
        # زنجیره‌ای: skin -> beauty -> face
        try:
            from engines.skin_transformation import SkinTransformationEngine
            if params.get("skin"):
                r = SkinTransformationEngine().run_local({"image_b64": cur, "ops": params["skin"]})
                cur = r["image_b64"]
                applied.append("skin")
        except Exception as e:
            applied.append(f"skin_skipped:{e}")
        try:
            from engines.beauty_makeup import BeautyMakeupEngine
            if params.get("beauty"):
                r = BeautyMakeupEngine().run_local({"image_b64": cur, "makeup": params["beauty"]})
                cur = r["image_b64"]
                applied.append("beauty")
        except Exception as e:
            applied.append(f"beauty_skipped:{e}")
        try:
            from engines.face_transformation import FaceTransformationEngine
            if params.get("face"):
                r = FaceTransformationEngine().run_local({"image_b64": cur, "ops": params["face"]})
                cur = r["image_b64"]
                applied.append("face")
        except Exception as e:
            applied.append(f"face_skipped:{e}")

        with sqlite3.connect(self.db_path) as c:
            c.execute(
                "INSERT INTO sims(created_at,params,before_b64,after_b64) VALUES(?,?,?,?)",
                (time.time(), json.dumps(params), b64[:64], cur[:64]),
            )
        return {
            "before_b64": b64,
            "after_b64": cur,
            "applied": applied,
            "note": "Visual simulation only; not a medical prediction.",
            "backend": "chain(skin,beauty,face)",
        }
