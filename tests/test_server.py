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


def _req(url: str, method: str = "GET", data: dict | None = None, token: str = ""):
    headers = {}
    body = None
    if data is not None:
        body = json.dumps(data).encode("utf-8")
        headers["Content-Type"] = "application/json"
    if token:
        headers["X-Tavana-Token"] = token
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        return exc.code, json.loads(exc.read().decode("utf-8"))


def test_unified_server():
    old_token = os.environ.get("TAVANA_GPU_TOKEN")
    os.environ["TAVANA_GPU_TOKEN"] = "test-token-123"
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

                code, health = _req(f"{base}/health")
                assert code == 200 and health["status"] == "ok" and health["engines"] == 19

                code, eng_list = _req(f"{base}/engines")
                assert code == 200 and len(eng_list["engines"]) == 19

                code, _ = _req(f"{base}/run/api-sdk", "POST", {"op": "list"})
                assert code == 401

                code, res = _req(
                    f"{base}/run/api-sdk",
                    "POST",
                    {"payload": {"op": "list"}},
                    token="test-token-123",
                )
                assert code == 200 and res["ok"] is True and res["mode"] == "local"

                code, gpu_res = _req(
                    f"{base}/run/ai-generation",
                    "POST",
                    {"payload": {"prompt": "test"}},
                    token="test-token-123",
                )
                assert code == 503 and gpu_res["error"] == "gpu_required"

                code, nf = _req(
                    f"{base}/run/does-not-exist",
                    "POST",
                    {},
                    token="test-token-123",
                )
                assert code == 404

                print("[PASS] unified_server smoke tests passed (health, engines, 401, 200, 503, 404).")
            finally:
                httpd.shutdown()
                httpd.server_close()
    finally:
        if old_token is None:
            os.environ.pop("TAVANA_GPU_TOKEN", None)
        else:
            os.environ["TAVANA_GPU_TOKEN"] = old_token


if __name__ == "__main__":
    test_unified_server()
