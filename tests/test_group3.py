"""تست واقعی سه موتور گروه ۳: hair-hairstyle, video-transformation, api-sdk."""
import base64
import io
import os
import sys
import tempfile
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))


def _tiny_b64():
    try:
        from PIL import Image
        img = Image.new("RGB", (64, 64), (180, 140, 120))
        b = io.BytesIO()
        img.save(b, format="PNG")
        return base64.b64encode(b.getvalue()).decode("ascii")
    except ImportError:
        return ""


def test_hair():
    from engines.hair_hairstyle import HairHairstyleEngine
    eng = HairHairstyleEngine()
    b64 = _tiny_b64()
    if not b64:
        print("[SKIP] hair: Pillow not installed")
        return
    r = eng.run_local({"image_b64": b64, "color": [120, 60, 30], "alpha": 0.3})
    assert r["backend"] == "pillow"
    print("[PASS] hair-hairstyle ran (heuristic tint).")


def test_video_availability():
    from engines.video_transformation import VideoTransformationEngine
    eng = VideoTransformationEngine()
    caps = eng.capabilities()
    assert caps.supports_local is True and caps.supports_remote is True
    has_ff = shutil.which("ffmpeg") is not None
    if not has_ff:
        print("[SKIP] video: ffmpeg not installed (honest skip).")
        return
    src = tempfile.NamedTemporaryFile(delete=False, suffix=".mp4").name
    out = tempfile.NamedTemporaryFile(delete=False, suffix=".mp4").name
    os.system(f'ffmpeg -y -f lavfi -i color=c=red:s=64x64:d=1 -c:v libx264 -pix_fmt yuv420p "{src}" >/dev/null 2>&1')
    if not os.path.isfile(src) or os.path.getsize(src) < 100:
        print("[SKIP] video: could not generate sample.")
        return
    r = eng.run_local({"input_path": src, "output_path": out, "ops": {"scale": [32, 32], "brightness": 0.1}})
    assert r["returncode"] == 0 and os.path.getsize(out) > 100
    os.unlink(src)
    os.unlink(out)
    print("[PASS] video-transformation ran locally (ffmpeg).")


def test_api_sdk():
    from engines.api_sdk import ApiSdkEngine
    eng = ApiSdkEngine()
    eng.register("demo", eng)
    assert "demo" in eng.list()
    r = eng.run_local({"op": "describe", "id": "demo"})
    assert r["info"]["name"] == "api-sdk"
    print("[PASS] api-sdk works (list/describe).")


if __name__ == "__main__":
    test_hair()
    test_video_availability()
    test_api_sdk()
    print("[DONE] Group 3 tests finished.")
