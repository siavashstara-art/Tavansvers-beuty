# Testing Strategy

## 1. Honesty & Verification Rules

- Every test must execute real code and fail with a non-zero exit code when assertions break.
- Never use `|| true`, swallowed exceptions, or fake PASS outputs.
- Distinguish clearly between unit/contract tests (active in Phase 1) and integration/visual/device tests (scheduled for Phases 2–7).

## 2. Phase 1 Test Suite (`tests/*.test.ts`)

Executed via Node's native test runner:

```bash
npm test
# Runs: node --import tsx --test tests/*.test.ts
```

Coverage:
1. **Engine Registry Integrity** — Verifies all 19 required engine IDs exist, are unique, carry valid statuses, declare module paths, and map to real modules that throw `ENGINE_NOT_IMPLEMENTED` when called (no fake AI outputs).
2. **Feature Registry Integrity** — Verifies coverage of all SCRIPT 01 domains (Internal Avatar, My Dream Avatar, Continuous Morph A–J, Photo/Video, 9+9 Fashion/Accessories, Privacy Checkpoints, 7 Professional Workspaces, Security/Safety, Docs), enforces zero `CONNECTED`/`PRODUCTION_READY` claims in Phase 1, and requires evidence notes on `IMPLEMENTED`/`TESTED` items.
3. **Localization Parity & Extensibility** — Confirms identical key trees between `en` (`ltr`) and `fa` (`rtl`), and verifies registering a third locale at runtime works cleanly.
4. **Adapter Contracts** — Confirms `AIProviderRegistry` supports multiple swappable providers and throws `PROVIDER_NOT_CONNECTED` without fabricating responses; confirms `StoragePathGuard` strictly isolates `private-originals/` from `anonymized-exports/`.
5. **Continuous Morph DNA Contract** — Validates independent region updates, proportional scaling vs shape modification separation, and mandatory uncalibrated measurement flag.
6. **Documentation & Android/PWA Asset Integrity** — Confirms all 14 required markdown docs exist and are non-empty, `capacitor.config.ts` exists, and all 4 PNG icons have valid PNG signatures.

## 3. Planned Testing Layers (Phases 2–7)

- **Phase 2:** Auth, RBAC, consent gating, and isolated storage integration tests.
- **Phase 3:** Geometric morph invariants, undo/redo/version snapshot tests, framing stability assertions.
- **Phase 4:** Avatar compatibility matrix validation and admin/user publication boundary tests.
- **Phase 5:** Multi-frame temporal consistency, occlusion mask continuity, and privacy mask persistence tests.
- **Phase 6:** API contract tests, rate limit tests, and clinic disclaimer enforcement tests.
- **Phase 7:** Security penetration checks, performance benchmarks, and Android WebView/device E2E verification.
