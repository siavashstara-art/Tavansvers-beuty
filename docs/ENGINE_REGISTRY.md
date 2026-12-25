# Engine Registry (Python Modules — 19 Engines)

> This document tracks the actual implementation status of the **19 Python engine modules** under `engines/`. For the Phase 1 TypeScript scaffold registry and module descriptors, see [`../ENGINE_REGISTRY.md`](../ENGINE_REGISTRY.md).

| # | ID | File | Mobile / Local | GPU Remote | Status | Notes |
|---|---|---|---|---|---|---|
| 1 | `face-transformation` | `engines/face_transformation.py` | v1 (Pillow + MediaPipe) | — | `IMPLEMENTED` | Landmark extraction + basic ops; geometric warp planned for v2 |
| 2 | `body-transformation` | `engines/body_transformation.py` | v1 (Pillow + MediaPipe Pose) | — | `IMPLEMENTED` | Pose detection + basic ops; geometric warp planned for v2 |
| 3 | `beauty-makeup` | `engines/beauty_makeup.py` | v1 (Pillow + MediaPipe FaceMesh) | — | `IMPLEMENTED` | Lipstick and blush landmark polygons |
| 4 | `hair-hairstyle` | `engines/hair_hairstyle.py` | v1 (Pillow heuristic) | — | `IMPLEMENTED` | Heuristic tint; MediaPipe Selfie segmentation planned for v2 |
| 5 | `skin-transformation` | `engines/skin_transformation.py` | v1 (Pillow) | — | `IMPLEMENTED` | Smooth, warmth, brightness |
| 6 | `fashion-virtual-tryon` | `engines/fashion_virtual_tryon.py` | No | Yes | `SCAFFOLDED` | GPU-only adapter; local honestly raises `NotImplementedError` |
| 7 | `accessories-styling` | `engines/accessories_styling.py` | v1 (Pillow + MediaPipe FaceMesh) | — | `IMPLEMENTED` | Glasses and earrings placement |
| 8 | `avatar-production` | `engines/avatar_production.py` | v1 (2D Pillow) | — | `IMPLEMENTED` | 2D avatar resize + storage; 3D avatar is `PLANNED` |
| 9 | `user-avatar-customization` | `engines/user_avatar_customization.py` | Yes (SQLite stdlib) | — | `IMPLEMENTED` | Save/load/list/delete presets tested end-to-end |
| 10 | `photo-transformation` | `engines/photo_transformation.py` | Yes (Pillow + fallback) | — | `IMPLEMENTED` | Resize, crop, brightness, contrast, blur, grayscale |
| 11 | `video-transformation` | `engines/video_transformation.py` | Yes (ffmpeg) | Yes | `IMPLEMENTED` | Local ffmpeg tested; remote GPU path implemented, untested without server |
| 12 | `motion-tracking` | `engines/motion_tracking.py` | v1 (Pillow + MediaPipe Pose + SQLite) | — | `IMPLEMENTED` | Single-frame landmark storage; video sequence planned |
| 13 | `continuous-morph` | `engines/continuous_morph.py` | No | Yes | `SCAFFOLDED` | GPU-only adapter; local honestly raises `NotImplementedError` |
| 14 | `privacy-protection` | `engines/privacy_protection.py` | Yes (stdlib) | — | `IMPLEMENTED` | SHA-256 hash, isolate, secure delete, temp cleanup tested |
| 15 | `clinic-simulation` | `engines/clinic_simulation.py` | v1 (SQLite chain) | — | `IMPLEMENTED` | Chains skin/beauty/face; mandatory non-medical visual disclaimer |
| 16 | `ai-generation` | `engines/ai_generation.py` | No | Yes | `SCAFFOLDED` | GPU-only adapter; check model license before commercial use |
| 17 | `voice-character` | `engines/voice_character.py` | No | Yes | `SCAFFOLDED` | GPU-only adapter; future local Piper CPU option noted |
| 18 | `api-sdk` | `engines/api_sdk.py` | Yes (stdlib) | — | `IMPLEMENTED` | Internal registry/dispatch (`list`, `describe`, `call`) tested |
| 19 | `media-library` | `engines/media_library.py` | Yes (SQLite stdlib) | — | `IMPLEMENTED` | Register, list, search, delete tested |

Status scale: `PLANNED` / `SCAFFOLDED` / `IN_PROGRESS` / `IMPLEMENTED` / `TESTED` / `OPERATIONAL`

> **Honesty Note:** `IMPLEMENTED` indicates source code exists for v1. Image-based engines requiring `Pillow` and/or `MediaPipe` are skipped honestly in this container until those packages are installed on target hardware.
