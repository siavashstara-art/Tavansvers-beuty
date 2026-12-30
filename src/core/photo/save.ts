/**
 * TAVANAverse Beauty — Offline Photo Save & Android Share Sheet Adapter
 *
 * Uses Capacitor 7 native plugins (@capacitor/filesystem + @capacitor/share)
 * via the WebView bridge when running inside the Android APK, and honestly
 * falls back to Web Share API (with files) or direct browser download on web/PWA.
 *
 * Never uploads photos to any server. Never fakes success results.
 */

export type SaveMethod = 'android-share' | 'web-share' | 'download' | 'none';

export interface SavePhotoOptions {
  filename?: string;
  title?: string;
  text?: string;
  dialogTitle?: string;
  /** On web browsers, prefer Web Share sheet when file sharing is supported. */
  preferWebShare?: boolean;
}

export interface SavePhotoResult {
  ok: boolean;
  method: SaveMethod;
  filename: string;
  uri?: string;
  cancelled?: boolean;
  error?: string;
}

interface CapacitorFilesystemPlugin {
  writeFile(options: {
    path: string;
    data: string;
    directory: string;
    recursive?: boolean;
  }): Promise<{ uri: string }>;
  getUri(options: {
    path: string;
    directory: string;
  }): Promise<{ uri: string }>;
}

interface CapacitorSharePlugin {
  share(options: {
    title?: string;
    text?: string;
    url?: string;
    dialogTitle?: string;
  }): Promise<{ activityType?: string }>;
}

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  Plugins?: {
    Filesystem?: CapacitorFilesystemPlugin;
    Share?: CapacitorSharePlugin;
  };
}

function getCapacitorGlobal(): CapacitorGlobal | undefined {
  const g = globalThis as { Capacitor?: CapacitorGlobal };
  return g.Capacitor;
}

export function isNativeCapacitorRuntime(): boolean {
  const cap = getCapacitorGlobal();
  if (!cap) return false;
  if (typeof cap.isNativePlatform === 'function') {
    return cap.isNativePlatform();
  }
  const platform = typeof cap.getPlatform === 'function' ? cap.getPlatform() : 'web';
  return platform === 'android' || platform === 'ios';
}

export function sanitizeFilename(rawName: string, defaultExt = 'jpg'): string {
  const stripped = rawName
    .replace(/[/\\]+/g, '_')
    .replace(/[^\w.\-\u0600-\u06FF]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[._]+|[._]+$/g, '');

  const base = stripped.length > 0 ? stripped : `tavana_photo_${Date.now()}`;
  const cleanExt = defaultExt.replace(/^\.+/, '').toLowerCase() || 'jpg';
  if (base.toLowerCase().endsWith(`.${cleanExt}`)) {
    return base;
  }
  const withoutOldExt = base
    .replace(/\.(jpe?g|png|webp|heic|heif)$/i, '')
    .replace(/[._-]+$/g, '');
  return `${withoutOldExt || 'tavana_photo'}.${cleanExt}`;
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    if (typeof FileReader === 'undefined') {
      reject(new Error('FILEREADER_UNAVAILABLE'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => {
      reject(new Error('BASE64_ENCODING_FAILED'));
    };
    reader.readAsDataURL(blob);
  });
}

function isAbortOrCancelError(err: unknown): boolean {
  if (!err) return false;
  const msg = err instanceof Error ? err.message : String(err);
  const name = err instanceof Error ? err.name : '';
  return (
    name === 'AbortError' ||
    /cancel/i.test(msg) ||
    /dismiss/i.test(msg)
  );
}

async function resolveNativePlugins(): Promise<{
  filesystem: CapacitorFilesystemPlugin | null;
  share: CapacitorSharePlugin | null;
}> {
  const cap = getCapacitorGlobal();
  let filesystem = cap?.Plugins?.Filesystem ?? null;
  let share = cap?.Plugins?.Share ?? null;

  // Fallback to dynamic ESM import if bundled inside a Capacitor app build
  if (!filesystem) {
    try {
      const fsPkg = '@capacitor/filesystem';
      const mod = (await import(/* @vite-ignore */ fsPkg)) as {
        Filesystem?: CapacitorFilesystemPlugin;
      };
      filesystem = mod.Filesystem ?? null;
    } catch {
      filesystem = null;
    }
  }
  if (!share) {
    try {
      const sharePkg = '@capacitor/share';
      const mod = (await import(/* @vite-ignore */ sharePkg)) as {
        Share?: CapacitorSharePlugin;
      };
      share = mod.Share ?? null;
    } catch {
      share = null;
    }
  }

  return { filesystem, share };
}

/**
 * Saves or shares an edited photo completely offline.
 * - Android Capacitor APK: writes to CACHE via @capacitor/filesystem and opens
 *   the native Share sheet via @capacitor/share (no broad storage permission needed).
 * - Browser / PWA: tries navigator.share({ files }) if supported and requested,
 *   otherwise triggers a local file download.
 */
export async function saveOrSharePhoto(
  blob: Blob,
  options: SavePhotoOptions = {},
): Promise<SavePhotoResult> {
  const ext = blob.type === 'image/png' ? 'png' : 'jpg';
  const filename = sanitizeFilename(
    options.filename ?? `tavanaverse_${Date.now()}.${ext}`,
    ext,
  );
  const title = options.title ?? 'TAVANAverse Beauty';
  const dialogTitle = options.dialogTitle ?? title;

  // 1. Native Android / iOS Capacitor APK path
  if (isNativeCapacitorRuntime()) {
    const { filesystem, share } = await resolveNativePlugins();
    if (!filesystem || !share) {
      return {
        ok: false,
        method: 'android-share',
        filename,
        error:
          'پلاگین‌های بومی @capacitor/filesystem یا @capacitor/share در این بیلد اندروید در دسترس نیستند.',
      };
    }

    try {
      const base64Data = await blobToBase64(blob);
      const cachePath = `exports/${filename}`;
      await filesystem.writeFile({
        path: cachePath,
        data: base64Data,
        directory: 'CACHE',
        recursive: true,
      });
      const { uri } = await filesystem.getUri({
        path: cachePath,
        directory: 'CACHE',
      });

      await share.share({
        title,
        text: options.text,
        url: uri,
        dialogTitle,
      });

      return { ok: true, method: 'android-share', filename, uri };
    } catch (err) {
      if (isAbortOrCancelError(err)) {
        return {
          ok: false,
          method: 'android-share',
          filename,
          cancelled: true,
        };
      }
      return {
        ok: false,
        method: 'android-share',
        filename,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  // 2. Web Share API (file sharing on mobile Chrome/Safari/PWA)
  if (
    options.preferWebShare &&
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof File !== 'undefined'
  ) {
    try {
      const file = new File([blob], filename, { type: blob.type || 'image/jpeg' });
      const canShareFiles =
        typeof navigator.canShare === 'function'
          ? navigator.canShare({ files: [file] })
          : false;
      if (canShareFiles) {
        await navigator.share({
          files: [file],
          title,
          text: options.text,
        });
        return { ok: true, method: 'web-share', filename };
      }
    } catch (err) {
      if (isAbortOrCancelError(err)) {
        return {
          ok: false,
          method: 'web-share',
          filename,
          cancelled: true,
        };
      }
      // If Web Share failed for a non-cancel reason, fall through to download
    }
  }

  // 3. Direct local download fallback on browsers
  if (
    typeof document !== 'undefined' &&
    typeof URL !== 'undefined' &&
    typeof URL.createObjectURL === 'function'
  ) {
    let url: string | null = null;
    try {
      url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      const urlToRevoke = url;
      setTimeout(() => URL.revokeObjectURL(urlToRevoke), 1500);
      return { ok: true, method: 'download', filename };
    } catch (err) {
      if (url) URL.revokeObjectURL(url);
      return {
        ok: false,
        method: 'download',
        filename,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  return {
    ok: false,
    method: 'none',
    filename,
    error: 'NO_SAVE_MECHANISM_AVAILABLE',
  };
}
