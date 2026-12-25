"""تست واقعی: تأیید می‌کند که این ۴ موتور در local به‌درستی NotImplementedError می‌دهند."""
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from core.config import Config
from core.gpu_client import post_to_gpu
from engines.ai_generation import AIGenerationEngine
from engines.continuous_morph import ContinuousMorphEngine
from engines.fashion_virtual_tryon import FashionVirtualTryonEngine
from engines.voice_character import VoiceCharacterEngine


def test_gpu_only_contracts():
    for cls in (
        FashionVirtualTryonEngine,
        ContinuousMorphEngine,
        AIGenerationEngine,
        VoiceCharacterEngine,
    ):
        eng = cls()
        caps = eng.capabilities()
        assert caps.supports_local is False, f"{caps.name} must be local=False"
        assert caps.supports_remote is True, f"{caps.name} must be remote=True"
        assert caps.requires_gpu is True, f"{caps.name} must require GPU"
        try:
            eng.run_local({"dummy": 1})
            raise AssertionError(f"{caps.name}: run_local should have raised NotImplementedError")
        except NotImplementedError:
            pass
        print(f"[PASS] {caps.name}: local correctly refused (GPU-only).")


def test_remote_requires_url():
    eng = AIGenerationEngine()
    try:
        eng.run_remote({"prompt": "test"})
        print("[WARN] remote succeeded unexpectedly (a GPU server is configured).")
    except RuntimeError as exc:
        msg = str(exc)
        if "TAVANA_GPU_URL" in msg or "unreachable" in msg or "HTTP" in msg:
            print(f"[PASS] ai-generation remote correctly failed without server: {msg[:60]}")
        else:
            raise


def test_invalid_gpu_url_scheme():
    bad_cfg = Config(gpu_server_url="file:///etc/passwd")
    try:
        post_to_gpu(bad_cfg, "ai-generation", {"prompt": "test"})
        raise AssertionError("Non-http(s) URL must be rejected")
    except RuntimeError as exc:
        assert "http://" in str(exc) or "https://" in str(exc)
        print("[PASS] gpu_client rejected invalid URL scheme.")


if __name__ == "__main__":
    test_gpu_only_contracts()
    test_remote_requires_url()
    test_invalid_gpu_url_scheme()
    print("[DONE] GPU-only engines verified (honest state).")
