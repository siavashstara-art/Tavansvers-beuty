"""
Media Library Engine — پیاده‌سازی واقعی با SQLite (کتابخانه استاندارد).
عملیات: register, list, search, delete, metadata.
وضعیت: IMPLEMENTED (منتظر تست روی گوشی).
"""
import os
import sqlite3
import time
from typing import Dict, Any

from core.contracts import BaseEngine, EngineCapabilities


class MediaLibraryEngine(BaseEngine):
    def __init__(self, db_path: str = None):
        if db_path is None:
            db_path = os.path.join(os.path.expanduser("~"), "tavana_media.db")
        self.db_path = db_path
        self._ensure_schema()

    def capabilities(self) -> EngineCapabilities:
        return EngineCapabilities(
            name="media-library",
            supports_local=True,
            supports_remote=False,
            min_ram_mb_local=20,
            requires_gpu=False,
            notes="SQLite-based, stdlib only.",
        )

    def _conn(self):
        c = sqlite3.connect(self.db_path)
        c.row_factory = sqlite3.Row
        return c

    def _ensure_schema(self):
        with self._conn() as c:
            c.execute("""
                CREATE TABLE IF NOT EXISTS media (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    path TEXT UNIQUE NOT NULL,
                    kind TEXT NOT NULL,
                    size_bytes INTEGER,
                    sha256 TEXT,
                    created_at REAL,
                    meta TEXT
                )
            """)

    def run_local(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """
        op = "register" -> {"path": "...", "kind": "image|video|audio", "meta": "..."}
        op = "list"     -> {"kind": "..."}  (اختیاری)
        op = "search"   -> {"query": "..."}
        op = "delete"   -> {"path": "..."}
        """
        op = data.get("op")
        if op == "register":
            path = data["path"]
            kind = data.get("kind", "image")
            size = os.path.getsize(path) if os.path.isfile(path) else 0
            sha = None
            if os.path.isfile(path):
                import hashlib
                h = hashlib.sha256()
                with open(path, "rb") as f:
                    for ch in iter(lambda: f.read(65536), b""):
                        h.update(ch)
                sha = h.hexdigest()
            with self._conn() as c:
                c.execute(
                    "INSERT OR REPLACE INTO media(path,kind,size_bytes,sha256,created_at,meta) VALUES(?,?,?,?,?,?)",
                    (path, kind, size, sha, time.time(), data.get("meta", ""))
                )
            return {"op": "register", "path": path, "kind": kind, "size_bytes": size}
        if op == "list":
            kind = data.get("kind")
            with self._conn() as c:
                if kind:
                    rows = c.execute("SELECT * FROM media WHERE kind=? ORDER BY created_at DESC", (kind,)).fetchall()
                else:
                    rows = c.execute("SELECT * FROM media ORDER BY created_at DESC").fetchall()
            return {"op": "list", "count": len(rows), "items": [dict(r) for r in rows]}
        if op == "search":
            q = f"%{data['query']}%"
            with self._conn() as c:
                rows = c.execute("SELECT * FROM media WHERE path LIKE ? OR meta LIKE ?", (q, q)).fetchall()
            return {"op": "search", "count": len(rows), "items": [dict(r) for r in rows]}
        if op == "delete":
            with self._conn() as c:
                c.execute("DELETE FROM media WHERE path=?", (data["path"],))
            return {"op": "delete", "path": data["path"], "deleted": True}
        raise ValueError(f"Unknown op: {op}")
