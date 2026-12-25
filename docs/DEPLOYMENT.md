# Deployment

> **Status Notice:** `server/unified_server.py`, `server/requirements.txt`, and `server/install.sh` are present and verified locally via `bash -n` and `tests/test_server.py` (localhost HTTP smoke test). Live production deployment, `Pillow`/`MediaPipe` installation, physical Android testing, and live GPU server integration remain pending.

## Self-Hosted Server Startup

```bash
cd ~/TAVANAverse_Beauty
bash server/install.sh
export TAVANA_GPU_TOKEN='<your-strong-random-token>'
export TAVANA_PORT=8080
python3 server/unified_server.py
```

## Verification Endpoints

```bash
curl -s http://localhost:8080/health
curl -s http://localhost:8080/engines
curl -s -X POST http://localhost:8080/run/photo-transformation \
  -H "Content-Type: application/json" \
  -H "X-Tavana-Token: $TAVANA_GPU_TOKEN" \
  -d '{"image_b64":"...","ops":[{"op":"resize","width":128,"height":128}]}'
```

## Client / Dual-Mode Environment Variables (`.env.example`)

- `TAVANA_MODE`: `auto` | `mobile` | `gpu`
- `TAVANA_GPU_URL`: Self-hosted GPU server base URL (`http://` or `https://`)
- `TAVANA_GPU_TOKEN`: Secret bearer/header token (never commit to source control)
- `TAVANA_GPU_TIMEOUT`: Request timeout in seconds (default `120`)
- `TAVANA_MAX_RAM_MB`: Local RAM guard ceiling in MB (default `2048`)
- `TAVANA_PREFER_CPU`: `1` (default) or `0`
- `TAVANA_LOG_LEVEL`: `INFO` (default)
