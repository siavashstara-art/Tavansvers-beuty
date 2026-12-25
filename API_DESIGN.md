# API & SDK Design (Planned — Phase 6)

> Status: `PLANNED`. No live backend API endpoints are exposed in Phase 1.

## 1. Design Principles

- Versioned REST API under `/api/v1/` (plus WebSocket/SSE progress stream for long-running video jobs).
- Strict tenant isolation, per-API-key scopes, usage quotas, and rate limits.
- Explicit consent token validation (`processingConsentId`) before media endpoints accept input.
- Separate `publishConsentId` gate before export endpoints permit publishing flags.
- Provider-agnostic backend dispatch via `AIProviderAdapter`.

## 2. Planned Resource Groups

### Auth & Consent
- `POST /api/v1/auth/session` — Authenticate user / workspace member.
- `POST /api/v1/consents` — Record image-processing or publishing consent.
- `DELETE /api/v1/consents/:id` — Revoke consent and trigger downstream purge policy.

### Media & Projects
- `POST /api/v1/projects` — Create workspace project.
- `POST /api/v1/media/private` — Upload original media to isolated private bucket.
- `GET /api/v1/media/:id/export` — Export anonymized, metadata-stripped artifact.
- `DELETE /api/v1/media/:id` — Hard-delete media and audit deletion.

### Transformation Jobs (Async)
- `POST /api/v1/jobs/photo` — Submit photo transformation graph (face, body, morph, hair, makeup, try-on).
- `POST /api/v1/jobs/video` — Submit tracked video transformation job with temporal settings.
- `GET /api/v1/jobs/:jobId` — Poll status, failed frames, and preview URLs.
- `POST /api/v1/jobs/:jobId/corrections` — Submit manual frame/mask corrections.

### Avatars
- `GET /api/v1/avatars/catalog` — Public published base avatars (only `publishedToUsers = true`).
- `POST /api/v1/avatars/dna` — Save/update user `AvatarDNA` profile.
- `POST /api/v1/admin/avatars/models` — Internal admin only (RBAC restricted).

### Privacy Engine
- `POST /api/v1/privacy/scan` — Detect faces, newly appearing faces, and identifying regions.
- `POST /api/v1/privacy/anonymize` — Apply blur/pixelate/mask and strip EXIF/metadata.

### Clinic Simulation
- `POST /api/v1/clinic/simulations` — Creates visual simulation job; response always includes mandatory `disclaimerType: "VISUAL_SIMULATION_NOT_MEDICAL_OUTCOME"`.

### Developer SDKs
- `@tavanaverse/sdk` (TypeScript/JavaScript) — Planned wrapper exposing typed engine calls for authorized partners.
