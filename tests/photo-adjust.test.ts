import assert from 'node:assert/strict';
import test from 'node:test';

import {
  DEFAULT_ADJUSTMENTS,
  MAX_WORKING_DIMENSION,
  applyPixelAdjustments,
  clampAdjustment,
  clampByte,
  computeCropRect,
  computeSafeDimensions,
  getOrientationSwap,
  getRotatedDimensions,
  isDefaultAdjustments,
  parseJpegExifOrientation,
  rotateRight,
} from '../src/core/photo/adjust.ts';
import {
  isNativeCapacitorRuntime,
  sanitizeFilename,
  saveOrSharePhoto,
} from '../src/core/photo/save.ts';

function buildMinimalExifJpeg(orientation: number, littleEndian: boolean): Uint8Array {
  const buf = new Uint8Array(2 + 2 + 2 + 6 + 8 + 2 + 12 + 4);
  const view = new DataView(buf.buffer);
  let p = 0;
  // SOI
  buf[p++] = 0xff;
  buf[p++] = 0xd8;
  // APP1 marker
  buf[p++] = 0xff;
  buf[p++] = 0xe1;
  // APP1 segment length (big-endian)
  view.setUint16(p, buf.length - 4, false);
  p += 2;
  // "Exif\0\0"
  buf.set([0x45, 0x78, 0x69, 0x66, 0x00, 0x00], p);
  p += 6;
  const tiffStart = p;
  // Byte order: "II" or "MM"
  if (littleEndian) {
    buf[p++] = 0x49;
    buf[p++] = 0x49;
  } else {
    buf[p++] = 0x4d;
    buf[p++] = 0x4d;
  }
  // TIFF magic 0x002A
  view.setUint16(p, 0x002a, littleEndian);
  p += 2;
  // Offset to IFD0 (8 bytes after tiffStart)
  view.setUint32(p, 8, littleEndian);
  p += 4;
  assert.equal(p, tiffStart + 8);
  // 1 IFD entry
  view.setUint16(p, 1, littleEndian);
  p += 2;
  // Tag 0x0112 (Orientation), Type 3 (SHORT), Count 1, Value orientation
  view.setUint16(p, 0x0112, littleEndian);
  view.setUint16(p + 2, 3, littleEndian);
  view.setUint32(p + 4, 1, littleEndian);
  view.setUint16(p + 8, orientation, littleEndian);
  view.setUint16(p + 10, 0, littleEndian);
  p += 12;
  // Next IFD offset = 0
  view.setUint32(p, 0, littleEndian);
  return buf;
}

test('identity adjustments preserve RGBA pixels exactly including alpha', () => {
  const input = new Uint8ClampedArray([12, 128, 240, 180, 0, 255, 64, 255]);
  const copy = new Uint8ClampedArray(input);
  applyPixelAdjustments(input, DEFAULT_ADJUSTMENTS);
  assert.deepEqual(input, copy);
  assert.equal(isDefaultAdjustments({ ...DEFAULT_ADJUSTMENTS }), true);
  assert.equal(isDefaultAdjustments({ ...DEFAULT_ADJUSTMENTS, brightness: 1 }), false);
});

test('brightness shifts RGB channels and clamps strictly to [0, 255]', () => {
  const px = new Uint8ClampedArray([20, 220, 250, 200]);
  applyPixelAdjustments(px, { brightness: 40, contrast: 0, saturation: 0, warmth: 0 });
  assert.deepEqual(Array.from(px), [60, 255, 255, 200]);

  const dark = new Uint8ClampedArray([10, 100, 200, 123]);
  applyPixelAdjustments(dark, { brightness: -50, contrast: 0, saturation: 0, warmth: 0 });
  assert.deepEqual(Array.from(dark), [0, 50, 150, 123]);
});

test('contrast expands around 128 when positive and flattens when negative', () => {
  const high = new Uint8ClampedArray([100, 160, 128, 255]);
  applyPixelAdjustments(high, { brightness: 0, contrast: 50, saturation: 0, warmth: 0 });
  assert.ok(high[0] < 100);
  assert.ok(high[1] > 160);
  assert.equal(high[2], 128);
  assert.equal(high[3], 255);

  const low = new Uint8ClampedArray([20, 240, 128, 255]);
  applyPixelAdjustments(low, { brightness: 0, contrast: -50, saturation: 0, warmth: 0 });
  assert.ok(low[0] > 20);
  assert.ok(low[1] < 240);
  assert.equal(low[2], 128);
});

test('saturation -100 converts to grayscale and +100 boosts chroma', () => {
  const gray = new Uint8ClampedArray([200, 100, 50, 255]);
  applyPixelAdjustments(gray, { brightness: 0, contrast: 0, saturation: -100, warmth: 0 });
  assert.equal(gray[0], gray[1]);
  assert.equal(gray[1], gray[2]);
  assert.equal(gray[3], 255);

  const vivid = new Uint8ClampedArray([180, 120, 100, 255]);
  applyPixelAdjustments(vivid, { brightness: 0, contrast: 0, saturation: 100, warmth: 0 });
  assert.ok(vivid[0] - vivid[2] > 180 - 100);
});

test('warmth raises red and lowers blue when positive, opposite when negative', () => {
  const warm = new Uint8ClampedArray([120, 120, 120, 255]);
  applyPixelAdjustments(warm, { brightness: 0, contrast: 0, saturation: 0, warmth: 60 });
  assert.ok(warm[0] > 120);
  assert.ok(warm[2] < 120);

  const cool = new Uint8ClampedArray([120, 120, 120, 255]);
  applyPixelAdjustments(cool, { brightness: 0, contrast: 0, saturation: 0, warmth: -60 });
  assert.ok(cool[0] < 120);
  assert.ok(cool[2] > 120);
});

test('clamp helpers enforce safe bounds', () => {
  assert.equal(clampByte(-12), 0);
  assert.equal(clampByte(300), 255);
  assert.equal(clampByte(127.6), 128);
  assert.equal(clampAdjustment(200), 100);
  assert.equal(clampAdjustment(-150), -100);
  assert.equal(clampAdjustment(Number.NaN), 0);
});

test('rotateRight and getRotatedDimensions handle 0/90/180/270 correctly', () => {
  assert.equal(rotateRight(0), 90);
  assert.equal(rotateRight(90), 180);
  assert.equal(rotateRight(180), 270);
  assert.equal(rotateRight(270), 0);

  assert.deepEqual(getRotatedDimensions(1200, 800, 0), { width: 1200, height: 800 });
  assert.deepEqual(getRotatedDimensions(1200, 800, 90), { width: 800, height: 1200 });
  assert.deepEqual(getRotatedDimensions(1200, 800, 180), { width: 1200, height: 800 });
  assert.deepEqual(getRotatedDimensions(1200, 800, 270), { width: 800, height: 1200 });
});

test('computeCropRect centers 1:1, 4:5, and 9:16 crops accurately', () => {
  assert.deepEqual(computeCropRect(1000, 800, 'original'), {
    x: 0,
    y: 0,
    width: 1000,
    height: 800,
  });

  assert.deepEqual(computeCropRect(1000, 600, '1:1'), {
    x: 200,
    y: 0,
    width: 600,
    height: 600,
  });

  const crop45 = computeCropRect(1000, 1000, '4:5');
  assert.equal(crop45.width, 800);
  assert.equal(crop45.height, 1000);
  assert.equal(crop45.x, 100);
  assert.equal(crop45.y, 0);

  const crop916 = computeCropRect(1600, 1600, '9:16');
  assert.equal(crop916.height, 1600);
  assert.equal(crop916.width, 900);
  assert.equal(crop916.x, 350);
  assert.equal(crop916.y, 0);
});

test('computeSafeDimensions protects low-end phones without upscaling small photos', () => {
  const small = computeSafeDimensions(800, 600);
  assert.deepEqual(small, { width: 800, height: 600, wasDownscaled: false });

  const huge = computeSafeDimensions(8000, 6000);
  assert.equal(huge.wasDownscaled, true);
  assert.ok(Math.max(huge.width, huge.height) <= MAX_WORKING_DIMENSION);
  assert.ok(huge.width * huge.height <= MAX_WORKING_DIMENSION * MAX_WORKING_DIMENSION);
  assert.ok(Math.abs(huge.width / huge.height - 8000 / 6000) < 0.01);
});

test('parseJpegExifOrientation reads little-endian and big-endian tags safely', () => {
  for (const orientation of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const le = buildMinimalExifJpeg(orientation, true);
    assert.deepEqual(parseJpegExifOrientation(le), { orientation, hasExif: true });

    const be = buildMinimalExifJpeg(orientation, false);
    assert.deepEqual(parseJpegExifOrientation(be), { orientation, hasExif: true });

    assert.equal(getOrientationSwap(orientation), orientation >= 5 && orientation <= 8);
  }

  // Non-JPEG & truncated buffers never throw
  assert.deepEqual(parseJpegExifOrientation(new Uint8Array([0x89, 0x50, 0x4e, 0x47])), {
    orientation: 1,
    hasExif: false,
  });
  assert.deepEqual(parseJpegExifOrientation(new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0x00])), {
    orientation: 1,
    hasExif: false,
  });
});

test('save helpers sanitize filenames and report honest error when no save API exists in Node', async () => {
  assert.equal(sanitizeFilename('../../my photo?.png', 'jpg'), 'my_photo.jpg');
  assert.equal(sanitizeFilename('عکس من.jpeg', 'jpg'), 'عکس_من.jpg');
  assert.equal(isNativeCapacitorRuntime(), false);

  const blob = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/jpeg' });
  const res = await saveOrSharePhoto(blob, { filename: 'test.jpg' });
  assert.equal(res.ok, false);
  assert.equal(res.method, 'none');
  assert.equal(res.error, 'NO_SAVE_MECHANISM_AVAILABLE');
});
