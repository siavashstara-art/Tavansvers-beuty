import time
from typing import Dict, Any
from core.contracts import EngineResult


class Executor:
    def __init__(self, config, hw, resource_manager, registry=None):
        self.config = config
        self.hw = hw
        self.rm = resource_manager
        self.registry = registry

    def _choose_mode(self, engine) -> str:
        caps = engine.capabilities()
        mode = self.config.mode
        if mode == "mobile":
            return "mobile"
        if mode == "gpu":
            if caps.supports_remote and self.config.gpu_server_url:
                return "gpu"
            return "mobile"

        # AUTO
        if caps.requires_gpu and caps.supports_remote and self.config.gpu_server_url:
            return "gpu"
        if caps.supports_local and self.rm.can_run(self.hw.free_ram_mb, caps.min_ram_mb_local):
            return "mobile"
        if caps.supports_remote and self.config.gpu_server_url:
            return "gpu"
        return "mobile"

    def run(self, engine, data: Dict[str, Any]) -> EngineResult:
        t0 = time.time()
        caps = engine.capabilities()
        mode = self._choose_mode(engine)
        try:
            if mode == "mobile":
                if not caps.supports_local:
                    return EngineResult(
                        engine=caps.name,
                        success=False,
                        mode_used="mobile",
                        error="local execution not supported and no GPU server configured",
                        elapsed_ms=int((time.time() - t0) * 1000),
                    )
                if not self.rm.acquire():
                    return EngineResult(
                        engine=caps.name,
                        success=False,
                        mode_used="mobile",
                        error="resource busy",
                        elapsed_ms=int((time.time() - t0) * 1000),
                    )
                try:
                    payload = engine.run_local(data)
                finally:
                    self.rm.release()
            else:
                payload = engine.run_remote(data)

            return EngineResult(
                engine=caps.name,
                success=True,
                mode_used=mode,
                payload=payload,
                elapsed_ms=int((time.time() - t0) * 1000),
            )
        except NotImplementedError as e:
            return EngineResult(
                engine=caps.name,
                success=False,
                mode_used=mode,
                error=f"NOT_IMPLEMENTED: {e}",
                elapsed_ms=int((time.time() - t0) * 1000),
            )
        except Exception as e:
            return EngineResult(
                engine=caps.name,
                success=False,
                mode_used=mode,
                error=str(e),
                elapsed_ms=int((time.time() - t0) * 1000),
            )
