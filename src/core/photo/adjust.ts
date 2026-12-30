/**
 * TAVANAverse Beauty — Offline Photo Engine (Pure Adjustments, EXIF Orientation & Memory Guard)
 *
 * Runs 100% locally in the browser/WebView via Canvas 2D and binary EXIF slice inspection.
 * Never uploads photos and never depends on external APIs or paid services.
 */

export type CropPreset = 'original' | '1:1' | '4:5' | '9:16';
export type RotationAngle = 0 | 90 | 180 | 270;

export interface PhotoAdjustments {
  /** -100 to +100 */
  brightness: number;
  /** -100 to +100 */
  contrast: number;
  /** -100 to +100 */
  saturation: number;
  /** -100 (cool) to +100 (warm) */
  warmth: number;
  rotation: RotationAngle;
  crop: CropPreset;
}

export const DEFAULT_ADJUSTMENTS: Readonly<PhotoAdjustments> = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  warmth: 0,
  rotation: 0,
  crop: 'original',
};

/** Safe ceiling for working canvas on low-end Android WebViews (~2.5 MP max). */
export const MAX_WORKING_DIMENSION = 1600;
export const MAX_WORKING_PIXELS = 1600 * 1600;
/** Lightweight preview ceiling for smooth slider drags on slow phones. */
export const PREVIEW_MAX_DIMENSION = 960;
/** Read only first 64 KB to inspect JPEG EXIF header without duplicating huge files in RAM. */
const EXIF_HEADER_SLICE_BYTES = 65536;

export interface Dimensions {
  width: number;
  height: number;
}

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DecodedPhoto {
  sourceCanvas: HTMLCanvasElement;
  previewCanvas: HTMLCanvasElement;
  originalWidth: number;
  originalHeight: number;
  workingWidth: number;
  workingHeight: number;
  exifOrientation: number;
  hasExif: boolean;
  wasDownscaled: boolean;
  /** Release canvas backing stores immediately to prevent WebView OOM crashes. */
  dispose: () => void;
}

export function clampByte(value: number): number {
  if (value <= 0) return 0;
  if (value >= 255) return 255;
  return Math.round(value);
}

export function clampAdjustment(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value < -100) return -100;
  if (value > 100) return 100;
  return Math.round(value);
}

export function isDefaultAdjustments(adj: PhotoAdjustments): boolean {
  return (
    adj.brightness === 0 &&
    adj.contrast === 0 &&
    adj.saturation === 0 &&
    adj.warmth === 0 &&
    adj.rotation === 0 &&
    adj.crop === 'original'
  );
}

export function rotateRight(angle: RotationAngle): RotationAngle {
  return (((angle + 90) % 360) as RotationAngle);
}

export function getOrientationSwap(orientation: number): boolean {
  return orientation >= 5 && orientation <= 8;
}

export function getRotatedDimensions(
  width: number,
  height: number,
  rotation: RotationAngle,
): Dimensions {
  if (rotation === 90 || rotation === 270) {
    return { width: height, height: width };
  }
  return { width, height };
}

export function computeSafeDimensions(
  width: number,
  height: number,
  maxDim: number = MAX_WORKING_DIMENSION,
  maxPixels: number = MAX_WORKING_PIXELS,
): { width: number; height: number; wasDownscaled: boolean } {
  const safeW = Math.max(1, Math.round(width));
  const safeH = Math.max(1, Math.round(height));
  let scale = 1;

  const longest = Math.max(safeW, safeH);
  if (longest > maxDim) {
    scale = Math.min(scale, maxDim / longest);
  }

  const pixels = safeW * safeH;
  if (pixels > maxPixels) {
    scale = Math.min(scale, Math.sqrt(maxPixels / pixels));
  }

  if (scale >= 1) {
    return { width: safeW, height: safeH, wasDownscaled: false };
  }

  return {
    width: Math.max(1, Math.round(safeW * scale)),
    height: Math.max(1, Math.round(safeH * scale)),
    wasDownscaled: true,
  };
}

export function getCropRatio(preset: CropPreset): number | null {
  switch (preset) {
    case '1:1':
      return 1;
    case '4:5':
      return 4 / 5;
    case '9:16':
      return 9 / 16;
    case 'original':
    default:
      return null;
  }
}

export function computeCropRect(
  width: number,
  height: number,
  preset: CropPreset,
): CropRect {
  const safeW = Math.max(1, Math.round(width));
  const safeH = Math.max(1, Math.round(height));
  const targetRatio = getCropRatio(preset);

  if (targetRatio === null) {
    return { x: 0, y: 0, width: safeW, height: safeH };
  }

  const currentRatio = safeW / safeH;
  if (Math.abs(currentRatio - targetRatio) < 0.001) {
    return { x: 0, y: 0, width: safeW, height: safeH };
  }

  if (currentRatio > targetRatio) {
    const cropW = Math.max(1, Math.round(safeH * targetRatio));
    return {
      x: Math.floor((safeW - cropW) / 2),
      y: 0,
      width: cropW,
      height: safeH,
    };
  }

  const cropH = Math.max(1, Math.round(safeW / targetRatio));
  return {
    x: 0,
    y: Math.floor((safeH - cropH) / 2),
    width: safeW,
    height: cropH,
  };
}

/**
 * Pure binary parser for JPEG EXIF Orientation tag (0x0112) in APP1 segment.
 * Handles both little-endian ("II") and big-endian ("MM") TIFF headers.
 * Safely bounds-checks every offset; never throws on corrupt files.
 */
export function parseJpegExifOrientation(bytes: Uint8Array): {
  orientation: number;
  hasExif: boolean;
} {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return { orientation: 1, hasExif: false };
  }

  const readU16 = (offset: number, littleEndian: boolean): number =>
    littleEndian
      ? bytes[offset] | (bytes[offset + 1] << 8)
      : (bytes[offset] << 8) | bytes[offset + 1];

  const readU32 = (offset: number, littleEndian: boolean): number =>
    littleEndian
      ? (bytes[offset] |
          (bytes[offset + 1] << 8) |
          (bytes[offset + 2] << 16) |
          (bytes[offset + 3] << 24)) >>>
        0
      : ((bytes[offset] << 24) |
          (bytes[offset + 1] << 16) |
          (bytes[offset + 2] << 8) |
          bytes[offset + 3]) >>>
        0;

  let offset = 2;
  let hasExif = false;

  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== 0xff) {
      break;
    }
    const marker = bytes[offset + 1];
    // Start of Scan (0xDA) or End of Image (0xD9) — stop scanning metadata
    if (marker === 0xda || marker === 0xd9) {
      break;
    }
    // Standalone markers without length
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    if (marker === 0xff) {
      offset += 1;
      continue;
    }

    const segLength = readU16(offset + 2, false);
    if (segLength < 2 || offset + 2 + segLength > bytes.length) {
      break;
    }

    // APP1 marker (0xE1) with "Exif\0\0" identifier
    if (
      marker === 0xe1 &&
      segLength >= 16 &&
      bytes[offset + 4] === 0x45 && // E
      bytes[offset + 5] === 0x78 && // x
      bytes[offset + 6] === 0x69 && // i
      bytes[offset + 7] === 0x66 && // f
      bytes[offset + 8] === 0x00 &&
      bytes[offset + 9] === 0x00
    ) {
      hasExif = true;
      const tiffStart = offset + 10;
      const endian0 = bytes[tiffStart];
      const endian1 = bytes[tiffStart + 1];
      let littleEndian: boolean;
      if (endian0 === 0x49 && endian1 === 0x49) {
        littleEndian = true;
      } else if (endian0 === 0x4d && endian1 === 0x4d) {
        littleEndian = false;
      } else {
        return { orientation: 1, hasExif };
      }

      if (tiffStart + 8 > bytes.length) {
        return { orientation: 1, hasExif };
      }
      const magic = readU16(tiffStart + 2, littleEndian);
      if (magic !== 0x002a) {
        return { orientation: 1, hasExif };
      }

      const ifdOffset = readU32(tiffStart + 4, littleEndian);
      const ifdStart = tiffStart + ifdOffset;
      if (ifdStart + 2 > bytes.length) {
        return { orientation: 1, hasExif };
      }

      const entryCount = readU16(ifdStart, littleEndian);
      for (let i = 0; i < entryCount; i++) {
        const entryOffset = ifdStart + 2 + i * 12;
        if (entryOffset + 12 > bytes.length) {
          break;
        }
        const tag = readU16(entryOffset, littleEndian);
        if (tag === 0x0112) {
          const orientation = readU16(entryOffset + 8, littleEndian);
          if (orientation >= 1 && orientation <= 8) {
            return { orientation, hasExif };
          }
          return { orientation: 1, hasExif };
        }
      }
      return { orientation: 1, hasExif };
    }

    offset += 2 + segLength;
  }

  return { orientation: 1, hasExif };
}

/**
 * Applies the canonical EXIF orientation transform matrix (1..8) onto a 2D context
 * sized to the post-orientation canvas dimensions.
 */
export function applyExifOrientationTransform(
  ctx: CanvasRenderingContext2D,
  orientation: number,
  drawWidth: number,
  drawHeight: number,
): void {
  switch (orientation) {
    case 2:
      ctx.transform(-1, 0, 0, 1, drawWidth, 0);
      break;
    case 3:
      ctx.transform(-1, 0, 0, -1, drawWidth, drawHeight);
      break;
    case 4:
      ctx.transform(1, 0, 0, -1, 0, drawHeight);
      break;
    case 5:
      ctx.transform(0, 1, 1, 0, 0, 0);
      break;
    case 6:
      ctx.transform(0, 1, -1, 0, drawHeight, 0);
      break;
    case 7:
      ctx.transform(0, -1, -1, 0, drawHeight, drawWidth);
      break;
    case 8:
      ctx.transform(0, -1, 1, 0, 0, drawWidth);
      break;
    case 1:
    default:
      break;
  }
}

/**
 * Pure in-place RGBA pixel adjustment (preserves alpha channel strictly).
 * Works identically in Node.js unit tests and browser/Android WebView Canvas.
 */
export function applyPixelAdjustments(
  data: Uint8ClampedArray,
  adj: Pick<PhotoAdjustments, 'brightness' | 'contrast' | 'saturation' | 'warmth'>,
): void {
  const b = clampAdjustment(adj.brightness);
  const c = clampAdjustment(adj.contrast);
  const s = clampAdjustment(adj.saturation);
  const w = clampAdjustment(adj.warmth);

  if (b === 0 && c === 0 && s === 0 && w === 0) {
    return;
  }

  // Standard contrast factor mapped smoothly from [-100, +100]
  const cScaled = c * 2.55;
  const contrastFactor =
    c === 0 ? 1 : (259 * (cScaled + 255)) / (255 * (259 - cScaled));
  const satFactor = 1 + s / 100;
  // Warmth shifts red slightly stronger and blue inverse while keeping luminance natural
  const warmR = w * 0.45;
  const warmG = w * 0.1;
  const warmB = -w * 0.45;

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let bl = data[i + 2];

    if (b !== 0) {
      r += b;
      g += b;
      bl += b;
    }

    if (c !== 0) {
      r = contrastFactor * (r - 128) + 128;
      g = contrastFactor * (g - 128) + 128;
      bl = contrastFactor * (bl - 128) + 128;
    }

    if (s !== 0) {
      // BT.709 perceptual luminance
      const luma = 0.2126 * r + 0.7152 * g + 0.0722 * bl;
      r = luma + (r - luma) * satFactor;
      g = luma + (g - luma) * satFactor;
      bl = luma + (bl - luma) * satFactor;
    }

    if (w !== 0) {
      r += warmR;
      g += warmG;
      bl += warmB;
    }

    data[i] = clampByte(r);
    data[i + 1] = clampByte(g);
    data[i + 2] = clampByte(bl);
    // alpha (data[i + 3]) preserved untouched
  }
}

function releaseCanvas(canvas: HTMLCanvasElement): void {
  canvas.width = 0;
  canvas.height = 0;
}

function loadHtmlImageFromBlob(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('IMAGE_DECODE_FAILED'));
    };
    img.src = url;
  });
}

/**
 * Decodes a photo safely offline for low-end Android phones:
 * 1. Inspects only the first 64 KB slice for JPEG EXIF orientation.
 * 2. Lets modern WebView/Chromium honor EXIF via createImageBitmap({ imageOrientation: 'from-image' })
 *    or falls back to HTMLImageElement + manual orientation handling without double-rotating.
 * 3. Downscales photos exceeding MAX_WORKING_DIMENSION / MAX_WORKING_PIXELS to avoid OOM crashes.
 * 4. Builds a lightweight preview canvas so sliders stay responsive.
 */
export async function decodeNormalizedPhoto(
  file: Blob,
  maxWorkingDim: number = MAX_WORKING_DIMENSION,
  maxWorkingPixels: number = MAX_WORKING_PIXELS,
): Promise<DecodedPhoto> {
  const headerSlice = await file.slice(0, EXIF_HEADER_SLICE_BYTES).arrayBuffer();
  const { orientation: exifOrientation, hasExif } = parseJpegExifOrientation(
    new Uint8Array(headerSlice),
  );

  let originalWidth = 0;
  let originalHeight = 0;
  let sourceCanvas = document.createElement('canvas');

  // Prefer createImageBitmap with explicit 'from-image' orientation so modern browsers auto-rotate once.
  let decodedWithBitmap = false;
  if (typeof createImageBitmap === 'function') {
    let bitmap: ImageBitmap | null = null;
    try {
      bitmap = await createImageBitmap(file, {
        imageOrientation: 'from-image',
      });
      originalWidth = bitmap.width;
      originalHeight = bitmap.height;

      const safe = computeSafeDimensions(
        originalWidth,
        originalHeight,
        maxWorkingDim,
        maxWorkingPixels,
      );
      sourceCanvas.width = safe.width;
      sourceCanvas.height = safe.height;
      const sCtx = sourceCanvas.getContext('2d', { willReadFrequently: true });
      if (!sCtx) throw new Error('CANVAS_2D_UNAVAILABLE');
      sCtx.imageSmoothingEnabled = true;
      sCtx.imageSmoothingQuality = 'high';
      sCtx.drawImage(bitmap, 0, 0, safe.width, safe.height);
      decodedWithBitmap = true;
    } catch {
      // Fallback below for older Android WebViews rejecting options or unsupported mime types
      if (bitmap) {
        bitmap.close();
      }
      releaseCanvas(sourceCanvas);
      sourceCanvas = document.createElement('canvas');
    } finally {
      if (bitmap) {
        bitmap.close();
      }
    }
  }

  if (!decodedWithBitmap) {
    const img = await loadHtmlImageFromBlob(file);
    const rawW = img.naturalWidth;
    const rawH = img.naturalHeight;
    if (rawW <= 0 || rawH <= 0) {
      throw new Error('INVALID_IMAGE_DIMENSIONS');
    }

    // Modern CSS-respecting decoders already report oriented naturalWidth/naturalHeight.
    // Only apply manual EXIF matrix when natural aspect ratio looks un-oriented on a swapped tag.
    const needsSwap = getOrientationSwap(exifOrientation);
    let applyManualExif = false;
    if (needsSwap) {
      // Heuristic note: HTMLImageElement in Chromium >=81 / modern WebView already rotates EXIF.
      // We detect non-standard legacy orientation only if CSS imageOrientation is unsupported.
      const supportsAutoOrient =
        typeof CSS !== 'undefined' &&
        typeof CSS.supports === 'function' &&
        CSS.supports('image-orientation', 'from-image');
      applyManualExif = !supportsAutoOrient;
    } else if (exifOrientation > 1) {
      const supportsAutoOrient =
        typeof CSS !== 'undefined' &&
        typeof CSS.supports === 'function' &&
        CSS.supports('image-orientation', 'from-image');
      applyManualExif = !supportsAutoOrient;
    }

    originalWidth = applyManualExif && needsSwap ? rawH : rawW;
    originalHeight = applyManualExif && needsSwap ? rawW : rawH;

    const safe = computeSafeDimensions(
      originalWidth,
      originalHeight,
      maxWorkingDim,
      maxWorkingPixels,
    );
    sourceCanvas.width = safe.width;
    sourceCanvas.height = safe.height;
    const sCtx = sourceCanvas.getContext('2d', { willReadFrequently: true });
    if (!sCtx) throw new Error('CANVAS_2D_UNAVAILABLE');
    sCtx.imageSmoothingEnabled = true;
    sCtx.imageSmoothingQuality = 'high';

    if (applyManualExif && exifOrientation > 1) {
      const drawW = needsSwap ? safe.height : safe.width;
      const drawH = needsSwap ? safe.width : safe.height;
      sCtx.save();
      applyExifOrientationTransform(sCtx, exifOrientation, drawW, drawH);
      sCtx.drawImage(img, 0, 0, drawW, drawH);
      sCtx.restore();
    } else {
      sCtx.drawImage(img, 0, 0, safe.width, safe.height);
    }
  }

  const workingWidth = sourceCanvas.width;
  const workingHeight = sourceCanvas.height;
  const wasDownscaled = workingWidth < originalWidth || workingHeight < originalHeight;

  // Build lightweight preview canvas for smooth dragging on low-end phones
  const previewDims = computeSafeDimensions(
    workingWidth,
    workingHeight,
    PREVIEW_MAX_DIMENSION,
    PREVIEW_MAX_DIMENSION * PREVIEW_MAX_DIMENSION,
  );
  const previewCanvas = document.createElement('canvas');
  previewCanvas.width = previewDims.width;
  previewCanvas.height = previewDims.height;
  const pCtx = previewCanvas.getContext('2d', { willReadFrequently: true });
  if (!pCtx) {
    releaseCanvas(sourceCanvas);
    throw new Error('CANVAS_2D_UNAVAILABLE');
  }
  pCtx.imageSmoothingEnabled = true;
  pCtx.imageSmoothingQuality = 'medium';
  pCtx.drawImage(sourceCanvas, 0, 0, previewDims.width, previewDims.height);

  return {
    sourceCanvas,
    previewCanvas,
    originalWidth,
    originalHeight,
    workingWidth,
    workingHeight,
    exifOrientation,
    hasExif,
    wasDownscaled,
    dispose: () => {
      releaseCanvas(sourceCanvas);
      releaseCanvas(previewCanvas);
    },
  };
}

/**
 * Renders rotation → crop → color/tone pixel adjustments into targetCanvas.
 * Re-encoding through Canvas naturally strips original EXIF/GPS metadata.
 */
export function renderAdjustedPhoto(
  source: HTMLCanvasElement,
  adjustments: PhotoAdjustments,
  targetCanvas?: HTMLCanvasElement,
  skipPixelAdjustments = false,
): HTMLCanvasElement {
  const out = targetCanvas ?? document.createElement('canvas');
  const srcW = source.width;
  const srcH = source.height;
  const rotDims = getRotatedDimensions(srcW, srcH, adjustments.rotation);
  const crop = computeCropRect(rotDims.width, rotDims.height, adjustments.crop);

  // Use a single rotated canvas only if rotating, then crop directly into output
  out.width = crop.width;
  out.height = crop.height;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('CANVAS_2D_UNAVAILABLE');

  if (adjustments.rotation === 0) {
    ctx.drawImage(
      source,
      crop.x,
      crop.y,
      crop.width,
      crop.height,
      0,
      0,
      crop.width,
      crop.height,
    );
  } else {
    ctx.save();
    // Translate so the cropped region lands at (0, 0) after rotation
    ctx.translate(-crop.x + rotDims.width / 2, -crop.y + rotDims.height / 2);
    ctx.rotate((adjustments.rotation * Math.PI) / 180);
    ctx.drawImage(source, -srcW / 2, -srcH / 2, srcW, srcH);
    ctx.restore();
  }

  if (
    !skipPixelAdjustments &&
    (adjustments.brightness !== 0 ||
      adjustments.contrast !== 0 ||
      adjustments.saturation !== 0 ||
      adjustments.warmth !== 0)
  ) {
    const imgData = ctx.getImageData(0, 0, crop.width, crop.height);
    applyPixelAdjustments(imgData.data, adjustments);
    ctx.putImageData(imgData, 0, 0);
  }

  return out;
}

export function canvasToExportBlob(
  canvas: HTMLCanvasElement,
  mimeType: 'image/jpeg' | 'image/png' = 'image/jpeg',
  quality = 0.92,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('EXPORT_BLOB_FAILED'));
        }
      },
      mimeType,
      quality,
    );
  });
}
