/**
 * TAVANAverse Beauty — Photo Engine Dual-Provider API (LocalProvider + ServerProvider)
 *
 * Completely decoupled from React/UI so future engines (hair, makeup, video, virtual-tryon)
 * can follow the exact same pattern.
 *
 *   - PhotoLocalProvider  → offline: crop, rotate, brightness, contrast, saturation, warmth
 *   - PhotoServerProvider → FastAPI + GPU queue: enhance (بهبود کیفیت) & remove-bg (حذف پس‌زمینه)
 *
 * Zero API keys live inside this module or the Android APK. All server requests go
 * through the app's configured backend server URL (public URL only).
 */

import {
  DEFAULT_ADJUSTMENTS,
  canvasToExportBlob,
  decodeNormalizedPhoto,
  renderAdjustedPhoto,
  type PhotoAdjustments,
} from './adjust.ts';
import {
  EngineError,
  assertConsentGranted,
  base64ToImageBlob,
  validateServerBaseUrl,
  type EngineHealthStatus,
  type EngineProvider,
  type EngineRunRequest,
  type EngineRunResult,
} from '../engines/provider.ts';

export type PhotoServerTask = 'enhance' | 'remove-bg';

export interface PhotoLocalOptions {
  adjustments?: Partial<PhotoAdjustments>;
  outputMime?: 'image/jpeg' | 'image/png';
  quality?: number;
}

export interface PhotoServerOptions {
  task: PhotoServerTask;
  /** Optional scale multiplier for `enhance` (2 or 4). */
  scale?: 2 | 4;
}

export interface PhotoServerProviderConfig {
  /** Public base URL of the Python FastAPI server (e.g. https://gpu.example.com). No secrets! */
  baseUrl?: string;
  /** Optional custom fetch implementation for unit testing. */
  fetchImpl?: typeof fetch;
  /** Polling interval in ms when waiting for a queued GPU job. */
  pollIntervalMs?: number;
  /** Maximum total wait time for a GPU job before timing out. */
  timeoutMs?: number;
}

export interface PhotoServerHealthResponse {
  status?: string;
  gpu_available?: boolean;
  queue_depth?: number;
  photo_backends?: Record<string, boolean>;
}

interface PhotoJobCreateResponse {
  job_id?: string;
  status?: string;
  queue_position?: number;
}

interface PhotoJobStatusResponse {
  job_id?: string;
  status?: 'queued' | 'processing' | 'done' | 'failed';
  queue_position?: number;
  image_b64?: string;
  mime_type?: string;
  source_deleted?: boolean;
  error_code?: string;
  error_message?: string;
}

const DEFAULT_POLL_MS = 1000;
const DEFAULT_TIMEOUT_MS = 90_000;
const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;

function sleepWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new EngineError('CANCELLED', 'عملیات توسط کاربر لغو شد.', false));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new EngineError('CANCELLED', 'عملیات توسط کاربر لغو شد.', false));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function isAbortError(err: unknown): boolean {
  return err instanceof Error && err.name === 'AbortError';
}

/**
 * Offline Photo Provider — runs 100% on-device with Canvas 2D.
 * Zero network traffic, EXIF auto-orientation, low-end RAM guard, EXIF stripped on export.
 */
export class PhotoLocalProvider
  implements EngineProvider<PhotoLocalOptions, Blob>
{
  public readonly engineId = 'photo' as const;
  public readonly mode = 'local' as const;
  public readonly displayName = 'Photo Local Provider (Offline)';

  async checkHealth(): Promise<EngineHealthStatus> {
    const hasCanvas = typeof document !== 'undefined';
    return {
      available: hasCanvas,
      mode: 'local',
      gpuAvailable: false,
      queueDepth: 0,
      backends: {
        crop: hasCanvas,
        rotate: hasCanvas,
        brightness: hasCanvas,
        contrast: hasCanvas,
        saturation: hasCanvas,
        warmth: hasCanvas,
      },
      message: hasCanvas
        ? 'موتور عکس آفلاین آماده است.'
        : 'محیط Canvas برای اجرای محلی در دسترس نیست.',
    };
  }

  async run(
    request: EngineRunRequest<PhotoLocalOptions>,
  ): Promise<EngineRunResult<Blob>> {
    if (typeof document === 'undefined') {
      throw new EngineError(
        'LOCAL_RUNTIME_UNAVAILABLE',
        'پردازش آفلاین عکس نیازمند محیط مرورگر یا WebView است.',
        false,
      );
    }
    if (!request.image || request.image.size === 0) {
      throw new EngineError('INVALID_INPUT', 'فایل عکس معتبر نیست.', false);
    }

    const startedAt = Date.now();
    const decoded = await decodeNormalizedPhoto(request.image);
    let outputCanvas: HTMLCanvasElement | null = null;
    try {
      const merged: PhotoAdjustments = {
        ...DEFAULT_ADJUSTMENTS,
        ...(request.options.adjustments ?? {}),
      };
      outputCanvas = renderAdjustedPhoto(decoded.sourceCanvas, merged);
      const mime = request.options.outputMime ?? 'image/jpeg';
      const quality = request.options.quality ?? 0.92;
      const blob = await canvasToExportBlob(outputCanvas, mime, quality);
      return {
        output: blob,
        provider: 'local',
        elapsedMs: Date.now() - startedAt,
        message: 'تغییرات عکس به‌صورت آفلاین انجام شد (بدون ارسال به سرور).',
      };
    } finally {
      if (outputCanvas) {
        outputCanvas.width = 0;
        outputCanvas.height = 0;
      }
      decoded.dispose();
    }
  }
}

/**
 * Server + GPU Photo Provider — communicates with Python FastAPI job queue.
 * - Never embeds vendor API keys or secrets inside the client/APK.
 * - Enforces explicit customer consent before uploading any photo.
 * - Suggests offline mode whenever server is unconfigured or unreachable.
 */
export class PhotoServerProvider
  implements EngineProvider<PhotoServerOptions, Blob>
{
  public readonly engineId = 'photo' as const;
  public readonly mode = 'server' as const;
  public readonly displayName = 'Photo Server Provider (FastAPI + GPU)';

  private readonly rawBaseUrl: string;
  private readonly fetchImpl: typeof fetch;
  private readonly pollIntervalMs: number;
  private readonly timeoutMs: number;

  constructor(config: PhotoServerProviderConfig = {}) {
    const envUrl =
      typeof import.meta !== 'undefined' && import.meta.env
        ? ((import.meta.env.VITE_PHOTO_SERVER_URL as string | undefined) ||
            (import.meta.env.VITE_API_BASE_URL as string | undefined) ||
            '')
        : '';
    this.rawBaseUrl = (config.baseUrl ?? envUrl).trim();
    this.fetchImpl = config.fetchImpl ?? ((...args) => fetch(...args));
    this.pollIntervalMs = config.pollIntervalMs ?? DEFAULT_POLL_MS;
    this.timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  }

  public isConfigured(): boolean {
    return this.rawBaseUrl.length > 0;
  }

  async checkHealth(signal?: AbortSignal): Promise<EngineHealthStatus> {
    let baseUrl: string;
    try {
      baseUrl = validateServerBaseUrl(this.rawBaseUrl);
    } catch (err) {
      return {
        available: false,
        mode: 'server',
        gpuAvailable: false,
        message:
          err instanceof Error
            ? err.message
            : 'سرور پردازش عکس تنظیم نشده است. می‌توانید از نسخه آفلاین استفاده کنید.',
      };
    }

    try {
      const resp = await this.fetchImpl(`${baseUrl}/health`, {
        method: 'GET',
        signal,
      });
      if (!resp.ok) {
        return {
          available: false,
          mode: 'server',
          message: `سرور در دسترس نیست (کد ${resp.status}). می‌توانید از نسخه آفلاین استفاده کنید.`,
        };
      }
      const data = (await resp.json()) as PhotoServerHealthResponse;
      return {
        available: data.status === 'ok',
        mode: 'server',
        gpuAvailable: Boolean(data.gpu_available),
        queueDepth: typeof data.queue_depth === 'number' ? data.queue_depth : undefined,
        backends: data.photo_backends,
        message:
          data.status === 'ok'
            ? data.gpu_available
              ? 'سرور GPU متصل است.'
              : 'سرور متصل است اما GPU فعال گزارش نشده است.'
            : 'سرور آماده نیست؛ می‌توانید از نسخه آفلاین استفاده کنید.',
      };
    } catch (err) {
      if (isAbortError(err)) {
        return {
          available: false,
          mode: 'server',
          message: 'بررسی اتصال سرور لغو شد.',
        };
      }
      return {
        available: false,
        mode: 'server',
        gpuAvailable: false,
        message: 'اتصال به سرور ممکن نشد. اینترنت را بررسی کنید یا از نسخه آفلاین استفاده کنید.',
      };
    }
  }

  async run(
    request: EngineRunRequest<PhotoServerOptions>,
  ): Promise<EngineRunResult<Blob>> {
    // 1. Validate customer consent BEFORE any network call or encoding
    assertConsentGranted(request.consent, 'photo');

    // 2. Validate server base URL (fails clearly if unconfigured)
    const baseUrl = validateServerBaseUrl(this.rawBaseUrl);

    // 3. Validate image size and type locally before sending
    if (!request.image || request.image.size === 0) {
      throw new EngineError('INVALID_INPUT', 'فایل عکس معتبر نیست.', false);
    }
    if (request.image.size > MAX_UPLOAD_BYTES) {
      throw new EngineError(
        'INVALID_INPUT',
        'حجم عکس بیش از ۱۲ مگابایت است. ابتدا آن را با ویرایشگر آفلاین کوچک کنید.',
        true,
      );
    }

    const startedAt = Date.now();
    request.onProgress?.('uploading');

    const form = new FormData();
    form.append('file', request.image, 'photo.jpg');
    form.append('task', request.options.task);
    form.append('consent_granted', 'true');
    if (request.consent?.grantedAtIso) {
      form.append('consent_at', request.consent.grantedAtIso);
    }
    if (request.options.task === 'enhance' && request.options.scale) {
      form.append('scale', String(request.options.scale));
    }

    let createResp: Response;
    try {
      createResp = await this.fetchImpl(`${baseUrl}/api/v1/jobs/photo`, {
        method: 'POST',
        body: form,
        signal: request.signal,
      });
    } catch (err) {
      if (isAbortError(err)) {
        throw new EngineError('CANCELLED', 'ارسال عکس به سرور لغو شد.', false);
      }
      throw new EngineError(
        'SERVER_UNAVAILABLE',
        'سرور پردازش عکس در دسترس نیست. لطفاً از نسخه آفلاین استفاده کنید.',
        true,
      );
    }

    if (createResp.status === 401 || createResp.status === 403) {
      throw new EngineError(
        'SERVER_UNAUTHORIZED',
        'دسترسی به سرور پردازش عکس مجاز نبود (اعتبارسنجی سمت سرور). می‌توانید از نسخه آفلاین استفاده کنید.',
        true,
      );
    }
    if (!createResp.ok) {
      let detail = '';
      try {
        const errBody = (await createResp.json()) as { detail?: string; error_message?: string };
        detail = errBody.error_message || errBody.detail || '';
      } catch {
        // ignore JSON parse error
      }
      throw new EngineError(
        createResp.status >= 500 ? 'SERVER_UNAVAILABLE' : 'JOB_FAILED',
        detail ||
          `سرور درخواست را نپذیرفت (کد ${createResp.status}). می‌توانید از نسخه آفلاین استفاده کنید.`,
        true,
      );
    }

    const created = (await createResp.json()) as PhotoJobCreateResponse;
    if (!created.job_id || typeof created.job_id !== 'string') {
      throw new EngineError(
        'INVALID_RESPONSE',
        'پاسخ سرور شناسه صف کار (job_id) را نداشت.',
        true,
      );
    }

    const jobUrl = `${baseUrl}/api/v1/jobs/${encodeURIComponent(created.job_id)}`;
    request.onProgress?.('queued', created.queue_position);

    const deadline = Date.now() + this.timeoutMs;
    try {
      while (Date.now() < deadline) {
        if (request.signal?.aborted) {
          throw new EngineError('CANCELLED', 'پردازش لغو شد.', false);
        }

        await sleepWithAbort(this.pollIntervalMs, request.signal);

        let pollResp: Response;
        try {
          pollResp = await this.fetchImpl(jobUrl, {
            method: 'GET',
            signal: request.signal,
          });
        } catch (err) {
          if (isAbortError(err)) {
            throw new EngineError('CANCELLED', 'دریافت وضعیت صف لغو شد.', false);
          }
          throw new EngineError(
            'SERVER_UNAVAILABLE',
            'ارتباط با صف پردازش سرور قطع شد. می‌توانید از نسخه آفلاین استفاده کنید.',
            true,
          );
        }

        if (!pollResp.ok) {
          throw new EngineError(
            pollResp.status >= 500 ? 'SERVER_UNAVAILABLE' : 'JOB_FAILED',
            `خطا در بررسی وضعیت کار (کد ${pollResp.status}).`,
            true,
          );
        }

        const job = (await pollResp.json()) as PhotoJobStatusResponse;
        if (job.status === 'queued') {
          request.onProgress?.('queued', job.queue_position);
          continue;
        }
        if (job.status === 'processing') {
          request.onProgress?.('processing');
          continue;
        }
        if (job.status === 'failed') {
          const isModelMissing = job.error_code === 'GPU_MODEL_NOT_INSTALLED';
          throw new EngineError(
            isModelMissing ? 'GPU_MODEL_NOT_INSTALLED' : 'JOB_FAILED',
            job.error_message ||
              (isModelMissing
                ? 'مدل هوش مصنوعی روی سرور GPU نصب نشده است. فعلاً از نسخه آفلاین استفاده کنید.'
                : 'پردازش روی سرور ناموفق بود. می‌توانید از نسخه آفلاین استفاده کنید.'),
            true,
          );
        }
        if (job.status === 'done') {
          if (!job.image_b64 || !job.mime_type) {
            throw new EngineError(
              'INVALID_RESPONSE',
              'سرور کار را تمام‌شده اعلام کرد اما خروجی تصویر ارسال نشد.',
              true,
            );
          }
          const blob = base64ToImageBlob(job.image_b64, job.mime_type);
          request.onProgress?.('done');

          // Best-effort explicit purge call after receiving result
          void this.fetchImpl(jobUrl, { method: 'DELETE' }).catch(() => {
            // Server also auto-expires results after TTL
          });

          return {
            output: blob,
            provider: 'server',
            elapsedMs: Date.now() - startedAt,
            serverDeletedSource: Boolean(job.source_deleted),
            message: job.source_deleted
              ? 'خروجی از سرور دریافت شد و عکس اصلی بلافاصله از سرور حذف گردید.'
              : 'خروجی از سرور دریافت شد.',
          };
        }
      }

      throw new EngineError(
        'JOB_TIMEOUT',
        'زمان انتظار برای پاسخ صف GPU به پایان رسید. می‌توانید از نسخه آفلاین استفاده کنید.',
        true,
      );
    } catch (err) {
      if (err instanceof EngineError && err.code === 'CANCELLED') {
        void this.fetchImpl(jobUrl, { method: 'DELETE' }).catch(() => {});
      }
      throw err;
    }
  }
}

export interface PhotoEnginePair {
  local: PhotoLocalProvider;
  server: PhotoServerProvider;
}

export function createPhotoEnginePair(
  serverConfig: PhotoServerProviderConfig = {},
): PhotoEnginePair {
  return {
    local: new PhotoLocalProvider(),
    server: new PhotoServerProvider(serverConfig),
  };
}
