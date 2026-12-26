/**
 * TAVANAverse Beauty — Client-Side Engines & Router (Roadmap v2 Track A)
 * Full parity with client_engines.js and test suites.
 */
import { detectClientHardwareSnapshot, type RuntimeHardwareSnapshot } from './dual-mode.ts';

const ROUTE_A_ENGINES = new Set([
  'photo-transformation',
  'privacy-protection',
  'media-library',
  'api-sdk',
]);

const ROUTE_B_ENGINES = new Set([
  'beauty-makeup',
  'skin-transformation',
  'user-avatar-customization',
  'accessories-styling',
  'hair-hairstyle',
  'clinic-simulation',
  'avatar-production',
  'face-transformation',
  'body-transformation',
  'motion-tracking',
]);

const ROUTE_C_ENGINES = new Set([
  'video-transformation',
  'fashion-virtual-tryon',
  'continuous-morph',
  'ai-generation',
  'voice-character',
]);

export type ExecutionMode = 'client' | 'local' | 'cloud' | 'gpu';

export interface HardwareContext {
  gpu?: boolean;
  estimatedRamMb?: number;
  cpuCores?: number;
}

export const ClientRouter = {
  pick(engineId: string, hw: HardwareContext | RuntimeHardwareSnapshot = detectClientHardwareSnapshot()): ExecutionMode {
    if (ROUTE_A_ENGINES.has(engineId)) {
      return 'client';
    }
    const hasGpu = 'gpu' in hw ? !!hw.gpu : false;
    if (ROUTE_C_ENGINES.has(engineId)) {
      return hasGpu ? 'cloud' : 'local';
    }
    if (ROUTE_B_ENGINES.has(engineId)) {
      return 'local';
    }
    return 'local';
  },

  /** Returns the effective route after enforcing strict privacy mode against cloud escalation. */
  pickEffective(
    engineId: string,
    hw: HardwareContext | RuntimeHardwareSnapshot = detectClientHardwareSnapshot(),
    strictPrivacy = false,
  ): { rawMode: ExecutionMode; effectiveMode: ExecutionMode; cloudBlocked: boolean } {
    const rawMode = this.pick(engineId, hw);
    if (strictPrivacy && (rawMode === 'cloud' || rawMode === 'gpu')) {
      return { rawMode, effectiveMode: 'local', cloudBlocked: true };
    }
    return { rawMode, effectiveMode: rawMode, cloudBlocked: false };
  },
};

export interface PhotoOp {
  op: 'resize' | 'crop' | 'brightness' | 'contrast' | 'rotate';
  width?: number;
  height?: number;
  x?: number;
  y?: number;
  value?: number;
  angle?: number;
}

export const PhotoTransformation = {
  async run(imageInput: string | Blob | File, ops: PhotoOp[]): Promise<Blob> {
    let bitmap: ImageBitmap;
    if (typeof imageInput === 'string') {
      const res = await fetch(imageInput);
      const blob = await res.blob();
      bitmap = await createImageBitmap(blob);
    } else {
      bitmap = await createImageBitmap(imageInput);
    }

    let width = bitmap.width;
    let height = bitmap.height;

    let canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    let ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');

    ctx.drawImage(bitmap, 0, 0);

    for (const op of ops) {
      if (op.op === 'resize' && op.width && op.height) {
        const newCanvas = document.createElement('canvas');
        newCanvas.width = op.width;
        newCanvas.height = op.height;
        const newCtx = newCanvas.getContext('2d');
        if (newCtx) {
          newCtx.drawImage(canvas, 0, 0, op.width, op.height);
          canvas = newCanvas;
          ctx = newCtx;
          width = op.width;
          height = op.height;
        }
      } else if (op.op === 'crop' && op.width !== undefined && op.height !== undefined) {
        const cx = op.x || 0;
        const cy = op.y || 0;
        const cw = op.width;
        const ch = op.height;
        const newCanvas = document.createElement('canvas');
        newCanvas.width = cw;
        newCanvas.height = ch;
        const newCtx = newCanvas.getContext('2d');
        if (newCtx) {
          newCtx.drawImage(canvas, cx, cy, cw, ch, 0, 0, cw, ch);
          canvas = newCanvas;
          ctx = newCtx;
          width = cw;
          height = ch;
        }
      } else if (op.op === 'rotate' && op.angle) {
        const angleRad = (op.angle * Math.PI) / 180;
        const newCanvas = document.createElement('canvas');
        if (op.angle === 90 || op.angle === 270) {
          newCanvas.width = height;
          newCanvas.height = width;
        } else {
          newCanvas.width = width;
          newCanvas.height = height;
        }
        const newCtx = newCanvas.getContext('2d');
        if (newCtx) {
          newCtx.translate(newCanvas.width / 2, newCanvas.height / 2);
          newCtx.rotate(angleRad);
          newCtx.drawImage(canvas, -width / 2, -height / 2);
          canvas = newCanvas;
          ctx = newCtx;
          width = newCanvas.width;
          height = newCanvas.height;
        }
      } else if ((op.op === 'brightness' || op.op === 'contrast') && op.value !== undefined) {
        const imgData = ctx.getImageData(0, 0, width, height);
        const d = imgData.data;
        const factor = (259 * (op.value + 255)) / (255 * (259 - op.value));

        for (let i = 0; i < d.length; i += 4) {
          if (op.op === 'brightness') {
            d[i] = Math.min(255, Math.max(0, d[i] + op.value));
            d[i + 1] = Math.min(255, Math.max(0, d[i + 1] + op.value));
            d[i + 2] = Math.min(255, Math.max(0, d[i + 2] + op.value));
          } else {
            d[i] = Math.min(255, Math.max(0, factor * (d[i] - 128) + 128));
            d[i + 1] = Math.min(255, Math.max(0, factor * (d[i + 1] - 128) + 128));
            d[i + 2] = Math.min(255, Math.max(0, factor * (d[i + 2] - 128) + 128));
          }
        }
        ctx.putImageData(imgData, 0, 0);
      }
    }

    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Canvas toBlob failed'));
      }, 'image/jpeg', 0.92);
    });
  },
};

export const PrivacyProtection = {
  async hashBlob(blob: Blob): Promise<string> {
    const arrayBuffer = await blob.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  },
  async hashData(dataString: string): Promise<string> {
    const encoder = new TextEncoder();
    const blob = new Blob([encoder.encode(dataString)]);
    return this.hashBlob(blob);
  },
};

export const ClientPrivacyProtection = PrivacyProtection;

export const MediaLibrary = {
  async inspect(file: File) {
    const sha256 = await PrivacyProtection.hashBlob(file);
    return {
      name: file.name,
      size: file.size,
      type: file.type,
      lastModified: file.lastModified,
      sha256,
    };
  },
};

function normalizeHttpBaseUrl(rawUrl: string): string {
  const parsed = new URL(rawUrl.trim());
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http:// and https:// API URLs are allowed.');
  }
  return parsed.origin + parsed.pathname.replace(/\/$/, '');
}

export const ApiSdk = {
  async checkHealth(baseUrl: string): Promise<Record<string, unknown>> {
    const cleanBase = normalizeHttpBaseUrl(baseUrl);
    const res = await fetch(`${cleanBase}/api/v1/health`, { method: 'GET' });
    if (!res.ok) {
      throw new Error(`HTTP Error: ${res.status} ${res.statusText}`);
    }
    return (await res.json()) as Record<string, unknown>;
  },

  async call(url: string, engineId: string, payload: Record<string, unknown>, token?: string) {
    const cleanBase = normalizeHttpBaseUrl(url);
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['X-Tavana-Token'] = token;
      headers['Authorization'] = `Bearer ${token}`;
    }
    const res = await fetch(`${cleanBase}/api/v1/run/${encodeURIComponent(engineId)}`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ payload }),
    });
    if (!res.ok) {
      throw new Error(`HTTP Error: ${res.status} ${res.statusText}`);
    }
    return await res.json();
  },
};
