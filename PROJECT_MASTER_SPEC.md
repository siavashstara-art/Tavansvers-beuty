# TAVANAverse Beauty — Master Project Specification

This document is the permanent source of truth preserving every requirement from **SCRIPT 01 — MASTER PROJECT INITIALIZATION & ARCHITECTURE**. Future engineering agents must preserve every capability recorded here and never silently omit, simplify, or replace requirements.

## 1. Execution Governance Rules

1. Inspect the repository before making changes.
2. Preserve useful existing work.
3. Work in small, verifiable implementation stages.
4. Never report a feature as implemented unless its code exists and relevant tests pass.
5. Never fabricate successful builds, integrations, API responses, or test results.
6. Never use `|| true`, ignored exit codes, fake PASS results, or placeholder implementations presented as production-ready.
7. Never expose secrets, API keys, or credentials in source code.
8. Never purchase services, activate paid APIs, or create paid subscriptions without explicit owner authorization.
9. Maintain clear distinction between `PLANNED`, `SCAFFOLDED`, `IMPLEMENTED`, `TESTED`, `CONNECTED`, `PRODUCTION_READY`, and `BLOCKED`.
10. Do not delete existing capabilities when adding new ones.
11. Maintain permanent specification docs so future agents continue without losing decisions.

## 2. Product Identity & Target Users

**Product Name:** TAVANAverse Beauty
**Repository:** `TAVANAverse-Beauty`

Dual purpose:
- **A.** Independent application for ordinary users and professionals.
- **B.** Modular visual transformation platform whose engines can later be exposed via authorized APIs and SDKs.

**Owner Strategic Mandate — Engineering & Infrastructure Sovereignty:**
- Build **independent, first-party, self-hosted transformation engines** owned entirely by TAVANAverse Beauty.
- Architectural priority: **sovereign native algorithms and self-hosted compute first**; external third-party APIs or cloud providers are strictly **optional pluggable adapters** and never a mandatory dependency for core capabilities.
- Long-term platform direction: external developers, salons, boutiques, studios, and clinics rely on **our engines, our SDK, and our infrastructure** — not the reverse.

Target users:
- Ordinary users
- Beauty salons and hairdressers
- Fashion boutiques
- Bridal studios and clothing designers
- Photographers and content creators
- Beauty clinics and licensed professionals
- External developers and businesses

Initial languages: Persian (`fa`, RTL), English (`en`, LTR), with extensible locale registration for future languages.

## 3. Core Engine Architecture (19 Independent Modules)

1. Face Transformation Engine (`face-transformation`)
2. Body Transformation Engine (`body-transformation`)
3. Beauty & Makeup Engine (`beauty-makeup`)
4. Hair & Hairstyle Engine (`hair-hairstyle`)
5. Skin Transformation Engine (`skin-transformation`)
6. Fashion & Virtual Try-On Engine (`fashion-virtual-tryon`)
7. Accessories & Styling Engine (`accessories-styling`)
8. Avatar Production Engine (`avatar-production`) — Internal Admin
9. User Avatar Customization Engine (`user-avatar-customization`) — My Dream Avatar
10. Photo Transformation Engine (`photo-transformation`)
11. Video Transformation Engine (`video-transformation`)
12. Motion Tracking Engine (`motion-tracking`)
13. Continuous Morph & Proportion Engine (`continuous-morph`)
14. Privacy & Identity Protection Engine (`privacy-protection`)
15. Clinic Simulation Engine (`clinic-simulation`)
16. AI Image and Video Generation Integration (`ai-generation`)
17. Voice & Character Styling Integration (`voice-character`)
18. API & SDK Platform (`api-sdk`)
19. Media Library and Project Management (`media-library`)

## 4. Internal Avatar Production (Admin / Team Only)

Completely separated from user-facing entertainment features:
- Define female and male base avatars (starting with ~5–6 base models per category).
- Manage face, body, skin, hair, and styling variants.
- Combine compatible components.
- Generate and manage many avatar configurations.
- Save reusable avatar profiles.
- Manage private internal model libraries.
- Control which models and components are released to users.

## 5. User Entertainment Avatar Builder — "My Dream Avatar"

Separate user-facing feature:
- Choose from available published base avatars.
- Customize hair, skin tone, and hairstyle.
- Customize eyes, eyebrows, nose, lips, and facial appearance.
- Customize body appearance and proportions.
- Select outfits and accessories.
- Create themed styles: gaming, fashion, fantasy, everyday, formal.
- Save and revisit avatar configurations via persistent **Avatar Profile / Avatar DNA**.
- Generate multiple looks from the same avatar identity.
- Never require access to internal production tools.
- Distinguish fictional adult characters from real identifiable people.

## 6. Continuous Morph & Proportion Engine

Central product requirement supporting independent **enlargement and reduction** of selected regions:
Examples: Buttock region, Chest region, Waist, Abdomen, Thighs, Arms, Nose, Lips, Eyes, Chin and jaw.

Non-negotiable rules (A–J):
- **A.** Preserve selected region's original shape during proportional scaling.
- **B.** Allow enlargement and reduction without automatically changing unrelated body regions.
- **C.** Keep overall image framing and scale stable.
- **D.** Provide independent controls for multiple selected regions.
- **E.** Allow simultaneous changes with separate values.
- **F.** Provide undo, redo, reset, before/after comparison, and version saving.
- **G.** Separate proportional scaling from shape modification.
- **H.** Do not treat simple image zoom or crop as a body transformation.
- **I.** Use geometric reconstruction and image inpainting for natural transitions.
- **J.** Do not claim accurate physical measurements from ordinary uncalibrated photographs.

UI will provide continuous sliders and clear numerical controls (implemented in Phase 3).

## 7. Photo & Video Support

All relevant transformation engines must be designed for both photo and video:
- Frame-by-frame transformation.
- Motion tracking.
- Temporal consistency.
- Stable identity preservation.
- Stable region transformation during movement.
- Occlusion handling.
- Manual correction tools.
- Video preview and export.
- Detection of failed or inconsistent frames.
- Never implement video editing as unrelated still-image filters.

## 8. Fashion & Accessories Libraries

### Clothing
- Casual
- Formal
- Sportswear
- Bridal and groom clothing
- Traditional and cultural clothing
- Modest and Islamic clothing
- Swimwear
- Underwear and fashion styling
- Boutique and designer collections

### Accessories
- Crowns and tiaras
- Veils and headbands
- Jewelry
- Shoes and heels
- Bags
- Piercings
- Tattoos and temporary body designs
- Masks and face coverings
- Other fashion accessories

Supports virtual try-on, styling, outfit replacement, and advertising content production.

## 9. Privacy & Identity Protection (Mandatory Shared Capability)

Capabilities:
- Face blur, face pixelation, face masking
- Selective region concealment
- Video face tracking and persistent blurring
- Detection of newly appearing faces
- Manual correction
- Anonymous export & metadata removal
- Privacy checks before publishing
- Consideration of identifying marks, backgrounds, and contextual details

Mandatory checkpoints: **Before editing**, **During editing**, **In preview**, **Before export**.
Original private media must remain strictly separate from anonymized export files.
Image-processing permission and publishing permission must be tracked separately.

## 10. Professional Workspaces

Distinct workflows for:
- Beauty salons
- Hair salons
- Fashion boutiques
- Bridal studios
- Photographers
- Content creators
- Beauty clinics (simulations MUST be labeled as visual simulations, not guaranteed medical/surgical outcomes)

Supporting projects, client permissions, before/after comparison, reusable styles, exports, and media organization.

## 11. Technical Foundation & Multi-Platform Readiness

- Stack: TypeScript, React 19, Vite, Tailwind CSS v4, `vite-plugin-pwa`, Capacitor-ready config (`capacitor.config.ts`) for Android & future iOS.
- Clean separation: Frontend, Backend, Database, AI provider adapters, Image processing, Video processing, Storage, Authentication, Permissions, Admin tools.
- Provider-agnostic AI adapter interface; zero hard-coded single AI provider dependency.
- No mock AI output presented as real AI processing. Demo mode, if ever added, must be explicitly labeled.

## 12. Security, Safety & User Control

- Authentication, role-based access control (RBAC), media ownership, explicit user consent, private galleries, export and deletion controls, audit logs, secure file handling, API authentication, usage/resource limits.
- Process images and voices only with appropriate rights and permissions.
- Distinguish fictional adult characters from real identifiable people.
- Strictly disallow non-consensual intimate imagery and deceptive identity misuse.
