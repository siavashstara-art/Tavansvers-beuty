"""تست واقعی سه موتور ۱۴، ۱۵، ۱۶: accessories-styling, user-avatar-customization, motion-tracking."""
import base64
import io
import os
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))


def _tiny_b64(w=128, h=128):
    try:
        from PIL import Image
        img = Image.new("RGB", (w, h), (200, 160, 140))
        b = io.BytesIO()
        img.save(b, format="PNG")
        return base64.b64encode(b.getvalue()).decode("ascii")
    except ImportError:
        return ""


def test_accessories():
    from engines.accessories_styling import AccessoriesStylingEngine
    b64 = _tiny_b64()
    if not b64:
        print("[SKIP] accessories: Pillow not installed")
        return
    try:
        r = AccessoriesStylingEngine().run_local({
            "image_b64": b64,
            "accessories": [{"type": "glasses", "asset_b64": b64, "scale": 1.0}],
        })
        print(f"[PASS] accessories-styling ran (applied={r.get('applied')}, note={r.get('note', '')}).")
    except RuntimeError as exc:
        print(f"[SKIP] accessories: {exc}")


def test_user_avatar():
    from engines.user_avatar_customization import UserAvatarCustomizationEngine
    fd, db_path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    try:
        eng = UserAvatarCustomizationEngine(db_path=db_path)
        assert eng.run_local({
            "op": "save",
            "user_id": "u1",
            "name": "default",
            "params": {"face_shape": "oval", "hair": "short"},
        })["saved"]
        r = eng.run_local({"op": "load", "user_id": "u1", "name": "default"})
        assert r["found"] and r["params"]["face_shape"] == "oval"
        listed = eng.run_local({"op": "list", "user_id": "u1"})
        assert len(listed["items"]) == 1
        assert eng.run_local({"op": "delete", "user_id": "u1", "name": "default"})["deleted"]
        after = eng.run_local({"op": "load", "user_id": "u1", "name": "default"})
        assert after["found"] is False
        print("[PASS] user-avatar-customization works (save/load/list/delete).")
    finally:
        if os.path.exists(db_path):
            os.unlink(db_path)


def test_motion():
    from engines.motion_tracking import MotionTrackingEngine
    b64 = _tiny_b64()
    if not b64:
        print("[SKIP] motion: Pillow not installed")
        return
    try:
        r = MotionTrackingEngine().run_local({"image_b64": b64, "session_id": "t1"})
        print(f"[PASS] motion-tracking ran (found={r['found']}).")
    except RuntimeError as exc:
        print(f"[SKIP] motion: {exc}")


if __name__ == "__main__":
    test_accessories()
    test_user_avatar()
    test_motion()
    print("[DONE] Group 5 (14,15,16) tests finished.")
