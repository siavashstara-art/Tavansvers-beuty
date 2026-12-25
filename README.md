# TAVANAverse Beauty

Independent, modular AI-powered beauty, avatar, fashion, photo and video transformation platform designed for **Android**, **Progressive Web App (PWA)**, future **iOS**, and **API/SDK** platform delivery.

Repository: `TAVANAverse-Beauty`
Current Phase: **Phase 1 — Foundation, Architecture, Registries & Testing**

## Product Dual Purpose

1. **Standalone application** for ordinary users and beauty/fashion/clinical professionals.
2. **Modular transformation platform** whose 19 independent engines can later be exposed through authorized APIs and SDKs.

## Initial Languages

- Persian (`fa`, RTL)
- English (`en`, LTR)
- Extensible locale registry architecture for additional languages.

## Phase 1 Quick Commands

```bash
npm install        # Install dependencies
npm run dev        # Start local Vite dev server on port 3000
npm run lint       # TypeScript strict check (tsc --noEmit)
npm test           # Run automated Node test suite
npm run build      # Build production PWA bundle to dist/
```

## Android / PWA Packaging Readiness

- Web App Manifest and Workbox service worker configured via `vite-plugin-pwa`.
- Compliant PNG icons generated via `scripts/generate-pwa-icons.mjs` (192x192, 512x512, 512x512 maskable with safe-zone margin, 180x180 Apple touch icon).
- `capacitor.config.ts` defines the future Android wrapper (`com.tavanaverse.beauty`). Native Capacitor packages (`@capacitor/core`, `@capacitor/cli`, `@capacitor/android`) are **not yet installed** and are scheduled for Phase 7 release preparation.

## Honesty & Status Discipline

No AI transformation engines, authentication backends, cloud storage buckets, or video pipelines are connected in Phase 1. Every engine manifest explicitly returns an unconnected status (`NOT_IMPLEMENTED` / `PROVIDER_NOT_CONNECTED`) rather than mock outputs.

## Permanent Documentation Index

- [PROJECT_MASTER_SPEC.md](./PROJECT_MASTER_SPEC.md)
- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [ENGINE_REGISTRY.md](./ENGINE_REGISTRY.md)
- [FEATURE_REGISTRY.md](./FEATURE_REGISTRY.md)
- [API_DESIGN.md](./API_DESIGN.md)
- [DATABASE_DESIGN.md](./DATABASE_DESIGN.md)
- [SECURITY_AND_PRIVACY.md](./SECURITY_AND_PRIVACY.md)
- [VIDEO_PROCESSING_DESIGN.md](./VIDEO_PROCESSING_DESIGN.md)
- [AVATAR_SYSTEM_DESIGN.md](./AVATAR_SYSTEM_DESIGN.md)
- [IMPLEMENTATION_ROADMAP.md](./IMPLEMENTATION_ROADMAP.md)
- [TESTING_STRATEGY.md](./TESTING_STRATEGY.md)
- [CHANGELOG.md](./CHANGELOG.md)
- [CONTRIBUTING.md](./CONTRIBUTING.md)
