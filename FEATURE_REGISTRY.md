# Feature Registry

The live machine-readable source of truth lives in `src/core/registry/features.ts` and is validated by `tests/registry.test.ts`.

## Allowed Status Values

- `PLANNED` — Recorded in master spec, not yet scaffolded in code.
- `SCAFFOLDED` — TypeScript contract, module manifest, or structural shell exists; runtime behavior not built.
- `IMPLEMENTED` — Real functional code exists (not yet covered by automated tests).
- `TESTED` — Real functional code exists and passes automated verification.
- `CONNECTED` — Wired to real backend, database, storage, or external AI provider.
- `PRODUCTION_READY` — Hardened, audited, benchmarked, and approved for public release.
- `BLOCKED` — Cannot proceed due to missing dependency, secret, authorization, or upstream task.

## Status Integrity Policy

- No feature may be upgraded without verifiable evidence.
- In Phase 1, **0 features** are marked `CONNECTED` or `PRODUCTION_READY`.
- Every `IMPLEMENTED` / `TESTED` item corresponds strictly to Phase 1 foundation deliverables verified by `npm test`, `npm run lint`, and `npm run build`.

## Coverage Groups Recorded in `src/core/registry/features.ts`

1. Platform Shell, Localization (`fa`, `en`, extensible) & Android/PWA Foundation
2. All 19 Core Engines
3. Internal Avatar Production (Admin/Team Library, 5–6 base avatars per gender, release gating)
4. My Dream Avatar (User Entertainment Builder, Avatar DNA, style presets, identity separation)
5. Continuous Morph & Proportion Engine (Independent region scaling, Rules A–J)
6. Photo & Video Transformation Pipeline (Frame-by-frame, motion tracking, temporal consistency, occlusion, manual correction, failed frame detection)
7. Fashion Clothing Library (9 categories) & Accessories Library (9 categories)
8. Privacy & Identity Protection (Blur/pixelate/mask, selective concealment, persistent video blur, new-face detection, metadata removal, 4-stage checkpoints, separate consents)
9. Professional Workspaces (7 workspace types + visual-only clinic disclaimer)
10. Security, RBAC, Safety Guardrails & Governance
11. Documentation & Automated Testing Foundation
