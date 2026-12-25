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
- Added automated test suite executed via `node --import tsx --test tests/*.test.ts`.

### Not Yet Implemented (Deferred per Roadmap)
- Authentication, database, cloud storage, media upload (Phase 2).
- Photo editing, region morphing UI/engine, before/after compare (Phase 3).
- Avatar asset pipelines and My Dream Avatar interactive editor (Phase 4).
- Video tracking, temporal consistency, occlusion handling (Phase 5).
- Professional workspaces runtime, virtual try-on, clinic simulation, live API/SDK (Phase 6).
- Live AI provider integrations, voice styling, native Capacitor Android build (Phase 7).
