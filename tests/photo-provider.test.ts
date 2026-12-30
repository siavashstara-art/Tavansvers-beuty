import assert from 'node:assert/strict';
import test from 'node:test';

import {
  EngineError,
  assertConsentGranted,
  base64ToImageBlob,
  validateServerBaseUrl,
} from '../src/core/engines/provider.ts';
import {
  PhotoLocalProvider,
  PhotoServerProvider,
  createPhotoEnginePair,
} from '../src/core/photo/provider.ts';

test('validateServerBaseUrl enforces http(s), strips trailing slashes, and rejects secrets in URL', () => {
  assert.equal(
    validateServerBaseUrl('https://gpu.example.com///'),
    'https://gpu.example.com',
  );
  assert.equal(
    validateServerBaseUrl('http://localhost:8080/api/'),
    'http://localhost:8080/api',
  );

  assert.throws(
    () => validateServerBaseUrl(''),
    (err: unknown) =>
      err instanceof EngineError &&
      err.code === 'SERVER_NOT_CONFIGURED' &&
      err.fallbackSuggested === true,
  );
  assert.throws(
    () => validateServerBaseUrl('javascript:alert(1)'),
    (err: unknown) =>
      err instanceof EngineError &&
      err.code === 'INVALID_SERVER_URL' &&
      err.fallbackSuggested === true,
  );
  assert.throws(
    () => validateServerBaseUrl('https://user:secret@gpu.example.com'),
    (err: unknown) =>
      err instanceof EngineError && err.code === 'INVALID_SERVER_URL',
  );
});

test('assertConsentGranted strictly blocks unconsented uploads and wrong engine scopes', () => {
  assert.throws(
    () => assertConsentGranted(undefined, 'photo'),
    (err: unknown) => err instanceof EngineError && err.code === 'CONSENT_REQUIRED',
  );
  assert.throws(
    () => assertConsentGranted({ granted: false, scope: 'photo' }, 'photo'),
    (err: unknown) => err instanceof EngineError && err.code === 'CONSENT_REQUIRED',
  );
  assert.throws(
    () => assertConsentGranted({ granted: true, scope: 'hair' }, 'photo'),
    (err: unknown) => err instanceof EngineError && err.code === 'CONSENT_REQUIRED',
  );

  // Valid consent passes cleanly
  assert.doesNotThrow(() =>
    assertConsentGranted({ granted: true, scope: 'photo' }, 'photo'),
  );
});

test('PhotoLocalProvider reports honest Node health and rejects run without Canvas', async () => {
  const pair = createPhotoEnginePair({ baseUrl: '' });
  const localHealth = await pair.local.checkHealth();
  assert.equal(localHealth.mode, 'local');
  assert.equal(localHealth.available, false); // No DOM in Node

  await assert.rejects(
    () =>
      pair.local.run({
        image: new Blob([new Uint8Array([1, 2, 3])], { type: 'image/jpeg' }),
        options: {},
      }),
    (err: unknown) =>
      err instanceof EngineError && err.code === 'LOCAL_RUNTIME_UNAVAILABLE',
  );
});

test('PhotoServerProvider reports unconfigured honestly and suggests offline fallback', async () => {
  const server = new PhotoServerProvider({ baseUrl: '' });
  assert.equal(server.isConfigured(), false);

  const health = await server.checkHealth();
  assert.equal(health.available, false);
  assert.equal(health.mode, 'server');

  await assert.rejects(
    () =>
      server.run({
        image: new Blob([new Uint8Array([1, 2, 3])], { type: 'image/jpeg' }),
        options: { task: 'enhance' },
        consent: { granted: true, scope: 'photo' },
      }),
    (err: unknown) =>
      err instanceof EngineError &&
      err.code === 'SERVER_NOT_CONFIGURED' &&
      err.fallbackSuggested === true,
  );
});

test('PhotoServerProvider blocks network upload when customer consent is missing', async () => {
  let called = false;
  const server = new PhotoServerProvider({
    baseUrl: 'https://gpu.example.com',
    fetchImpl: (async () => {
      called = true;
      return new Response('{}', { status: 200 });
    }) as typeof fetch,
  });

  await assert.rejects(
    () =>
      server.run({
        image: new Blob([new Uint8Array([1, 2, 3])], { type: 'image/jpeg' }),
        options: { task: 'remove-bg' },
      }),
    (err: unknown) => err instanceof EngineError && err.code === 'CONSENT_REQUIRED',
  );
  assert.equal(called, false);
});

test('PhotoServerProvider polls queued GPU job to completion and sends cleanup DELETE', async () => {
  const calls: string[] = [];
  let pollCount = 0;
  const samplePngBase64 = btoa('FAKEPNGDATA');

  const fakeFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? 'GET';
    calls.push(`${method} ${url}`);

    if (method === 'POST' && url.endsWith('/api/v1/jobs/photo')) {
      return new Response(
        JSON.stringify({ job_id: 'abc123', status: 'queued', queue_position: 1 }),
        { status: 202, headers: { 'Content-Type': 'application/json' } },
      );
    }
    if (method === 'GET' && url.endsWith('/api/v1/jobs/abc123')) {
      pollCount += 1;
      if (pollCount === 1) {
        return new Response(JSON.stringify({ status: 'processing' }), { status: 200 });
      }
      return new Response(
        JSON.stringify({
          status: 'done',
          mime_type: 'image/png',
          image_b64: samplePngBase64,
          source_deleted: true,
        }),
        { status: 200 },
      );
    }
    if (method === 'DELETE' && url.endsWith('/api/v1/jobs/abc123')) {
      return new Response(JSON.stringify({ deleted: true }), { status: 200 });
    }
    return new Response('{}', { status: 404 });
  }) as typeof fetch;

  const progressLog: string[] = [];
  const server = new PhotoServerProvider({
    baseUrl: 'https://gpu.example.com',
    fetchImpl: fakeFetch,
    pollIntervalMs: 5,
    timeoutMs: 2000,
  });

  const result = await server.run({
    image: new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], { type: 'image/jpeg' }),
    options: { task: 'remove-bg' },
    consent: { granted: true, grantedAtIso: '2026-12-29T00:00:00Z', scope: 'photo' },
    onProgress: (stage) => progressLog.push(stage),
  });

  assert.equal(result.provider, 'server');
  assert.equal(result.serverDeletedSource, true);
  assert.equal(result.output.type, 'image/png');
  assert.equal(await result.output.text(), 'FAKEPNGDATA');
  assert.deepEqual(progressLog, ['uploading', 'queued', 'processing', 'done']);
  assert.ok(calls.some((c) => c.startsWith('DELETE ')));
});

test('PhotoServerProvider surfaces honest GPU_MODEL_NOT_INSTALLED and SERVER_UNAVAILABLE errors', async () => {
  const downServer = new PhotoServerProvider({
    baseUrl: 'https://gpu.example.com',
    fetchImpl: (async () => {
      throw new TypeError('network down');
    }) as typeof fetch,
  });
  await assert.rejects(
    () =>
      downServer.run({
        image: new Blob([new Uint8Array([1, 2, 3])], { type: 'image/jpeg' }),
        options: { task: 'enhance' },
        consent: { granted: true, scope: 'photo' },
      }),
    (err: unknown) =>
      err instanceof EngineError &&
      err.code === 'SERVER_UNAVAILABLE' &&
      err.fallbackSuggested === true,
  );

  const missingModelServer = new PhotoServerProvider({
    baseUrl: 'https://gpu.example.com',
    pollIntervalMs: 5,
    fetchImpl: (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (init?.method === 'POST') {
        return new Response(JSON.stringify({ job_id: 'j1', status: 'queued' }), { status: 202 });
      }
      if (url.endsWith('/j1')) {
        return new Response(
          JSON.stringify({
            status: 'failed',
            error_code: 'GPU_MODEL_NOT_INSTALLED',
            error_message: 'Model missing',
          }),
          { status: 200 },
        );
      }
      return new Response('{}', { status: 404 });
    }) as typeof fetch,
  });

  await assert.rejects(
    () =>
      missingModelServer.run({
        image: new Blob([new Uint8Array([1, 2, 3])], { type: 'image/jpeg' }),
        options: { task: 'enhance' },
        consent: { granted: true, scope: 'photo' },
      }),
    (err: unknown) =>
      err instanceof EngineError &&
      err.code === 'GPU_MODEL_NOT_INSTALLED' &&
      err.fallbackSuggested === true,
  );
});

test('base64ToImageBlob rejects disallowed MIME types', () => {
  assert.throws(
    () => base64ToImageBlob(btoa('<svg></svg>'), 'image/svg+xml'),
    (err: unknown) => err instanceof EngineError && err.code === 'INVALID_RESPONSE',
  );
});
