# Video Processing Design (Planned — Phase 5)

> Status: `SCAFFOLDED` (contracts registered). No video inference or frame worker is connected yet.

## 1. Core Requirement

Video transformation must **never** be implemented as a collection of unrelated still-image filters. Every transformation applied to video must stay visually consistent throughout the sequence.

## 2. Planned Pipeline Stages

1. **Ingest & Probe** — Decode video stream, inspect FPS, color space, resolution, and strip/isolate metadata.
2. **Identity & Region Detection** — Detect faces, bodies, newly appearing faces, and target morph regions across frames.
3. **Motion Tracking & Optical Flow** — Compute persistent track IDs and dense correspondence vectors across adjacent frames.
4. **Occlusion Handling** — Detect hands, hair, clothing, or objects crossing target regions and blend masks smoothly without tearing or popping.
5. **Temporal-Consistent Transformation** — Propagate transformation parameters, morph meshes, makeup, hair, or clothing try-on with temporal smoothing and identity lock.
6. **Privacy Persistence** — Keep face blur/pixelation/masking locked across motion and flag newly entered faces for immediate review or auto-concealment.
7. **Failed & Inconsistent Frame Detection** — Automatically flag dropped tracks, sudden warp spikes, or lighting flicker frames.
8. **Manual Correction Tools** — Allow frame-by-frame mask/track keyframe overrides by the user or professional editor.
9. **Preview & Anonymized Export** — Render scrubbed preview, verify final privacy checklist, strip metadata, and export to `anonymized-exports/`.

## 3. Target Runtime Note

Heavy frame processing will run in dedicated backend/GPU worker services invoked behind our provider-agnostic adapter boundary — never blocking the mobile/Android UI thread.
