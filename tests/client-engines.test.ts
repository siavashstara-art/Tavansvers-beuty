import test from 'node:test';
import assert from 'node:assert';
import {
  ApiSdk,
  ClientRouter,
  ClientPrivacyProtection,
} from '../src/core/runtime/client-engines.ts';
import { STUDIO_PRESETS, computeCardLayout } from '../src/core/runtime/before-after.ts';

test('ClientRouter correctly classifies Roadmap v2 engines (A, B, C)', () => {
  assert.strictEqual(ClientRouter.pick('photo-transformation', { gpu: true }), 'client');
  assert.strictEqual(ClientRouter.pick('privacy-protection', { gpu: true }), 'client');
  assert.strictEqual(ClientRouter.pick('media-library', { gpu: true }), 'client');
  assert.strictEqual(ClientRouter.pick('api-sdk', { gpu: true }), 'client');

  assert.strictEqual(ClientRouter.pick('beauty-makeup', { gpu: false }), 'local');
  assert.strictEqual(ClientRouter.pick('skin-transformation', { gpu: false }), 'local');

  assert.strictEqual(ClientRouter.pick('ai-generation', { gpu: true }), 'cloud');
  assert.strictEqual(ClientRouter.pick('ai-generation', { gpu: false }), 'local');
});

test('ClientRouter.pickEffective enforces strict privacy cloud blocking', () => {
  const blocked = ClientRouter.pickEffective('ai-generation', { gpu: true }, true);
  assert.strictEqual(blocked.rawMode, 'cloud');
  assert.strictEqual(blocked.effectiveMode, 'local');
  assert.strictEqual(blocked.cloudBlocked, true);

  const allowed = ClientRouter.pickEffective('ai-generation', { gpu: true }, false);
  assert.strictEqual(allowed.effectiveMode, 'cloud');
  assert.strictEqual(allowed.cloudBlocked, false);
});

test('ClientPrivacyProtection produces valid SHA-256 hash via WebCrypto', async () => {
  const hash = await ClientPrivacyProtection.hashData('tavanaverse-test');
  assert.strictEqual(typeof hash, 'string');
  assert.strictEqual(hash.length, 64);
});

test('ApiSdk rejects unsafe URL schemes', async () => {
  await assert.rejects(() => ApiSdk.checkHealth('javascript:alert(1)'), /Only http:\/\/ and https:\/\//);
  await assert.rejects(() => ApiSdk.call('file:///etc/passwd', 'api-sdk', {}), /Only http:\/\/ and https:\/\//);
});

test('Clinic/Salon studio presets include clinic-ready with EXIF stripping', () => {
  const clinic = STUDIO_PRESETS.find((p) => p.id === 'clinic-ready');
  assert.ok(clinic);
  assert.strictEqual(clinic.stripExif, true);
  assert.strictEqual(clinic.showGrid, true);
});

test('computeCardLayout produces symmetrical panels fitting within card bounds', () => {
  const layout = computeCardLayout(1200, 800);
  assert.strictEqual(layout.width, 1200);
  assert.strictEqual(layout.height, 800);
  assert.strictEqual(layout.panelWidth, (1200 - 60) / 2);
  assert.ok(layout.panelHeight > 400);
  assert.strictEqual(layout.beforeLeft + layout.panelWidth < layout.afterLeft, true);
  assert.strictEqual(layout.afterLeft + layout.panelWidth < 1200, true);
});

