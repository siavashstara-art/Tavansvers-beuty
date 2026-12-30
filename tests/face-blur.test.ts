import assert from 'node:assert/strict';
import test from 'node:test';

import {
  boxBlurImageData,
  clampPrivacyRegion,
  createPrivacyRegion,
  hitTestPrivacyRegion,
  pixelateImageData,
  regionToPixelBounds,
} from '../src/core/photo/blur.ts';

test('privacy regions clamp safely and convert normalized coords to pixel bounds', () => {
  const region = clampPrivacyRegion({
    id: 'r1',
    cx: 1.5,
    cy: -0.2,
    rx: 0.001,
    ry: 2,
    mode: 'blur',
    shape: 'ellipse',
    intensity: 250,
  });

  assert.equal(region.cx, 1);
  assert.equal(region.cy, 0);
  assert.equal(region.rx, 0.03);
  assert.equal(region.ry, 0.5);
  assert.equal(region.intensity, 100);

  const bounds = regionToPixelBounds(
    { id: 'r2', cx: 0.5, cy: 0.5, rx: 0.25, ry: 0.25, mode: 'blur', shape: 'ellipse', intensity: 50 },
    1000,
    800,
  );
  assert.deepEqual(bounds, { x: 250, y: 200, width: 500, height: 400 });
});

test('hitTestPrivacyRegion supports both ellipse and rect shapes', () => {
  const ellipse = createPrivacyRegion(0.5, 0.5, { rx: 0.2, ry: 0.2, shape: 'ellipse' });
  assert.equal(hitTestPrivacyRegion(ellipse, 0.5, 0.5), true);
  assert.equal(hitTestPrivacyRegion(ellipse, 0.9, 0.9), false);

  const rect = createPrivacyRegion(0.5, 0.5, { rx: 0.2, ry: 0.2, shape: 'rect' });
  assert.equal(hitTestPrivacyRegion(rect, 0.69, 0.69), true);
  assert.equal(hitTestPrivacyRegion(rect, 0.1, 0.1), false);
});

test('pixelateImageData averages each block uniformly and preserves alpha', () => {
  // 2x2 image: [0,0,0,200], [100,200,50,200], [100,200,50,200], [200,200,150,200]
  const data = new Uint8ClampedArray([
    0, 0, 0, 200,
    100, 200, 50, 200,
    100, 200, 50, 200,
    200, 200, 150, 200,
  ]);
  pixelateImageData(data, 2, 2, 2);
  assert.deepEqual(Array.from(data), [
    100, 150, 63, 200,
    100, 150, 63, 200,
    100, 150, 63, 200,
    100, 150, 63, 200,
  ]);
});

test('boxBlurImageData softens sharp high-contrast edges and preserves alpha', () => {
  const w = 6;
  const h = 6;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const v = x < 3 ? 0 : 255;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
  }
  boxBlurImageData(data, w, h, 2);
  const leftEdge = data[(2 * w + 2) * 4];
  const rightEdge = data[(2 * w + 3) * 4];
  assert.ok(leftEdge > 0 && leftEdge < 255);
  assert.ok(rightEdge > 0 && rightEdge < 255);
  assert.equal(data[(2 * w + 2) * 4 + 3], 255);
});
