# Contributing to TAVANAverse Beauty

## Engineering Rules

1. **Preserve the Master Spec:** Never delete, simplify, or silently omit any requirement documented in `PROJECT_MASTER_SPEC.md`.
2. **Maintain Honesty in Status:** Only upgrade a feature's status in `src/core/registry/features.ts` after writing real code and verifying with real automated tests. Never use `|| true` or fabricated mock results.
3. **Keep Engines Modular:** Add engine changes inside `src/core/modules/<engine-id>/` and avoid coupling React UI components directly to vendor SDKs.
4. **Use Provider Adapters:** Never hard-code a single AI provider or storage vendor outside `src/core/adapters/`.
5. **Respect Privacy Boundaries:** Never merge `private-originals/` with `anonymized-exports/` or bypass processing/publishing consent separation.
6. **Keep Localization Complete:** When adding UI strings, add keys to both `src/core/i18n/locales/en.ts` and `src/core/i18n/locales/fa.ts` and use CSS logical properties (`ps-`, `pe-`, `ms-`, `me-`, `text-start`, `border-e`) for clean RTL/LTR rendering.
7. **Keep Android/PWA Ready:** Maintain `>= 44px` mobile touch targets, safe-area inset spacing, and avoid browser-only APIs without guarding behind `src/core/adapters/platform-adapter.ts`.
8. **No Secrets in Source:** Store all credentials in environment variables managed outside git.

## Verification Checklist Before Submitting Changes

```bash
npm run lint
npm test
npm run build
```

Update `CHANGELOG.md` and relevant specification docs whenever architecture or registry status changes.
