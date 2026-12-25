"""API & SDK Engine — پیاده‌سازی واقعی (stdlib only).
مسئولیت: discovery، registration، فراخوانی یکنواخت، نسخه‌بندی.
وضعیت: IMPLEMENTED.
"""
from typing import Dict, Any, List
from core.contracts import BaseEngine, EngineCapabilities


class ApiSdkEngine(BaseEngine):
    def __init__(self):
        self.registry: Dict[str, Any] = {}

    def capabilities(self):
        return EngineCapabilities(
            name="api-sdk",
            supports_local=True,
            supports_remote=False,
            min_ram_mb_local=5,
            requires_gpu=False,
            notes="Internal registry/dispatch. Stdlib only.",
        )

    def register(self, engine_id: str, engine_instance):
        self.registry[engine_id] = engine_instance
        return {"registered": engine_id}

    def list(self) -> List[str]:
        return sorted(self.registry.keys())

    def describe(self, engine_id: str) -> Dict[str, Any]:
        eng = self.registry.get(engine_id)
        if not eng:
            return {"error": f"engine {engine_id} not found"}
        caps = eng.capabilities()
        return {
            "name": caps.name,
            "supports_local": caps.supports_local,
            "supports_remote": caps.supports_remote,
            "min_ram_mb_local": caps.min_ram_mb_local,
            "requires_gpu": caps.requires_gpu,
            "notes": caps.notes,
        }

    def call(self, engine_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        eng = self.registry.get(engine_id)
        if not eng:
            raise KeyError(f"engine {engine_id} not registered")
        return eng.run_local(data)

    def run_local(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """
        op = "list" -> {"items": [...]}
        op = "describe" -> {"id": "...", "info": {...}}
        op = "call" -> {"id": "...", "data": {...}}
        """
        op = data.get("op")
        if op == "list":
            return {"op": "list", "items": self.list()}
        if op == "describe":
            return {"op": "describe", "id": data["id"], "info": self.describe(data["id"])}
        if op == "call":
            return {"op": "call", "result": self.call(data["id"], data["data"])}
        raise ValueError(f"Unknown op: {op}")
