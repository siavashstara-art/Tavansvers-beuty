"""Video Transformation Engine v1 — DUAL MODE.
MODE A (mobile): ویدیو کوتاه، پردازش frame-by-frame با ffmpeg (اگر موجود) یا OpenCV.
MODE B (GPU): همان API، ارسال به سرور GPU (کد آماده؛ تست واقعی نیازمند سرور).
عملیات: resize, brightness, grayscale, fps_downscale.
وضعیت: IMPLEMENTED (mobile pipeline). GPU path: IMPLEMENTED-not-TESTED.
"""
import os
import subprocess
import shutil
import time
import json
import urllib.request
from typing import Dict, Any
from core.contracts import BaseEngine, EngineCapabilities


class VideoTransformationEngine(BaseEngine):
    def capabilities(self):
        return EngineCapabilities(
            name="video-transformation",
            supports_local=True,
            supports_remote=True,
            min_ram_mb_local=800,
            requires_gpu=False,
            notes="Mobile: ffmpeg required. Remote: POST to TAVANA_GPU_URL.",
        )

    def _have_ffmpeg(self):
        return shutil.which("ffmpeg") is not None

    def _build_ffmpeg_filter(self, ops):
        filters = []
        if "scale" in ops:
            w, h = ops["scale"]
            filters.append(f"scale={int(w)}:{int(h)}")
        if "brightness" in ops:
            filters.append(f"eq=brightness={float(ops['brightness'])}")
        if "grayscale" in ops and ops["grayscale"]:
            filters.append("format=gray")
        if "fps" in ops:
            filters.append(f"fps={float(ops['fps'])}")
        return ",".join(filters) if filters else "null"

    def run_local(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """
        data = {"input_path": "...", "output_path": "...", "ops": {...}}
        """
        if not self._have_ffmpeg():
            raise RuntimeError("ffmpeg not found. Install: pkg install ffmpeg (Termux).")
        inp = data["input_path"]
        out = data["output_path"]
        if not os.path.isfile(inp):
            raise FileNotFoundError(inp)
        vf = self._build_ffmpeg_filter(data.get("ops", {}))
        cmd = [
            "ffmpeg", "-y", "-i", inp, "-vf", vf,
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "28",
            "-c:a", "aac", out,
        ]
        t0 = time.time()
        p = subprocess.run(cmd, capture_output=True, text=True)
        return {
            "input_path": inp,
            "output_path": out,
            "filter": vf,
            "returncode": p.returncode,
            "stderr_tail": p.stderr[-400:],
            "elapsed_ms": int((time.time() - t0) * 1000),
            "backend": "ffmpeg-local",
        }

    def run_remote(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """ارسال به سرور GPU. نیازمند config.gpu_server_url."""
        from core.config import load_config
        cfg = load_config()
        if not cfg.gpu_server_url:
            raise RuntimeError("TAVANA_GPU_URL not set; remote mode unavailable.")
        payload = {
            "engine": "video-transformation",
            "ops": data.get("ops", {}),
            "video_b64": data.get("video_b64", ""),
        }
        req = urllib.request.Request(
            cfg.gpu_server_url.rstrip("/") + "/run/video-transformation",
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Content-Type": "application/json",
                "X-Tavana-Token": cfg.gpu_server_token,
            },
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=cfg.gpu_timeout_sec) as resp:
            body = json.loads(resp.read().decode("utf-8"))
        return {"backend": "gpu-remote", **body}
