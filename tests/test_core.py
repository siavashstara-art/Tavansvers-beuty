import os
import sys
from pathlib import Path

# Allow running directly as `python3 tests/test_core.py` from repo root
ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from core.config import Config, MODE_AUTO, MODE_GPU, MODE_MOBILE, load_config
from core.contracts import BaseEngine, EngineCapabilities
from core.executor import Executor
from core.hardware import HardwareInfo, detect
from core.resource_manager import ResourceManager


class EchoEngine(BaseEngine):
    def capabilities(self) -> EngineCapabilities:
        return EngineCapabilities(name="echo", supports_local=True, min_ram_mb_local=1)

    def run_local(self, data):
        return {"echo": data}


class GpuOnlyEngine(BaseEngine):
    def capabilities(self) -> EngineCapabilities:
        return EngineCapabilities(
            name="gpu-only-sim",
            supports_local=False,
            supports_remote=True,
            requires_gpu=True,
            min_ram_mb_local=4096,
        )

    def run_local(self, data):
        raise NotImplementedError("GPU-only engine cannot run locally.")

    def run_remote(self, data):
        return {"remote_echo": data}


def test_core():
    cfg = load_config()
    assert cfg.mode in (MODE_AUTO, MODE_MOBILE, MODE_GPU)

    hw = detect()
    assert hw.cpu_count >= 0
    print("[OK] hardware detected:\n" + hw.summary())

    rm = ResourceManager(max_ram_mb=cfg.max_ram_mb_local)
    # Test RAM guard deterministically independent of container free RAM
    assert rm.can_run(512, 100) is True
    assert rm.can_run(50, 100) is False
    assert rm.can_run(8192, cfg.max_ram_mb_local + 1) is False

    # Test resource lock acquire / busy / release
    assert rm.acquire() is True
    assert rm.active_jobs() == 1
    assert rm.acquire() is False
    rm.release()
    assert rm.active_jobs() == 0

    ex = Executor(cfg, hw, rm)
    res = ex.run(EchoEngine(), {"hello": "world"})
    assert res.success and res.payload["echo"]["hello"] == "world"
    assert res.mode_used == MODE_MOBILE
    print(f"[OK] executor ran EchoEngine in mode={res.mode_used} in {res.elapsed_ms}ms")

    # Test busy guard through Executor
    assert rm.acquire() is True
    busy_res = ex.run(EchoEngine(), {"hello": "blocked"})
    assert not busy_res.success and busy_res.error == "resource busy"
    rm.release()

    # Test AUTO fallback to GPU when configured
    gpu_cfg = Config(mode=MODE_AUTO, gpu_server_url="https://gpu.internal.local")
    gpu_ex = Executor(gpu_cfg, HardwareInfo(free_ram_mb=256), rm)
    gpu_res = gpu_ex.run(GpuOnlyEngine(), {"frame": 1})
    assert gpu_res.success and gpu_res.mode_used == MODE_GPU
    assert gpu_res.payload["remote_echo"]["frame"] == 1

    # Test honest failure when GPU-only engine has no GPU server URL
    no_gpu_ex = Executor(Config(mode=MODE_AUTO, gpu_server_url=""), hw, rm)
    fail_res = no_gpu_ex.run(GpuOnlyEngine(), {"frame": 1})
    assert not fail_res.success
    assert "no GPU server" in fail_res.error

    # Test invalid mode rejection
    old_mode = os.environ.get("TAVANA_MODE")
    try:
        os.environ["TAVANA_MODE"] = "invalid_mode"
        raised = False
        try:
            load_config()
        except ValueError:
            raised = True
        assert raised, "Invalid TAVANA_MODE must raise ValueError"
    finally:
        if old_mode is None:
            os.environ.pop("TAVANA_MODE", None)
        else:
            os.environ["TAVANA_MODE"] = old_mode

    print("[PASS] core tests passed.")


if __name__ == "__main__":
    test_core()
