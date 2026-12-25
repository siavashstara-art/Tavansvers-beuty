"""کلاینت مشترک برای ارسال کار به GPU server.
استفاده توسط همه موتورهای GPU-only.
"""
import json
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Dict


def post_to_gpu(config, engine_id: str, payload: Dict[str, Any]) -> Dict[str, Any]:
    if not config.gpu_server_url:
        raise RuntimeError("TAVANA_GPU_URL not set; GPU engine unavailable.")

    parsed = urllib.parse.urlparse(config.gpu_server_url)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        raise RuntimeError("TAVANA_GPU_URL must be a valid http:// or https:// URL.")

    url = config.gpu_server_url.rstrip("/") + f"/run/{engine_id}"
    body = json.dumps({"engine": engine_id, "payload": payload}).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=body,
        headers={
            "Content-Type": "application/json",
            "X-Tavana-Token": config.gpu_server_token,
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=config.gpu_timeout_sec) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        raise RuntimeError(f"GPU server HTTP {exc.code}: {exc.read()[:200]!r}") from exc
    except urllib.error.URLError as exc:
        raise RuntimeError(f"GPU server unreachable: {exc.reason}") from exc
