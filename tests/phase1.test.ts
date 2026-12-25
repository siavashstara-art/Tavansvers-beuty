import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import {
  ACCESSORY_CATEGORIES,
  CLOTHING_CATEGORIES,
  ENGINE_REGISTRY,
  FEATURE_REGISTRY,
  IMPLEMENTATION_ROADMAP,
  MORPH_EXAMPLE_REGIONS,
  MORPH_RULES,
  PERMANENT_DOC_FILES,
  PRIVACY_CHECKPOINTS,
  PROFESSIONAL_WORKSPACES,
} from '../src/core/registry/index.ts';
import { ENGINE_MODULES } from '../src/core/modules/index.ts';
import {
  ALLOWED_FEATURE_STATUSES,
  EngineNotImplementedError,
  createNeutralMorphControl,
  updateMorphRegionIndependently,
  type MorphDocument,
} from '../src/core/types/index.ts';
import {
  AIProviderRegistry,
  ProviderNotConnectedError,
  assertStorageZoneIsolation,
  buildIsolatedStoragePath,
  createUnconnectedProviderSlot,
} from '../src/core/adapters/index.ts';
import { defaultLocaleRegistry, LocaleRegistry } from '../src/core/i18n/index.ts';
import { enDictionary } from '../src/core/i18n/locales/en.ts';
import { faDictionary } from '../src/core/i18n/locales/fa.ts';
import {
  DualModeExecutor,
  LocalResourceGuard,
  type DualModeEngine,
} from '../src/core/runtime/dual-mode.ts';

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectKeys(v as Record<string, unknown>, full));
    } else {
      keys.push(full);
    }
  }
  return keys.sort();
}

test('all 19 required core engines are registered with unique IDs and module contracts', () => {
  assert.equal(ENGINE_REGISTRY.length, 19);
  const ids = new Set(ENGINE_REGISTRY.map((e) => e.id));
  assert.equal(ids.size, 19);

  for (const engine of ENGINE_REGISTRY) {
    assert.ok(ALLOWED_FEATURE_STATUSES.includes(engine.status), `Invalid status on ${engine.id}`);
    assert.ok(engine.modulePath.startsWith('src/core/modules/'), `Invalid modulePath on ${engine.id}`);
    assert.ok(ENGINE_MODULES[engine.id], `Missing module contract for ${engine.id}`);
    assert.equal(ENGINE_MODULES[engine.id].isRuntimeConnected, false);
  }
});

test('every scaffolded engine module rejects execution honestly with ENGINE_NOT_IMPLEMENTED', async () => {
  for (const engine of ENGINE_REGISTRY) {
    const mod = ENGINE_MODULES[engine.id];
    await assert.rejects(
      () => mod.execute({ sample: true }),
      (err: unknown) => {
        assert.ok(err instanceof EngineNotImplementedError);
        assert.equal(err.code, 'ENGINE_NOT_IMPLEMENTED');
        assert.equal(err.engineId, engine.id);
        return true;
      },
    );
  }
});

test('internal avatar production engine is strictly separated from user entertainment builder', () => {
  const internal = ENGINE_REGISTRY.find((e) => e.id === 'avatar-production');
  const userFacing = ENGINE_REGISTRY.find((e) => e.id === 'user-avatar-customization');
  assert.ok(internal && userFacing);
  assert.equal(internal.internalAdminOnly, true);
  assert.equal(userFacing.internalAdminOnly, false);
});

test('feature registry preserves honesty rules and covers every SCRIPT 01 domain', () => {
  const requiredCategories = [
    'platform-foundation',
    'core-engines',
    'internal-avatar-production',
    'dream-avatar',
    'continuous-morph',
    'photo-video-pipeline',
    'fashion-accessories',
    'privacy-protection',
    'professional-workspaces',
    'security-governance',
    'documentation-testing',
  ];

  const seenCategories = new Set(FEATURE_REGISTRY.map((f) => f.category));
  for (const cat of requiredCategories) {
    assert.ok(seenCategories.has(cat as never), `Missing feature category: ${cat}`);
  }

  for (const f of FEATURE_REGISTRY) {
    assert.ok(ALLOWED_FEATURE_STATUSES.includes(f.status));
    assert.notEqual(f.status, 'CONNECTED', `Phase 1 cannot claim CONNECTED on ${f.id}`);
    assert.notEqual(f.status, 'PRODUCTION_READY', `Phase 1 cannot claim PRODUCTION_READY on ${f.id}`);
    if (f.status === 'IMPLEMENTED' || f.status === 'TESTED') {
      assert.ok(f.evidence && f.evidence.length > 5, `Feature ${f.id} requires evidence`);
    }
  }
});

test('specs registries include morph rules A-J, 9 clothing, 9 accessories, 4 privacy gates, 7 workspaces, 7 phases', () => {
  assert.deepEqual(
    MORPH_RULES.map((r) => r.code),
    ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'],
  );
  assert.equal(MORPH_EXAMPLE_REGIONS.length, 10);
  assert.equal(CLOTHING_CATEGORIES.length, 9);
  assert.equal(ACCESSORY_CATEGORIES.length, 9);
  assert.equal(PRIVACY_CHECKPOINTS.length, 4);
  assert.equal(PROFESSIONAL_WORKSPACES.length, 7);
  assert.equal(IMPLEMENTATION_ROADMAP.length, 7);

  const clinic = PROFESSIONAL_WORKSPACES.find((w) => w.id === 'beauty-clinic');
  assert.ok(clinic);
  assert.equal(clinic.requiresVisualSimulationDisclaimer, true);
  assert.ok(clinic.disclaimerText?.en.toLowerCase().includes('not a guaranteed medical'));
});

test('continuous morph updates selected region independently while preserving framing & rules', () => {
  const initial: MorphDocument = {
    documentId: 'doc-1',
    mediaAssetId: 'asset-1',
    lockGlobalFraming: true,
    claimsPhysicalMeasurements: false,
    regions: {
      waist: createNeutralMorphControl('waist'),
      lips: createNeutralMorphControl('lips'),
    },
    versionNumber: 1,
    canUndo: false,
    canRedo: false,
  };

  const updated = updateMorphRegionIndependently(initial, 'waist', {
    proportionalScale: 0.85,
  });

  assert.equal(updated.regions.waist?.proportionalScale, 0.85);
  assert.equal(updated.regions.waist?.shapeDelta, 0);
  assert.equal(updated.regions.lips?.proportionalScale, 1.0);
  assert.equal(updated.lockGlobalFraming, true);
  assert.equal(updated.claimsPhysicalMeasurements, false);
  assert.equal(updated.versionNumber, 2);
  assert.equal(updated.canUndo, true);
});

test('AI provider registry prohibits hard-coded single vendors and mock AI outputs', async () => {
  const registry = new AIProviderRegistry();
  registry.register(
    createUnconnectedProviderSlot('slot-a', 'Provider Slot A', ['image-generation', 'image-inpainting']),
  );
  registry.register(
    createUnconnectedProviderSlot('slot-b', 'Provider Slot B', ['video-generation']),
  );

  assert.equal(registry.list().length, 2);
  assert.equal(registry.findByCapability('video-generation').length, 1);

  await assert.rejects(
    () => registry.invoke('slot-a', 'image-generation', { prompt: 'test' }),
    (err: unknown) => {
      assert.ok(err instanceof ProviderNotConnectedError);
      assert.equal(err.code, 'PROVIDER_NOT_CONNECTED');
      return true;
    },
  );
});

test('storage isolation strictly separates private originals from anonymized exports', () => {
  const privatePath = buildIsolatedStoragePath('private-originals', 'user_1', 'photo.jpg');
  const exportPath = buildIsolatedStoragePath('anonymized-exports', 'user_1', 'photo.jpg');

  assert.ok(privatePath.startsWith('private-originals/user_1/'));
  assert.ok(exportPath.startsWith('anonymized-exports/user_1/'));

  assert.doesNotThrow(() =>
    assertStorageZoneIsolation({
      zone: 'private-originals',
      objectPath: privatePath,
      metadataStripped: false,
      ownerUserId: 'user_1',
    }),
  );

  assert.throws(() =>
    assertStorageZoneIsolation({
      zone: 'anonymized-exports',
      objectPath: exportPath,
      metadataStripped: false,
      ownerUserId: 'user_1',
    }),
  );

  assert.throws(() =>
    assertStorageZoneIsolation({
      zone: 'anonymized-exports',
      objectPath: privatePath,
      metadataStripped: true,
      ownerUserId: 'user_1',
    }),
  );
});

test('localization registry maintains en/fa key parity and supports additional languages', () => {
  const enKeys = collectKeys(enDictionary as unknown as Record<string, unknown>);
  const faKeys = collectKeys(faDictionary as unknown as Record<string, unknown>);
  assert.deepEqual(enKeys, faKeys);

  assert.equal(defaultLocaleRegistry.get('en')?.direction, 'ltr');
  assert.equal(defaultLocaleRegistry.get('fa')?.direction, 'rtl');

  const extensible = new LocaleRegistry();
  extensible.register({
    code: 'ar',
    nativeName: 'العربية',
    direction: 'rtl',
    dictionary: enDictionary,
  });
  assert.equal(extensible.get('ar')?.direction, 'rtl');
});

test('all 14 permanent docs, capacitor config, and valid PNG PWA icons exist', () => {
  const root = process.cwd();
  assert.equal(PERMANENT_DOC_FILES.length, 14);

  for (const docFile of PERMANENT_DOC_FILES) {
    const fullPath = path.join(root, docFile);
    assert.ok(fs.existsSync(fullPath), `Missing documentation file: ${docFile}`);
    const content = fs.readFileSync(fullPath, 'utf8');
    assert.ok(content.trim().length > 100, `Documentation file is unexpectedly short: ${docFile}`);
  }

  assert.ok(fs.existsSync(path.join(root, 'capacitor.config.ts')));

  const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  for (const iconFile of [
    'public/pwa-192x192.png',
    'public/pwa-512x512.png',
    'public/pwa-maskable-512x512.png',
    'public/apple-touch-icon.png',
  ]) {
    const fullPath = path.join(root, iconFile);
    assert.ok(fs.existsSync(fullPath), `Missing PNG icon: ${iconFile}`);
    const buf = fs.readFileSync(fullPath);
    assert.deepEqual(buf.subarray(0, 8), pngSignature, `Invalid PNG header: ${iconFile}`);
  }
});

test('TypeScript Dual-Mode Core mirrors local-first RAM-aware execution and GPU escalation', async () => {
  const rm = new LocalResourceGuard(2048);
  assert.equal(rm.canRun(512, 100), true);
  assert.equal(rm.canRun(50, 100), false);
  assert.equal(rm.canRun(8192, 4096), false);

  const echoEngine: DualModeEngine<{ hello: string }, { echo: { hello: string } }> = {
    capabilities: () => ({
      name: 'echo',
      supportsLocal: true,
      supportsRemote: false,
      minRamMbLocal: 1,
      requiresGpu: false,
    }),
    runLocal: async (data) => ({ echo: data }),
  };

  const gpuOnlyEngine: DualModeEngine<{ frame: number }, { remoteFrame: number }> = {
    capabilities: () => ({
      name: 'gpu-only',
      supportsLocal: false,
      supportsRemote: true,
      minRamMbLocal: 4096,
      requiresGpu: true,
    }),
    runLocal: async () => {
      throw new Error('local unsupported');
    },
    runRemote: async (data) => ({ remoteFrame: data.frame }),
  };

  const autoLocal = new DualModeExecutor(
    { mode: 'auto', gpuServerUrl: '', gpuTimeoutSec: 120, maxRamMbLocal: 2048, preferCpu: true },
    1024,
    rm,
  );
  const localRes = await autoLocal.run(echoEngine, { hello: 'world' });
  assert.equal(localRes.success, true);
  assert.equal(localRes.modeUsed, 'mobile');
  assert.equal(localRes.payload?.echo.hello, 'world');

  const noGpuRes = await autoLocal.run(gpuOnlyEngine, { frame: 1 });
  assert.equal(noGpuRes.success, false);
  assert.ok(noGpuRes.error?.includes('no GPU server'));

  const autoGpu = new DualModeExecutor(
    { mode: 'auto', gpuServerUrl: 'https://gpu.internal.local', gpuTimeoutSec: 120, maxRamMbLocal: 2048, preferCpu: true },
    256,
    rm,
  );
  const gpuRes = await autoGpu.run(gpuOnlyEngine, { frame: 7 });
  assert.equal(gpuRes.success, true);
  assert.equal(gpuRes.modeUsed, 'gpu');
  assert.equal(gpuRes.payload?.remoteFrame, 7);
});
