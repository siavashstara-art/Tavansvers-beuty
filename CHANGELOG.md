# Changelog

All notable changes to `TAVANAverse-Beauty` are recorded here.

## [0.1.0] — Phase 1 Foundation (2026-12-25)

### Added
- Initialized modular TypeScript + React 19 + Vite 8 + Tailwind CSS v4 architecture.
- Configured installable PWA foundation (`vite-plugin-pwa`, Workbox static caching, compliant PNG icon generator script, `public/icon.svg`, `public/pwa-192x192.png`, `public/pwa-512x512.png`, `public/pwa-maskable-512x512.png`, `public/apple-touch-icon.png`).
- Added Capacitor Android/iOS wrapper readiness config (`capacitor.config.ts`).
- Created all 14 permanent project specification and engineering documentation files.
- Created core domain type contracts (`src/core/types/`).
- Registered all 19 independent engine modules (`src/core/modules/` + `src/core/registry/engines.ts`) with honest `SCAFFOLDED` status and explicit `ENGINE_NOT_IMPLEMENTED` runtime guards.
- Recorded full SCRIPT 01 capability set in machine-readable `src/core/registry/features.ts`.
- Created extensible bilingual localization system (`fa` RTL & `en` LTR) in `src/core/i18n/`.
- Created swappable adapter interfaces (`ai-provider`, `storage-adapter`, `platform-adapter`).
- Built responsive mobile-first & desktop workspace shell with interactive views for Overview, Engine Registry, Feature Registry, Roadmap, Domain Specs (Avatars, Morph Rules A–J, Fashion/Accessories, Privacy, Workspaces), and Architecture/Docs.
- Recorded Owner Strategic Mandate for full engineering and infrastructure sovereignty (first-party sovereign engines first; external APIs strictly optional adapters).
- Added **Dual-Mode Core v0.1 & Model Registry v0.2** (`core/__init__.py`, `core/config.py`, `core/hardware.py`, `core/contracts.py`, `core/resource_manager.py`, `core/executor.py`, `core/model_registry.py`, `core/gpu_client.py`).
- Added **Local / Dual-Mode Python Engine Modules (15)**: `photo_transformation.py`, `privacy_protection.py`, `media_library.py`, `beauty_makeup.py`, `skin_transformation.py`, `face_transformation.py`, `hair_hairstyle.py`, `video_transformation.py` (dual-mode ffmpeg/remote GPU), `api_sdk.py`, `clinic_simulation.py`, `body_transformation.py`, `avatar_production.py`, `accessories_styling.py`, `user_avatar_customization.py`, `motion_tracking.py`.
- Added **GPU-Only Remote Engine Adapters (4)**: `fashion_virtual_tryon.py`, `continuous_morph.py`, `ai_generation.py`, `voice_character.py` (honestly raise `NotImplementedError` on `run_local()` and dispatch via `core/gpu_client.py` with URL scheme validation).
- Added Python test suites (all **19/19 engines** covered): `tests/test_core.py`, `tests/test_photo.py`, `tests/test_registry.py`, `tests/test_privacy_media.py`, `tests/test_group2.py`, `tests/test_group3.py`, `tests/test_group4.py`, `tests/test_group5.py`, `tests/test_gpu_engines.py`, `tests/test_all_engines.py`, `tests/test_server.py`.
- Added self-hosted unified Python server package (`server/unified_server.py`, `server/requirements.txt`, `server/install.sh`) and operational docs (`docs/ENGINE_REGISTRY.md`, `docs/HARDWARE_COMPATIBILITY.md`, `docs/TEST_REPORT.md`, `docs/DEPLOYMENT.md`, `docs/V2_ROADMAP.md`, `docs/ANDROID_CICD_AND_SECRETS.md`).
- Hardened unified API server (`server/unified_server.py` v0.4) with `/api/v1/*` routes, live `/api/v1/openapi.json`, Bearer + `X-Tavana-Token` auth, strict CORS allowlist (no wildcard on authenticated POST routes), and `X-Content-Type-Options: nosniff`.
- Added automated Android APK/AAB & Web/PWA artifact CI/CD (`.github/workflows/ci-and-android-release.yml`, `.github/dependabot.yml`, `scripts/prepare-android-ci.sh`, `android-overlay/*` Gradle/ProGuard/HTTPS network security config) and hardened `.gitignore` and `.env.example`.
- Added local IndexedDB beauty profile storage adapter (`src/core/adapters/beauty-profile.ts`), AES-GCM archive (`src/core/adapters/encrypted-archive.ts`), Client Studio (`src/components/ClientStudioView.tsx`), and mounted `EncryptedArchiveView.tsx` in `App.tsx`.
- Resolved dual Service Worker overlap (removed manual `/sw.js` in favor of `vite-plugin-pwa` Workbox SW), extracted shared `src/core/runtime/before-after.ts` with Clinic/Salon 1-tap presets, connected Studio → `BeautyProfile` / `EncryptedArchive`, added `ClientRouter.pickEffective`, URL-validated `ApiSdk.checkHealth`, real `web/extras.test.mjs` tests, and mobile-friendly GitHub Actions Job Summary.
- Added TypeScript Dual-Mode Core mirror (`src/core/runtime/dual-mode.ts`) and surfaced it inside `ArchitectureView.tsx`.
- Added automated test suite executed via `node --import tsx --test tests/*.test.ts`.

### Not Yet Implemented (Deferred per Roadmap)
- Authentication, database, cloud storage, media upload (Phase 2).
- Photo editing, region morphing UI/engine, before/after compare (Phase 3).
- Avatar asset pipelines and My Dream Avatar interactive editor (Phase 4).
- Video tracking, temporal consistency, occlusion handling (Phase 5).
- Professional workspaces runtime, virtual try-on, clinic simulation, live API/SDK (Phase 6).
- Live AI provider integrations, voice styling, native Capacitor Android build (Phase 7).
