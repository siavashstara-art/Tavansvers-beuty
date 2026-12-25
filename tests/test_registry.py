"""تست ModelRegistry و ModelSpec."""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from core.model_registry import build_default_registry


def test_model_registry():
    reg = build_default_registry()
    all_specs = reg.list_all()
    assert len(all_specs) >= 4, "Should have at least pillow, opencv, facemesh, pose specs"

    photo_specs = reg.list_by_engine("photo-transformation")
    assert len(photo_specs) >= 2

    # Test safe loading (returns None if library not installed in container)
    pillow_spec = reg.get_spec("pillow")
    assert pillow_spec is not None
    assert pillow_spec.size_mb == 3

    print("[PASS] ModelRegistry tests passed.")


if __name__ == "__main__":
    test_model_registry()
