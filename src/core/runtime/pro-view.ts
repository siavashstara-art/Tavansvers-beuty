/**
 * TAVANAverse Beauty — EXIF Metadata Cleaner & Golden Ratio View (Roadmap v2)
 */
export const ExifCleaner = {
  /** Canvas naturally strips all EXIF (GPS, camera model, date/time) */
  async clean(imageBitmapOrFile: ImageBitmap | Blob | File): Promise<Blob> {
    let bmp: ImageBitmap;
    if (imageBitmapOrFile instanceof Blob) {
      bmp = await createImageBitmap(imageBitmapOrFile);
    } else {
      bmp = imageBitmapOrFile;
    }
    const c = new OffscreenCanvas(bmp.width, bmp.height);
    const ctx = c.getContext('2d');
    if (!ctx) throw new Error('OffscreenCanvas 2D context unavailable');
    ctx.drawImage(bmp, 0, 0);
    return await c.convertToBlob({ type: 'image/png' });
  },

  /** Check if JPEG file contains EXIF APP1 segment */
  async hasExif(file: File): Promise<boolean> {
    const buf = new Uint8Array(await file.arrayBuffer());
    if (buf.length < 4) return false;
    // JPEG signature: FF D8, and EXIF in APP1: FF E1 45 78 69 66
    if (buf[0] !== 0xff || buf[1] !== 0xd8) return false;
    for (let i = 2; i < Math.min(buf.length, 65536); i++) {
      if (
        buf[i] === 0xff &&
        buf[i + 1] === 0xe1 &&
        buf[i + 2] === 0x45 &&
        buf[i + 3] === 0x78
      ) {
        return true;
      }
    }
    return false;
  },
};

export const ProView = {
  /** Draw golden ratio / rule-of-thirds grid overlay on Canvas */
  drawGoldenGrid(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(212,175,55,0.7)'; // #D4AF37
    ctx.lineWidth = Math.max(1, w * 0.002);

    // Rule of thirds
    for (const f of [1 / 3, 2 / 3]) {
      ctx.beginPath();
      ctx.moveTo(w * f, 0);
      ctx.lineTo(w * f, h);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, h * f);
      ctx.lineTo(w, h * f);
      ctx.stroke();
    }

    // Center crosshairs
    ctx.strokeStyle = 'rgba(212,175,55,0.4)';
    ctx.setLineDash([w * 0.01, w * 0.01]);
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    ctx.restore();
  },

  /** Render image + golden grid onto Canvas */
  render(canvas: HTMLCanvasElement, img: HTMLImageElement | ImageBitmap, showGrid = true): void {
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(img, 0, 0);
    if (showGrid) {
      this.drawGoldenGrid(ctx, img.width, img.height);
    }
  },
};
