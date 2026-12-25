# Implementation Roadmap

All **7 phases** with dependencies and measurable acceptance criteria.
Machine-readable copy lives in `src/core/registry/roadmap.ts`.

## Phase 1 — Foundation & Architecture *(Current)*
- **Dependencies:** None
- **Deliverables:** Repository structure, 14 permanent docs, typed engine registry (19 engines), feature registry, extensible `fa`/`en` i18n, Android/PWA shell, AI/storage/platform adapters, automated tests.
- **Acceptance Criteria:**
  - All 19 engines registered with honest statuses.
  - All SCRIPT 01 requirements captured in `FEATURE_REGISTRY`.
  - All 14 docs exist and are non-empty.
  - `npm test`, `npm run lint`, and `npm run build` exit with code `0`.

## Phase 2 — Auth, Profiles, Media & Privacy Foundations
- **Dependencies:** Phase 1 complete + owner decision on database/storage provider
- **Deliverables:** Authentication, RBAC (`user`, `pro`, `admin`), media upload to isolated `private-originals/`, project management, separate processing/publishing consents, privacy checkpoint gates.
- **Acceptance Criteria:** Authenticated upload/delete flows pass integration tests; private vs export paths enforced end-to-end.

## Phase 3 — Photo Transformation & Continuous Morph Foundation
- **Dependencies:** Phase 2
- **Deliverables:** Region selection, independent region scaling (enlargement & reduction), proportional vs shape-modification split, framing stability, undo/redo/reset, before/after comparison, version saving.
- **Acceptance Criteria:** All Continuous Morph rules A–J validated against real test fixtures; zero simple-zoom fallbacks.

## Phase 4 — Avatar Production & My Dream Avatar
- **Dependencies:** Phase 2 & 3
- **Deliverables:** Internal admin production studio (5–6 female & 5–6 male starter base models), compatibility matrix, release gating, user-facing My Dream Avatar, persistent Avatar DNA, outfit & accessory libraries.
- **Acceptance Criteria:** Admin cannot leak unpublished models to user catalog; user DNA round-trips cleanly across reloads.

## Phase 5 — Video Processing Foundation
- **Dependencies:** Phase 2 & 3
- **Deliverables:** Video ingest, frame-by-frame pipeline, motion tracking, temporal consistency, occlusion handling, persistent face blur, new-face detection, failed-frame detector, manual correction UI.
- **Acceptance Criteria:** Temporal consistency checks pass on multi-frame test clips without flickering or dropped privacy masks.

## Phase 6 — Professional Workspaces, Try-On, Clinic & API/SDK
- **Dependencies:** Phase 3, 4 & 5
- **Deliverables:** 7 professional workspaces, fashion virtual try-on, visual-only clinic simulation disclaimer enforcement, versioned `/api/v1` endpoints, TypeScript SDK package.
- **Acceptance Criteria:** Workspace RBAC isolation tested; clinic responses strictly include non-medical disclaimer.

## Phase 7 — AI Integrations, Audits & Android/PWA Release
- **Dependencies:** Phases 2–6 + owner authorization for any paid AI/infra providers
- **Deliverables:** Real AI provider integrations via adapter layer, voice & character integration, performance & security audits, Capacitor Android APK/AAB build, PWA store polish.
- **Acceptance Criteria:** Security audit clean, real provider adapters tested, reproducible Android release build succeeds.
