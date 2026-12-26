# TAVANAverse Beauty — Roadmap v2

## اصل حاکم
هر موتور بر اساس «وزن واقعی» به یکی از سه مسیر می‌رود:
- **A) Client-Side (Canvas/WASM)** — سبک، آفلاین، آنی
- **B) Local Server (Python)** — متوسط، روی گوشی/سرور شخصی
- **C) Cloud GPU** — سنگین، فقط با GPU

## جدول تصمیم (۱۹ موتور)

| # | Engine ID | مسیر v2 | اولویت | یادداشت |
|---|---|---|---|---|
| 1 | photo-transformation | **A** Canvas | v2.0 | brightness/contrast/crop/rotate |
| 2 | privacy-protection | **A** WASM | v2.0 | SHA-256 با WebCrypto |
| 3 | media-library | **A** JS | v2.0 | metadata خواندن |
| 4 | api-sdk | **A** JS | v2.0 | فقط fetch |
| 5 | beauty-makeup | B محلی | v2.1 | Pillow کافی است |
| 6 | skin-transformation | B محلی | v2.1 | Pillow |
| 7 | user-avatar-customization | B محلی | v2.1 | JSON + فایل |
| 8 | accessories-styling | B محلی | v2.1 | heuristic |
| 9 | hair-hairstyle | B محلی | v2.1 | heuristic v1 |
| 10 | clinic-simulation | B محلی | v2.2 | زنجیره‌ای |
| 11 | avatar-production | B محلی | v2.2 | 2D |
| 12 | face-transformation | B محلی | v2.2 | MediaPipe (کند) |
| 13 | body-transformation | B محلی | v2.2 | MediaPipe |
| 14 | motion-tracking | B محلی | v2.2 | MediaPipe |
| 15 | video-transformation | C GPU | v2.3 | ffmpeg + GPU |
| 16 | fashion-virtual-tryon | C GPU | v3.0 | IDM-VTON |
| 17 | continuous-morph | C GPU | v3.0 | RIFE |
| 18 | ai-generation | C GPU | v3.0 | SDXL |
| 19 | voice-character | C GPU | v3.0 | Piper |

## چه چیزی در v2 انجام نمی‌شود
- ❌ Pyodide برای MediaPipe/PyTorch (فنی نادرست)
- ❌ حذف سرور محلی برای موتورهای B/C
- ❌ وعده «همه‌چیز آفلاین آنی»

## چه چیزی در v2 انجام می‌شود
- ✅ ۴ موتور A با Canvas/WASM در مرورگر
- ✅ سوییچ خودکار A → B → C بر اساس سخت‌افزار
- ✅ حفظ سرور فعلی بدون تغییر اساسی
