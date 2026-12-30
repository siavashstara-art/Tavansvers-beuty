/**
 * TAVANAverse Beauty — Shared Engine Provider Contract (Local + Server/GPU)
 *
 * Every engine (photo, hair, makeup, video, virtual-tryon) implements this
 * single UI-independent interface with two interchangeable runners:
 *   - LocalProvider: runs 100% offline on the device (no uploads).
 *   - ServerProvider: calls the Python FastAPI GPU job queue (API keys stay server-side).
 *
 * Privacy contract:
 *   - Server providers MUST verify explicit customer consent before sending any photo.
 *   - When the server is unconfigured or unavailable, throw EngineError with
 *     `fallbackSuggested = true` so the UI clearly offers the offline mode.
 *   - Never fabricate mock/fake AI outputs.
 */

export type SharedEngineId =
  | 'photo'
  | 'hair'
  | 'makeup'
  | 'video'
  | 'virtual-tryon';

export type ProviderMode = 'local' | 'server';

export interface EngineConsent {
  /** Must be explicitly true before any customer photo leaves the device. */
  granted: boolean;
  /** ISO timestamp recorded when the customer approved upload. */
  grantedAtIso?: string;
  /** Engine scope this consent applies to. */
  scope: SharedEngineId;
}

export interface EngineHealthStatus {
  available: boolean;
  mode: ProviderMode;
  gpuAvailable?: boolean;
  queueDepth?: number;
  backends?: Record<string, boolean>;
  message?: string;
}

export interface EngineRunRequest<TOptions> {
  image: Blob;
  options: TOptions;
  /** Mandatory when executing against a ServerProvider. */
  consent?: EngineConsent;
  signal?: AbortSignal;
  /** Optional progress callback for queued GPU jobs (0..1). */
  onProgress?: (status: 'uploading' | 'queued' | 'processing' | 'done', queuePosition?: number) => void;
}

export interface EngineRunResult<TOutput> {
  output: TOutput;
  provider: ProviderMode;
  elapsedMs: number;
  /** True only when the server explicitly confirmed the temporary source file was deleted. */
  serverDeletedSource?: boolean;
  message?: string;
}

export interface EngineProvider<TOptions, TOutput> {
  readonly engineId: SharedEngineId;
  readonly mode: ProviderMode;
  readonly displayName: string;
  checkHealth(signal?: AbortSignal): Promise<EngineHealthStatus>;
  run(request: EngineRunRequest<TOptions>): Promise<EngineRunResult<TOutput>>;
}

export type EngineErrorCode =
  | 'CONSENT_REQUIRED'
  | 'SERVER_NOT_CONFIGURED'
  | 'INVALID_SERVER_URL'
  | 'SERVER_UNAVAILABLE'
  | 'SERVER_UNAUTHORIZED'
  | 'GPU_MODEL_NOT_INSTALLED'
  | 'INVALID_INPUT'
  | 'INVALID_RESPONSE'
  | 'JOB_TIMEOUT'
  | 'JOB_FAILED'
  | 'CANCELLED'
  | 'LOCAL_RUNTIME_UNAVAILABLE';

export class EngineError extends Error {
  public readonly code: EngineErrorCode;
  public readonly fallbackSuggested: boolean;

  constructor(code: EngineErrorCode, message: string, fallbackSuggested = false) {
    super(message);
    this.name = 'EngineError';
    this.code = code;
    this.fallbackSuggested = fallbackSuggested;
  }
}

/**
 * Validates and normalizes the public FastAPI server base URL.
 * Rejects non-http(s) schemes and embedded credentials.
 */
export function validateServerBaseUrl(rawUrl: string): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) {
    throw new EngineError(
      'SERVER_NOT_CONFIGURED',
      'آدرس سرور پردازش ابری (GPU) تنظیم نشده است. می‌توانید از نسخه آفلاین استفاده کنید.',
      true,
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new EngineError(
      'INVALID_SERVER_URL',
      'آدرس سرور معتبر نیست (باید با http:// یا https:// شروع شود).',
      true,
    );
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new EngineError(
      'INVALID_SERVER_URL',
      'پروتکل آدرس سرور باید http یا https باشد.',
      true,
    );
  }

  if (parsed.username || parsed.password) {
    throw new EngineError(
      'INVALID_SERVER_URL',
      'قرار دادن نام کاربری یا کلید داخل آدرس سرور مجاز نیست.',
      true,
    );
  }

  return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '');
}

/** Strictly enforces customer consent before any network upload happens. */
export function assertConsentGranted(
  consent: EngineConsent | undefined,
  engineId: SharedEngineId,
): void {
  if (!consent || consent.granted !== true || consent.scope !== engineId) {
    throw new EngineError(
      'CONSENT_REQUIRED',
      'پیش از ارسال عکس مشتری به سرور، ثبت رضایت صریح الزامی است.',
      false,
    );
  }
}

/** Helper to safely decode an allowed base64 image payload from the server. */
export function base64ToImageBlob(base64Data: string, mimeType: string): Blob {
  const cleanMime = (mimeType || '').toLowerCase().split(';')[0].trim();
  if (
    cleanMime !== 'image/jpeg' &&
    cleanMime !== 'image/png' &&
    cleanMime !== 'image/webp'
  ) {
    throw new EngineError(
      'INVALID_RESPONSE',
      'فرمت تصویر بازگشتی از سرور پشتیبانی نمی‌شود.',
      true,
    );
  }

  const raw = base64Data.includes(',')
    ? base64Data.slice(base64Data.indexOf(',') + 1)
    : base64Data;

  let binary: string;
  try {
    binary = atob(raw.trim());
  } catch {
    throw new EngineError(
      'INVALID_RESPONSE',
      'داده تصویر دریافت‌شده از سرور خراب است.',
      true,
    );
  }

  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: cleanMime });
}
