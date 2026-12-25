# Hardware Compatibility

## Redmi Note 8 (4GB RAM)
- `photo-transformation`, `privacy-protection`, `media-library`, `api-sdk`, `user-avatar-customization`: fast on CPU (stdlib / lightweight)
- `skin-transformation`, `beauty-makeup`: supported (requires `Pillow`; `beauty-makeup` also requires `MediaPipe`)
- `face-transformation`, `accessories-styling`, `body-transformation`, `motion-tracking`: CPU-capable via `MediaPipe` (estimated ~4–8s per image, **not yet benchmarked on physical device**)
- `hair-hairstyle`: v1 heuristic tint (requires `Pillow`)
- `video-transformation`: short clips via `ffmpeg` (RAM-sensitive)
- `clinic-simulation`, `avatar-production`: chained/2D CPU execution
- GPU-only (`fashion-virtual-tryon`, `continuous-morph`, `ai-generation`, `voice-character`): unavailable locally; require self-hosted GPU server (`TAVANA_GPU_URL`)

## Personal Server (4 cores, 8GB RAM, CPU-only)
- All 15 local/dual-mode engines run faster than mobile CPU
- 4 GPU-only engines return honest error / HTTP `503` when no GPU worker is configured

## Self-Hosted GPU Server (24GB VRAM — Planned)
- All 19 engines active
- Reference model budgets (license verification required before commercial use):
  - Virtual Try-On (e.g., IDM-VTON): ~12GB VRAM
  - Frame Interpolation / Morph (e.g., RIFE): ~2GB VRAM
  - Image Generation (e.g., SDXL): ~12GB VRAM
  - Voice TTS (e.g., Piper): ~0.5GB (CPU-capable)
