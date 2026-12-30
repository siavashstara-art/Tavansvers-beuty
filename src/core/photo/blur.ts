/**
 * TAVANAverse Beauty — Offline Multi-Region Privacy Blur / Pixelate / Mask Engine
 *
 * Works 100% offline with zero AI model downloads or external APIs.
 * Supports unlimited regions (single or group photos) using normalized [0..1]
 * coordinates so masks stay aligned between preview and full-res export.
 *
 * Uses pure RGBA box blur & block pixelation (no flaky ctx.filter dependency)
 * so output is consistent across older Android WebViews and modern browsers.
 */

export type PrivacyBlurMode = 'blur' | 'pixelate' | 'mask';
export type PrivacyShape = 'ellipse' | 'rect';

export interface PrivacyRegion {
  id: string;
  /** Center X normalized 0..1 */
  cx: number;
  /** Center Y normalized 0..1 */
  cy: number;
  /** Horizontal half-size (radius) normalized 0.02..0.5 */
  rx: number;
  /** Vertical half-size (radius) normalized 0.02..0.5 */
  ry: number;
  mode: PrivacyBlurMode;
  shape: PrivacyShape;
  /** 1..100 (controls blur radius or pixel block size) */
  intensity: number;
}

export interface PixelBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function createPrivacyRegion(
  cx = 0.5,
  cy = 0.42,
  overrides: Partial<Omit<PrivacyRegion, 'id' | 'cx' | 'cy'>> = {},
): PrivacyRegion {
  return clampPrivacyRegion({
    id: `r_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    cx,
    cy,
    rx: overrides.rx ?? 0.14,
    ry: overrides.ry ?? 0.18,
    mode: overrides.mode ?? 'blur',
    shape: overrides.shape ?? 'ellipse',
    intensity: overrides.intensity ?? 55,
  });
}

export function clampPrivacyRegion(region: PrivacyRegion): PrivacyRegion {
  const rx = Math.max(0.03, Math.min(0.5, Number.isFinite(region.rx) ? region.rx : 0.14));
  const ry = Math.max(0.03, Math.min(0.5, Number.isFinite(region.ry) ? region.ry : 0.18));
  const cx = Math.max(0, Math.min(1, Number.isFinite(region.cx) ? region.cx : 0.5));
  const cy = Math.max(0, Math.min(1, Number.isFinite(region.cy) ? region.cy : 0.5));
  const intensity = Math.max(
    1,
    Math.min(100, Math.round(Number.isFinite(region.intensity) ? region.intensity : 55)),
  );
  return { ...region, cx, cy, rx, ry, intensity };
}

export function regionToPixelBounds(
  region: PrivacyRegion,
  imageWidth: number,
  imageHeight: number,
): PixelBounds {
  const safeW = Math.max(1, Math.round(imageWidth));
  const safeH = Math.max(1, Math.round(imageHeight));
  const x0 = Math.max(0, Math.floor((region.cx - region.rx) * safeW));
  const y0 = Math.max(0, Math.floor((region.cy - region.ry) * safeH));
  const x1 = Math.min(safeW, Math.ceil((region.cx + region.rx) * safeW));
  const y1 = Math.min(safeH, Math.ceil((region.cy + region.ry) * safeH));
  return {
    x: x0,
    y: y0,
    width: Math.max(1, x1 - x0),
    height: Math.max(1, y1 - y0),
  };
}

/** Hit-test whether normalized point (nx, ny) falls inside a privacy region. */
export function hitTestPrivacyRegion(
  region: PrivacyRegion,
  nx: number,
  ny: number,
): boolean {
  const dx = (nx - region.cx) / Math.max(0.01, region.rx);
  const dy = (ny - region.cy) / Math.max(0.01, region.ry);
  if (region.shape === 'rect') {
    return Math.abs(dx) <= 1.08 && Math.abs(dy) <= 1.08;
  }
  return dx * dx + dy * dy <= 1.15;
}

/**
 * Pure in-place RGBA block pixelation (preserves alpha strictly).
 */
export function pixelateImageData(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  blockSize: number,
): void {
  const step = Math.max(2, Math.round(blockSize));
  for (let by = 0; by < height; by += step) {
    const bh = Math.min(step, height - by);
    for (let bx = 0; bx < width; bx += step) {
      const bw = Math.min(step, width - bx);
      let r = 0;
      let g = 0;
      let b = 0;
      let count = 0;
      for (let y = by; y < by + bh; y++) {
        let idx = (y * width + bx) * 4;
        for (let x = 0; x < bw; x++) {
          r += data[idx];
          g += data[idx + 1];
          b += data[idx + 2];
          count++;
          idx += 4;
        }
      }
      if (count === 0) continue;
      const avgR = Math.round(r / count);
      const avgG = Math.round(g / count);
      const avgB = Math.round(b / count);
      for (let y = by; y < by + bh; y++) {
        let idx = (y * width + bx) * 4;
        for (let x = 0; x < bw; x++) {
          data[idx] = avgR;
          data[idx + 1] = avgG;
          data[idx + 2] = avgB;
          idx += 4;
        }
      }
    }
  }
}

/**
 * Pure separable two-pass box blur (repeated twice for smoother Gaussian-like blur).
 * Never depends on ctx.filter so it renders reliably on all Android WebViews.
 */
export function boxBlurImageData(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.max(1, Math.min(24, Math.round(radius)));
  if (width < 2 || height < 2) return;

  const temp = new Uint8ClampedArray(data.length);

  for (let pass = 0; pass < 2; pass++) {
    // Horizontal pass: data -> temp
    for (let y = 0; y < height; y++) {
      const rowOffset = y * width * 4;
      for (let x = 0; x < width; x++) {
        const x0 = Math.max(0, x - r);
        const x1 = Math.min(width - 1, x + r);
        let sumR = 0;
        let sumG = 0;
        let sumB = 0;
        const count = x1 - x0 + 1;
        for (let kx = x0; kx <= x1; kx++) {
          const i = rowOffset + kx * 4;
          sumR += data[i];
          sumG += data[i + 1];
          sumB += data[i + 2];
        }
        const out = rowOffset + x * 4;
        temp[out] = Math.round(sumR / count);
        temp[out + 1] = Math.round(sumG / count);
        temp[out + 2] = Math.round(sumB / count);
        temp[out + 3] = data[out + 3];
      }
    }

    // Vertical pass: temp -> data
    for (let x = 0; x < width; x++) {
      for (let y = 0; y < height; y++) {
        const y0 = Math.max(0, y - r);
        const y1 = Math.min(height - 1, y + r);
        let sumR = 0;
        let sumG = 0;
        let sumB = 0;
        const count = y1 - y0 + 1;
        for (let ky = y0; ky <= y1; ky++) {
          const i = (ky * width + x) * 4;
          sumR += temp[i];
          sumG += temp[i + 1];
          sumB += temp[i + 2];
        }
        const out = (y * width + x) * 4;
        data[out] = Math.round(sumR / count);
        data[out + 1] = Math.round(sumG / count);
        data[out + 2] = Math.round(sumB / count);
      }
    }
  }
}

/**
 * Renders the source image with all privacy blur/pixelate/mask regions applied.
 * Optionally draws selection outlines in preview mode (never drawn on export!).
 */
export function renderPrivacyBlurredCanvas(
  sourceCanvas: HTMLCanvasElement,
  regions: readonly PrivacyRegion[],
  targetCanvas?: HTMLCanvasElement,
  selectedRegionId?: string | null,
  showGuides = false,
): HTMLCanvasElement {
  const out = targetCanvas ?? document.createElement('canvas');
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('CANVAS_2D_UNAVAILABLE');

  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(sourceCanvas, 0, 0, w, h);

  const scratch = document.createElement('canvas');
  try {
    for (const region of regions) {
      const bounds = regionToPixelBounds(region, w, h);
      const cxPx = region.cx * w;
      const cyPx = region.cy * h;
      const rxPx = region.rx * w;
      const ryPx = region.ry * h;

      ctx.save();
      ctx.beginPath();
      if (region.shape === 'rect') {
        ctx.rect(bounds.x, bounds.y, bounds.width, bounds.height);
      } else {
        ctx.ellipse(cxPx, cyPx, rxPx, ryPx, 0, 0, Math.PI * 2);
      }
      ctx.clip();

      if (region.mode === 'mask') {
        ctx.fillStyle = '#09090B';
        ctx.fillRect(bounds.x, bounds.y, bounds.width, bounds.height);
      } else {
        // Process only the cropped bounding box to keep low-end phone RAM & CPU minimal
        scratch.width = bounds.width;
        scratch.height = bounds.height;
        const sCtx = scratch.getContext('2d', { willReadFrequently: true });
        if (sCtx) {
          sCtx.drawImage(
            out,
            bounds.x,
            bounds.y,
            bounds.width,
            bounds.height,
            0,
            0,
            bounds.width,
            bounds.height,
          );
          const imgData = sCtx.getImageData(0, 0, bounds.width, bounds.height);
          const minSide = Math.max(8, Math.min(bounds.width, bounds.height));
          if (region.mode === 'pixelate') {
            const blockSize = Math.max(
              4,
              Math.round((minSide * (0.04 + (region.intensity / 100) * 0.16))),
            );
            pixelateImageData(imgData.data, bounds.width, bounds.height, blockSize);
          } else {
            // Two-pass box blur scaled cleanly by region size & intensity
            const radius = Math.max(
              2,
              Math.min(20, Math.round(2 + (region.intensity / 100) * 18)),
            );
            boxBlurImageData(imgData.data, bounds.width, bounds.height, radius);
          }
          sCtx.putImageData(imgData, 0, 0);
          ctx.drawImage(scratch, bounds.x, bounds.y);
        }
      }

      ctx.restore();

      if (showGuides) {
        const isSelected = region.id === selectedRegionId;
        ctx.save();
        ctx.strokeStyle = isSelected ? '#D4AF37' : 'rgba(250, 243, 227, 0.7)';
        ctx.lineWidth = Math.max(2, Math.round(Math.min(w, h) * (isSelected ? 0.006 : 0.0035)));
        if (!isSelected) {
          ctx.setLineDash([8, 6]);
        }
        ctx.beginPath();
        if (region.shape === 'rect') {
          ctx.rect(bounds.x, bounds.y, bounds.width, bounds.height);
        } else {
          ctx.ellipse(cxPx, cyPx, rxPx, ryPx, 0, 0, Math.PI * 2);
        }
        ctx.stroke();
        ctx.restore();
      }
    }
  } finally {
    scratch.width = 0;
    scratch.height = 0;
  }

  return out;
}
