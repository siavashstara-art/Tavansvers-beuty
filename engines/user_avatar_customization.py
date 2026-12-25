"""User Avatar Customization Engine v1 — پیاده‌سازی واقعی.
عملیات: ذخیره/بارگذاری تنظیمات آواتار در SQLite (پارامترهای صورت/بدن).
وضعیت: IMPLEMENTED (ذخیره تنظیمات). اعمال واقعی روی مدل 3D → PLANNED.
"""
import json
import os
import sqlite3
import time
from typing import Any, Dict, Optional

from core.contracts import BaseEngine, EngineCapabilities


class UserAvatarCustomizationEngine(BaseEngine):
    def __init__(self, db_path: Optional[str] = None):
        self.db_path = db_path or os.path.join(os.path.expanduser("~"), "tavana_avatars.db")
        self._ensure()

    def capabilities(self) -> EngineCapabilities:
        return EngineCapabilities(
            name="user-avatar-customization",
            supports_local=True,
            supports_remote=False,
            min_ram_mb_local=15,
            requires_gpu=False,
            notes="Stores avatar parameter presets in SQLite. 3D apply is PLANNED.",
        )

    def _ensure(self) -> None:
        with sqlite3.connect(self.db_path) as c:
            c.execute(
                """CREATE TABLE IF NOT EXISTS presets (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id TEXT,
                    name TEXT,
                    params TEXT,
                    updated_at REAL
                )"""
            )

    def run_local(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """
        op = "save"   -> {"user_id": "u1", "name": "default", "params": {...}}
        op = "load"   -> {"user_id": "u1", "name": "default"}
        op = "list"   -> {"user_id": "u1"}
        op = "delete" -> {"user_id": "u1", "name": "default"}
        """
        op = data.get("op")
        uid = data.get("user_id", "default")
        if op == "save":
            name = data["name"]
            params = json.dumps(data.get("params", {}))
            with sqlite3.connect(self.db_path) as c:
                c.execute("DELETE FROM presets WHERE user_id=? AND name=?", (uid, name))
                c.execute(
                    "INSERT INTO presets(user_id,name,params,updated_at) VALUES(?,?,?,?)",
                    (uid, name, params, time.time()),
                )
            return {"op": "save", "user_id": uid, "name": name, "saved": True}
        if op == "load":
            with sqlite3.connect(self.db_path) as c:
                row = c.execute(
                    "SELECT params FROM presets WHERE user_id=? AND name=?",
                    (uid, data["name"]),
                ).fetchone()
            return {
                "op": "load",
                "found": bool(row),
                "params": json.loads(row[0]) if row else {},
            }
        if op == "list":
            with sqlite3.connect(self.db_path) as c:
                rows = c.execute(
                    "SELECT name,updated_at FROM presets WHERE user_id=?",
                    (uid,),
                ).fetchall()
            return {
                "op": "list",
                "items": [{"name": r[0], "updated_at": r[1]} for r in rows],
            }
        if op == "delete":
            with sqlite3.connect(self.db_path) as c:
                c.execute("DELETE FROM presets WHERE user_id=? AND name=?", (uid, data["name"]))
            return {"op": "delete", "deleted": True}
        raise ValueError(f"Unknown op: {op}")
