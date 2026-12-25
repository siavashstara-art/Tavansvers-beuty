"""TAVANAverse Beauty — Unified Local & Self-Hosted GPU Engine Server (v0.2)."""
import hmac
import json
import os
import sys
import time
import traceback
from http.server import BaseHTTPRequestHandler, HTTPServer
from typing import Dict

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from core.contracts import BaseEngine
from core.hardware import detect

MAX_BODY_BYTES = 25 * 1024 * 1024  # 25 MB safety limit


def detect_gpu() -> bool:
    try:
        import torch  # type: ignore

        return bool(torch.cuda.is_available())
    except ImportError:
        return False


HAS_GPU = detect_gpu()
ENGINES: Dict[str, BaseEngine] = {}


def _safe_import(module_path: str, class_name: str):
    try:
        mod = __import__(module_path, fromlist=[class_name])
        return getattr(mod, class_name)
    except Exception as exc:
        print(f"[warn] import {module_path}.{class_name} failed: {exc}", file=sys.stderr)
        return None


def register_all(db_dir: str | None = None) -> Dict[str, BaseEngine]:
    """Register all 19 TAVANAverse Beauty engines into ENGINES."""
    ENGINES.clear()
    mapping = {
        "photo-transformation": ("engines.photo_transformation", "PhotoTransformationEngine"),
        "privacy-protection": ("engines.privacy_protection", "PrivacyProtectionEngine"),
        "media-library": ("engines.media_library", "MediaLibraryEngine"),
        "beauty-makeup": ("engines.beauty_makeup", "BeautyMakeupEngine"),
        "skin-transformation": ("engines.skin_transformation", "SkinTransformationEngine"),
        "face-transformation": ("engines.face_transformation", "FaceTransformationEngine"),
        "hair-hairstyle": ("engines.hair_hairstyle", "HairHairstyleEngine"),
        "video-transformation": ("engines.video_transformation", "VideoTransformationEngine"),
        "api-sdk": ("engines.api_sdk", "ApiSdkEngine"),
        "clinic-simulation": ("engines.clinic_simulation", "ClinicSimulationEngine"),
        "body-transformation": ("engines.body_transformation", "BodyTransformationEngine"),
        "accessories-styling": ("engines.accessories_styling", "AccessoriesStylingEngine"),
        "avatar-production": ("engines.avatar_production", "AvatarProductionEngine"),
        "user-avatar-customization": ("engines.user_avatar_customization", "UserAvatarCustomizationEngine"),
        "motion-tracking": ("engines.motion_tracking", "MotionTrackingEngine"),
        "fashion-virtual-tryon": ("engines.fashion_virtual_tryon", "FashionVirtualTryonEngine"),
        "continuous-morph": ("engines.continuous_morph", "ContinuousMorphEngine"),
        "ai-generation": ("engines.ai_generation", "AIGenerationEngine"),
        "voice-character": ("engines.voice_character", "VoiceCharacterEngine"),
    }
    sqlite_engines = {
        "media-library",
        "clinic-simulation",
        "user-avatar-customization",
        "motion-tracking",
    }
    for eid, (module_path, class_name) in mapping.items():
        cls = _safe_import(module_path, class_name)
        if cls is None:
            continue
        try:
            if db_dir and eid in sqlite_engines:
                os.makedirs(db_dir, exist_ok=True)
                ENGINES[eid] = cls(db_path=os.path.join(db_dir, f"{eid}.db"))
            else:
                ENGINES[eid] = cls()
        except Exception as exc:
            print(f"[warn] {eid} init failed: {exc}", file=sys.stderr)
    return ENGINES


class Handler(BaseHTTPRequestHandler):
    server_version = "TAVANAverse/0.2"

    def log_message(self, fmt: str, *args) -> None:
        print(f"[{time.strftime('%H:%M:%S')}] {fmt % args}")

    def _send(self, code: int, obj: dict) -> None:
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _check_token(self) -> bool:
        expected = os.environ.get("TAVANA_GPU_TOKEN", "")
        if not expected:
            return True
        provided = self.headers.get("X-Tavana-Token", "")
        return hmac.compare_digest(provided, expected)

    def do_GET(self) -> None:
        path = self.path.split("?", 1)[0]
        if path == "/health":
            hw = detect()
            return self._send(
                200,
                {
                    "status": "ok",
                    "gpu": HAS_GPU,
                    "engines": len(ENGINES),
                    "cpu": hw.cpu_count,
                    "ram_mb": hw.total_ram_mb,
                },
            )
        if path == "/engines":
            items = [
                {
                    "id": eid,
                    "name": eng.capabilities().name,
                    "local": eng.capabilities().supports_local,
                    "remote": eng.capabilities().supports_remote,
                    "requires_gpu": eng.capabilities().requires_gpu,
                }
                for eid, eng in ENGINES.items()
            ]
            return self._send(200, {"engines": items})
        return self._send(404, {"error": "not found"})

    def do_POST(self) -> None:
        if not self._check_token():
            return self._send(401, {"error": "unauthorized"})
        path = self.path.split("?", 1)[0]
        if not path.startswith("/run/"):
            return self._send(404, {"error": "POST /run/<id>"})
        eid = path[5:]
        eng = ENGINES.get(eid)
        if not eng:
            return self._send(404, {"error": f"unknown engine {eid}"})

        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length < 0 or length > MAX_BODY_BYTES:
                return self._send(413, {"error": "payload too large"})
            raw = self.rfile.read(length).decode("utf-8") if length else "{}"
            body = json.loads(raw)
            if not isinstance(body, dict):
                return self._send(400, {"error": "json body must be an object"})
            data = body.get("payload", body)
        except Exception as exc:
            return self._send(400, {"error": f"bad json: {exc}"})

        caps = eng.capabilities()
        try:
            if caps.requires_gpu and not HAS_GPU:
                return self._send(503, {"error": "gpu_required", "engine": eid})
            if caps.supports_local:
                result = eng.run_local(data)
                return self._send(
                    200, {"ok": True, "engine": eid, "mode": "local", "result": result}
                )
            if caps.supports_remote:
                result = eng.run_remote(data)
                return self._send(
                    200, {"ok": True, "engine": eid, "mode": "remote", "result": result}
                )
            return self._send(501, {"error": "no execution path"})
        except NotImplementedError as exc:
            return self._send(501, {"error": "not_implemented", "detail": str(exc)})
        except Exception as exc:
            print(traceback.format_exc(), file=sys.stderr)
            return self._send(500, {"error": str(exc)})


def main() -> None:
    host = os.environ.get("TAVANA_HOST", "0.0.0.0")
    port = int(os.environ.get("TAVANA_PORT", "8080"))
    print("[TAVANA] hardware...")
    print(detect().summary())
    print(f"[TAVANA] GPU: {HAS_GPU}")
    register_all()
    print(f"[TAVANA] {len(ENGINES)} engines loaded")
    print(f"[TAVANA] http://{host}:{port}")
    HTTPServer((host, port), Handler).serve_forever()


if __name__ == "__main__":
    main()
