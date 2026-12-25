# System Architecture

## 1. Architectural Strategy

TAVANAverse Beauty is built as a **sovereign, modular, cross-platform TypeScript architecture** owned end-to-end by TAVANAverse Beauty — engineered so others rely on our engines, code, and infrastructure rather than tying our core product to external third-party APIs. Designed from day one for:
- **Progressive Web App (PWA)** (active Phase 1 foundation via `vite-plugin-pwa` + Workbox)
- **Android application** (Capacitor wrapper readiness via `capacitor.config.ts`, safe-area CSS insets, mobile-first touch targets ≥44px, bottom navigation shell)
- **Future iOS application** (same Capacitor codebase + Apple touch icon + safe-area compliance)
- **Backend API & SDK platform** (clean `src/core/` domain contracts independent of React DOM, exposing first-party engines to external partners)

**Sovereignty Priority Order (Every Engine):**
1. `sovereign-native` — First-party geometry, image processing, privacy, avatar DNA, tracking, and media pipelines implemented in our own codebase.
2. `self-hosted-model` — Open-weights or proprietary models hosted on our own controlled infrastructure.
3. `optional-external-adapter` — Optional swappable vendor adapter only when explicitly authorized; never a hard core dependency.

## 2. Layer Separation

```text
+-------------------------------------------------------------------+
|  Presentation Layer (React 19 + Tailwind CSS v4 + RTL/LTR i18n)   |
|  src/components/  ·  src/hooks/  ·  src/App.tsx                   |
+-------------------------------------------------------------------+
                                 |
                                 v
+-------------------------------------------------------------------+
|  Core Domain & Registry Layer (Framework-Agnostic TypeScript)     |
|  src/core/types/      (Avatar DNA, Morph, Privacy, Engine types)  |
|  src/core/registry/   (19 Engines, Features, Roadmap, Workspaces) |
|  src/core/i18n/       (Extensible locale registry: fa, en, +...)  |
|  src/core/modules/    (19 independent engine module contracts)    |
+-------------------------------------------------------------------+
                                 |
                                 v
+-------------------------------------------------------------------+
|  Adapter Boundary (Swappable Providers — No Hard-Coded Vendors)   |
|  src/core/adapters/ai-provider.ts      (AI model provider pool)   |
|  src/core/adapters/storage-adapter.ts  (Private vs Export buckets)|
|  src/core/adapters/platform-adapter.ts (Web / PWA / Android/iOS)  |
+-------------------------------------------------------------------+
                                 |
                    (Deferred to Phases 2–7)
                                 v
+-------------------------------------------------------------------+
|  Backend Services / API / Workers / DB / Auth / Storage           |
|  Not yet connected in Phase 1. No mock backend responses.         |
+-------------------------------------------------------------------+
```

## 3. Why This Stack Was Selected

- **TypeScript (strict mode):** Shared contracts across frontend, future Express/Node API, SDK clients, and engine workers.
- **React 19 + Vite 8:** Fast modular SPA compilation, smooth touch UI, and straightforward packaging inside Capacitor WebView for Android/iOS without rewriting UI.
- **Tailwind CSS v4:** Logical RTL/LTR utilities (`ps-`, `pe-`, `ms-`, `me-`, `border-e`) so Persian and English mirror seamlessly from a single layout tree.
- **`vite-plugin-pwa`:** Installable standalone PWA shell with offline static caching.
- **Node built-in test runner (`node --import tsx --test`):** Real automated tests with authentic exit codes and zero heavyweight test-runner bloat.
- **Capacitor config (`capacitor.config.ts`):** Cleanest path to ship a native Android APK/AAB (camera, file system, biometric lock, share sheet) while keeping one codebase.

## 4. Separation of Internal Admin vs. User Entertainment

- `avatar-production` (Internal Admin) and `user-avatar-customization` ("My Dream Avatar") are **separate engines** with separate RBAC permissions, asset scopes, and publishing boundaries.
- Only assets explicitly marked `publishedToUsers: true` in the internal catalog may appear in My Dream Avatar.

## 5. Private Original vs. Anonymized Export Storage Isolation

`src/core/adapters/storage-adapter.ts` enforces path-level separation between:
- `private-originals/` — Encrypted/private raw media requiring explicit processing consent.
- `working-projects/` — Intermediate versions, undo stacks, morph DNA drafts.
- `anonymized-exports/` — Metadata-stripped, privacy-checked exports cleared for publishing/sharing.

Mixing these zones throws a deterministic storage isolation error.

## 6. Current Folder Structure (Phase 1)

```text
/
├── capacitor.config.ts         # Android/iOS Capacitor readiness config
├── index.html                  # PWA meta, iOS touch icon, RTL-ready fonts
├── package.json                # Scripts: dev, build, lint, test
├── public/                     # SVG + generated PNG PWA/Android/iOS icons
├── scripts/                    # Utility scripts (generate-pwa-icons.mjs)
├── src/
│   ├── core/
│   │   ├── adapters/           # AI, Storage, Platform adapters
│   │   ├── i18n/               # Extensible locale system (en, fa)
│   │   ├── modules/            # 19 independent engine module contracts
│   │   ├── registry/           # Engines, Features, Roadmap, Workspaces
│   │   └── types/              # Canonical TypeScript domain contracts
│   ├── components/             # Shell & Phase 1 explorer views
│   ├── hooks/                  # PWA install, online state, locale hooks
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
└── tests/                      # Automated unit & integrity tests
```
