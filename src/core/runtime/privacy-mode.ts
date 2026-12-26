/**
 * TAVANAverse Beauty — Strict Privacy Mode (Roadmap v2)
 * Blocks cloud routing, strips EXIF, and applies privacy-processed watermark.
 */
import { PhotoTransformation } from './client-engines.ts';

export const StrictPrivacy = {
  STORAGE_KEY: 'tavana_strict_privacy',

  isEnabled(): boolean {
    if (typeof localStorage === 'undefined') return false;
    return localStorage.getItem(this.STORAGE_KEY) === '1';
  },

  enable(): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(this.STORAGE_KEY, '1');
    }
  },

  disable(): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(this.STORAGE_KEY, '0');
    }
  },

  /** Forces router to block cloud/GPU execution if strict privacy is active */
  shouldBlockCloud(_engineId: string, mode: string): boolean {
    if (!this.isEnabled()) return false;
    return mode === 'cloud' || mode === 'gpu';
  },

  /** Strip EXIF metadata by rendering through Canvas */
  async stripMetadata(img: ImageBitmap | Blob | File): Promise<Blob> {
    if (img instanceof ImageBitmap) {
      const c = new OffscreenCanvas(img.width, img.height);
      const ctx = c.getContext('2d');
      if (!ctx) throw new Error('OffscreenCanvas 2D context unavailable');
      ctx.drawImage(img, 0, 0);
      return await c.convertToBlob({ type: 'image/png' });
    }
    return await PhotoTransformation.run(img, []);
  },

  /** Add privacy-processed gold badge / watermark on bottom-right */
  async addWatermark(img: ImageBitmap): Promise<Blob> {
    const c = new OffscreenCanvas(img.width, img.height);
    const ctx = c.getContext('2d');
    if (!ctx) throw new Error('OffscreenCanvas 2D context unavailable');
    ctx.drawImage(img, 0, 0);

    const pad = Math.round(img.width * 0.02);
    const fs = Math.max(12, Math.round(img.width * 0.03));
    ctx.font = `${fs}px sans-serif`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    const text = 'Privacy-Processed';
    const w = ctx.measureText(text).width;

    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(
      img.width - w - pad * 2,
      img.height - fs - pad * 1.5,
      w + pad,
      fs + pad * 0.6
    );

    ctx.fillStyle = '#D4AF37';
    ctx.fillText(text, img.width - pad, img.height - pad);

    return await c.convertToBlob({ type: 'image/png' });
  },
};
