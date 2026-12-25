# Engine Registry

All **19 core engines** required by SCRIPT 01 are registered as independent modules inside `src/core/modules/` and indexed in `src/core/registry/engines.ts`.

| # | Engine ID | Module Path | Domain | Photo | Video | Target Phase | Phase 1 Status |
|---|---|---|---|---|---|---|---|
| 1 | `face-transformation` | `src/core/modules/face-transformation` | Face & Features | Yes | Yes | Phase 3 | `SCAFFOLDED` |
| 2 | `body-transformation` | `src/core/modules/body-transformation` | Body & Silhouette | Yes | Yes | Phase 3 | `SCAFFOLDED` |
| 3 | `beauty-makeup` | `src/core/modules/beauty-makeup` | Beauty & Cosmetics | Yes | Yes | Phase 3 | `SCAFFOLDED` |
| 4 | `hair-hairstyle` | `src/core/modules/hair-hairstyle` | Hair & Color | Yes | Yes | Phase 3 | `SCAFFOLDED` |
| 5 | `skin-transformation` | `src/core/modules/skin-transformation` | Skin Tone & Texture | Yes | Yes | Phase 3 | `SCAFFOLDED` |
| 6 | `fashion-virtual-tryon` | `src/core/modules/fashion-virtual-tryon` | Fashion & Apparel | Yes | Yes | Phase 6 | `SCAFFOLDED` |
| 7 | `accessories-styling` | `src/core/modules/accessories-styling` | Accessories & Styling | Yes | Yes | Phase 4 | `SCAFFOLDED` |
| 8 | `avatar-production` | `src/core/modules/avatar-production` | Internal Admin Studio | Yes | Yes | Phase 4 | `SCAFFOLDED` |
| 9 | `user-avatar-customization` | `src/core/modules/user-avatar-customization` | My Dream Avatar | Yes | Yes | Phase 4 | `SCAFFOLDED` |
| 10 | `photo-transformation` | `src/core/modules/photo-transformation` | Media Pipeline (Still) | Yes | No | Phase 3 | `SCAFFOLDED` |
| 11 | `video-transformation` | `src/core/modules/video-transformation` | Media Pipeline (Video) | No | Yes | Phase 5 | `SCAFFOLDED` |
| 12 | `motion-tracking` | `src/core/modules/motion-tracking` | Tracking & Consistency | No | Yes | Phase 5 | `SCAFFOLDED` |
| 13 | `continuous-morph` | `src/core/modules/continuous-morph` | Morph & Proportions | Yes | Yes | Phase 3 | `SCAFFOLDED` |
| 14 | `privacy-protection` | `src/core/modules/privacy-protection` | Privacy & Anonymization | Yes | Yes | Phase 2 | `SCAFFOLDED` |
| 15 | `clinic-simulation` | `src/core/modules/clinic-simulation` | Professional Clinical | Yes | Yes | Phase 6 | `SCAFFOLDED` |
| 16 | `ai-generation` | `src/core/modules/ai-generation` | AI Adapter Layer | Yes | Yes | Phase 7 | `SCAFFOLDED` |
| 17 | `voice-character` | `src/core/modules/voice-character` | Audio & Character | No | Yes | Phase 7 | `SCAFFOLDED` |
| 18 | `api-sdk` | `src/core/modules/api-sdk` | Platform Integration | Yes | Yes | Phase 6 | `SCAFFOLDED` |
| 19 | `media-library` | `src/core/modules/media-library` | Storage & Projects | Yes | Yes | Phase 2 | `SCAFFOLDED` |

> **Honesty Rule:** `SCAFFOLDED` means the typed module contract and registry metadata exist and pass automated integrity tests. No AI inference, geometric deformation, video tracking, or backend persistence is active yet. Calling any module's execution entrypoint throws an explicit `ENGINE_NOT_IMPLEMENTED` error.
