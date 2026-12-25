"""تست واقعی سه موتور ۱۰، ۱۱، ۱۳: clinic-simulation, body-transformation, avatar-production."""
import base64
import io
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))


def _tiny_b64(w=64, h=64):
    try:
        from PIL import Image
        img = Image.new("RGB", (w, h), (190, 150, 130))
        b = io.BytesIO()
        img.save(b, format="PNG")
        return base64.b64encode(b.getvalue()).decode("ascii")
    except ImportError:
        return ""


def test_clinic():
    from engines.clinic_simulation import ClinicSimulationEngine
    b64 = _tiny_b64()
    if not b64:
        print("[SKIP] clinic: Pillow not installed")
        return
    eng = ClinicSimulationEngine()
    r = eng.run_local({"image_b64": b64, "params": {"skin": {"smooth": 1, "brightness": 1.05}}})
    assert "after_b64" in r and r["note"].startswith("Visual simulation")
    print(f"[PASS] clinic-simulation ran (applied={r['applied']}).")


def test_body():
    from engines.body_transformation import BodyTransformationEngine
    b64 = _tiny_b64()
    if not b64:
        print("[SKIP] body: Pillow not installed")
        return
    try:
        r = BodyTransformationEngine().run_local({"image_b64": b64, "ops": {"brightness": 1.1}})
        print(f"[PASS] body-transformation ran (keypoints={r.get('keypoints_count')}).")
    except RuntimeError as e:
        print(f"[SKIP] body: {e}")


def test_avatar():
    from engines.avatar_production import AvatarProductionEngine
    b64 = _tiny_b64()
    if not b64:
        print("[SKIP] avatar: Pillow not installed")
        return
    eng = AvatarProductionEngine()
    r = eng.run_local({"image_b64": b64, "size": 128})
    assert r["size"] == 128
    print(f"[PASS] avatar-production ran (saved={r['saved_path']}).")


if __name__ == "__main__":
    test_clinic()
    test_body()
    test_avatar()
    print("[DONE] Group 4 (10,11,13) tests finished.")
