# Test Report (Honest Snapshot)

## Executed Suites in This Environment

### Python (`npm run test:py` & `python3 tests/test_all_engines.py`)
- `tests/test_core.py` — **PASS** (Dual-Mode config, hardware probe, RAM guard, lock, GPU escalation, invalid mode rejection)
- `tests/test_registry.py` — **PASS** (`ModelRegistry` default specs)
- `tests/test_privacy_media.py` — **PASS** (`privacy-protection` hash/isolate/secure_delete/cleanup + `media-library` SQLite register/list/search/delete)
- `tests/test_group3.py` — **PASS / SKIP** (`video-transformation` local ffmpeg **PASS**, `api-sdk` **PASS**, `hair-hairstyle` **SKIP** — Pillow not installed)
- `tests/test_group5.py` — **PASS / SKIP** (`user-avatar-customization` SQLite save/load/list/delete **PASS**, `accessories-styling` & `motion-tracking` **SKIP** — Pillow not installed)
- `tests/test_photo.py` — **SKIP** (Pillow not installed)
- `tests/test_group2.py` — **SKIP** (`skin`, `beauty`, `face` — Pillow not installed)
- `tests/test_group4.py` — **SKIP** (`clinic`, `body`, `avatar` — Pillow not installed)
- `tests/test_gpu_engines.py` — **PASS** (all 4 GPU-only engines refuse local execution with `NotImplementedError`; invalid URL scheme rejected; missing `TAVANA_GPU_URL` rejected)
- `tests/test_all_engines.py` — **PASS** (unified loader verifying all 19/19 Python engine classes import, declare valid `EngineCapabilities`, and match exact registry IDs)
- `tests/test_server.py` — **PASS** (localhost HTTP smoke test on `server/unified_server.py`: `/health` 200, `/engines` 200, unauthorized `POST /run/api-sdk` 401, authorized `POST /run/api-sdk` 200, GPU-only `POST /run/ai-generation` 503, unknown engine 404)
- `bash -n server/install.sh` — **PASS** (shell syntax check only; package installation was not run in this container)

### TypeScript & Web/PWA Build
- `npm test` — **11/11 PASS**
- `npm run lint` (`tsc --noEmit`) — **PASS (0 errors)**
- `npm run build` (`vite build` + PWA) — **PASS**

## Honest Limitations
- `Pillow` and `MediaPipe` are not installed in this container, so pixel-level image tests honestly report `SKIP` instead of fake `PASS`.
- No engine has been benchmarked on a physical Android phone (e.g., Redmi Note 8) yet.
- GPU-only remote execution paths have not been integration-tested against a live GPU server.
- `server/install.sh` has only been syntax-checked (`bash -n`); full installation against Termux/Debian + `pip` has not been executed in this container.

## Recommended Next Steps
1. Install `Pillow` and `MediaPipe` in the target runtime (`bash server/install.sh`) and re-run `npm run test:py` with real test images.
2. Benchmark on real Android/mobile hardware (Redmi Note 8 / Termux or Capacitor build).
3. Integration-test GPU-only engines against a live self-hosted GPU server (`TAVANA_GPU_URL`).
