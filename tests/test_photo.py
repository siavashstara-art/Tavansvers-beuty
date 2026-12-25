"""تست واقعی موتور photo-transformation."""
import base64
import io
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))


def _make_tiny_png_b64() -> str:
    """یک PNG 2x2 با Pillow می‌سازیم اگر موجود باشد."""
    try:
        from PIL import Image
        img = Image.new("RGB", (2, 2), (255, 0, 0))
        buf = io.BytesIO()
        img.save(buf, format="PNG")
        return base64.b64encode(buf.getvalue()).decode("ascii")
    except ImportError:
        return ""


def test_photo_engine():
    from engines.photo_transformation import PhotoTransformationEngine
    eng = PhotoTransformationEngine()
    caps = eng.capabilities()
    assert caps.name == "photo-transformation"
    assert caps.supports_local is True
    b64 = _make_tiny_png_b64()
    if not b64:
        print("[SKIP] Pillow not installed; test skipped (honest).")
        return
    res = eng.run_local({
        "image_b64": b64,
        "ops": [
            {"op": "resize", "width": 4, "height": 4},
            {"op": "brightness", "factor": 1.2},
        ],
    })
    assert res["backend"] == "pillow"
    assert res["applied"] == ["resize", "brightness"]
    print("[PASS] photo-transformation engine ran locally (Pillow).")


if __name__ == "__main__":
    test_photo_engine()
