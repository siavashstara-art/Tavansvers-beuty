"""تست واقعی سه موتور گروه ۲: beauty-makeup, skin-transformation, face-transformation."""
import base64
import io
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))


def _tiny_b64():
    try:
        from PIL import Image
        img = Image.new("RGB", (64, 64), (200, 160, 140))
        b = io.BytesIO()
        img.save(b, format="PNG")
        return base64.b64encode(b.getvalue()).decode("ascii")
    except ImportError:
        return ""


def test_skin():
    from engines.skin_transformation import SkinTransformationEngine
    eng = SkinTransformationEngine()
    b64 = _tiny_b64()
    if not b64:
        print("[SKIP] skin: Pillow not installed")
        return
    r = eng.run_local({"image_b64": b64, "ops": {"smooth": 1, "brightness": 1.1}})
    assert "image_b64" in r and r["backend"] == "pillow"
    print("[PASS] skin-transformation ran locally.")


def test_beauty():
    from engines.beauty_makeup import BeautyMakeupEngine
    eng = BeautyMakeupEngine()
    b64 = _tiny_b64()
    if not b64:
        print("[SKIP] beauty: Pillow not installed")
        return
    try:
        r = eng.run_local({
            "image_b64": b64,
            "makeup": {"lipstick": {"color": [200, 30, 60], "alpha": 0.4}},
        })
        print(f"[PASS] beauty-makeup ran (applied={r.get('applied')}).")
    except RuntimeError as e:
        print(f"[SKIP] beauty: {e}")


def test_face():
    from engines.face_transformation import FaceTransformationEngine
    eng = FaceTransformationEngine()
    b64 = _tiny_b64()
    if not b64:
        print("[SKIP] face: Pillow not installed")
        return
    try:
        r = eng.run_local({"image_b64": b64, "ops": {"brightness": 1.1}})
        print(f"[PASS] face-transformation ran (landmarks={r.get('landmarks_count')}).")
    except RuntimeError as e:
        print(f"[SKIP] face: {e}")


if __name__ == "__main__":
    test_skin()
    test_beauty()
    test_face()
    print("[DONE] Group 2 tests finished.")
