"""Real HTTP smoke test for server/unified_server.py on an ephemeral localhost port."""
import json
import os
import sys
import tempfile
import threading
import urllib.error
import urllib.request
from http.server import HTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from server import unified_server


def _req(
    url: str,
    method: str = "GET",
    data: dict | None = None,
    headers: dict | None = None,
):
    req_headers = dict(headers or {})
    body = None
    if data is not None:
        body = json.dumps(data).encode("utf-8")
        req_headers.setdefault("Content-Type", "application/json")
    req = urllib.request.Request(url, data=body, headers=req_headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            raw = resp.read().decode("utf-8")
            return resp.status, json.loads(raw) if raw else {}, dict(resp.headers)
    except urllib.error.HTTPError as exc:
        try:
            raw = exc.read().decode("utf-8")
            parsed = json.loads(raw) if raw else {}
        except Exception:
            parsed = {}
        return exc.code, parsed, dict(exc.headers)


def test_unified_server():
    old_token = os.environ.get("TAVANA_GPU_TOKEN")
    old_cors = os.environ.get("TAVANA_CORS_ORIGINS")
    os.environ["TAVANA_GPU_TOKEN"] = "test-token-123"
    os.environ["TAVANA_CORS_ORIGINS"] = "https://partner.example.com"
    try:
        with tempfile.TemporaryDirectory(prefix="tavana_srv_") as tmp_dir:
            unified_server.register_all(db_dir=tmp_dir)
            assert len(unified_server.ENGINES) == 19

            httpd = HTTPServer(("127.0.0.1", 0), unified_server.Handler)
            port = httpd.server_address[1]
            thread = threading.Thread(target=httpd.serve_forever, daemon=True)
            thread.start()
            try:
                base = f"http://127.0.0.1:{port}"

                code, health, hdrs = _req(
                    f"{base}/health",
                    headers={"Origin": "https://partner.example.com"},
                )
                assert code == 200 and health["status"] == "ok" and health["engines"] == 19
                assert hdrs.get("Access-Control-Allow-Origin") == "https://partner.example.com"
                assert hdrs.get("X-Content-Type-Options") == "nosniff"

                # Untrusted origin must NOT receive CORS header
                code, _, evil_hdrs = _req(
                    f"{base}/api/v1/run/api-sdk",
                    method="OPTIONS",
                    headers={"Origin": "https://untrusted.example.org"},
                )
                assert code == 204
                assert "Access-Control-Allow-Origin" not in evil_hdrs

                # Trusted origin preflight succeeds cleanly
                code, _, opt_hdrs = _req(
                    f"{base}/api/v1/run/api-sdk",
                    method="OPTIONS",
                    headers={"Origin": "https://partner.example.com"},
                )
                assert code == 204
                assert opt_hdrs.get("Access-Control-Allow-Origin") == "https://partner.example.com"
                assert "Authorization" in opt_hdrs.get("Access-Control-Allow-Headers", "")

                # Wildcard CORS env must NOT emit '*' on authenticated POST endpoints
                os.environ["TAVANA_CORS_ORIGINS"] = "*"
                code, _, auth_wc_hdrs = _req(
                    f"{base}/api/v1/run/api-sdk",
                    method="OPTIONS",
                    headers={"Origin": "https://any.example.com"},
                )
                assert code == 204
                assert "Access-Control-Allow-Origin" not in auth_wc_hdrs
                os.environ["TAVANA_CORS_ORIGINS"] = "https://partner.example.com"

                code, eng_list, _ = _req(f"{base}/engines")
                assert code == 200 and len(eng_list["engines"]) == 19

                # OpenAPI 3.1 discovery for external applications
                code, spec, _ = _req(f"{base}/api/v1/openapi.json")
                assert code == 200 and spec["openapi"] == "3.1.0"
                assert "/api/v1/run/{engine_id}" in spec["paths"]

                # Unauthorized without token
                code, _, _ = _req(f"{base}/run/api-sdk", "POST", {"op": "list"})
                assert code == 401

                # Authorized with X-Tavana-Token
                code, res, _ = _req(
                    f"{base}/run/api-sdk",
                    "POST",
                    {"payload": {"op": "list"}},
                    headers={"X-Tavana-Token": "test-token-123"},
                )
                assert code == 200 and res["ok"] is True and res["mode"] == "local"

                # Authorized with standard Bearer token via versioned /api/v1 route
                code, res_v1, _ = _req(
                    f"{base}/api/v1/run/api-sdk",
                    "POST",
                    {"payload": {"op": "list"}},
                    headers={"Authorization": "Bearer test-token-123"},
                )
                assert code == 200 and res_v1["ok"] is True

                code, gpu_res, _ = _req(
                    f"{base}/run/ai-generation",
                    "POST",
                    {"payload": {"prompt": "test"}},
                    headers={"X-Tavana-Token": "test-token-123"},
                )
                assert code == 503 and gpu_res["error"] == "gpu_required"

                code, _, _ = _req(
                    f"{base}/run/does-not-exist",
                    "POST",
                    {},
                    headers={"X-Tavana-Token": "test-token-123"},
                )
                assert code == 404

                print(
                    "[PASS] unified_server smoke tests passed "
                    "(health, engines, openapi, strict-cors, bearer, api/v1, 401, 200, 503, 404)."
                )
            finally:
                httpd.shutdown()
                httpd.server_close()
    finally:
        if old_token is None:
            os.environ.pop("TAVANA_GPU_TOKEN", None)
        else:
            os.environ["TAVANA_GPU_TOKEN"] = old_token
        if old_cors is None:
            os.environ.pop("TAVANA_CORS_ORIGINS", None)
        else:
            os.environ["TAVANA_CORS_ORIGINS"] = old_cors


if __name__ == "__main__":
    test_unified_server()
