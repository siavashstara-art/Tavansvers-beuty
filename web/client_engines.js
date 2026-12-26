/**
 * web/client_engines.js — TAVANAverse Beauty Client Engines (Roadmap v2 Track A)
 */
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

export const ClientRouter = {
  pick(engineId, hw = {}) {
    if (ROUTE_A_ENGINES.has(engineId)) {
      return 'client';
    }
    const hasGpu = hw && hw.gpu === true;
    if (ROUTE_C_ENGINES.has(engineId)) {
      return hasGpu ? 'cloud' : 'local';
    }
    if (ROUTE_B_ENGINES.has(engineId)) {
      return 'local';
    }
    return 'local';
  },
};

export const PrivacyProtection = {
  async hashBlob(blob) {
    const arrayBuffer = await blob.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  },
};

export const MediaLibrary = {
  async inspect(file) {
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

export const ApiSdk = {
  async call(url, engineId, payload, token = '') {
    const headers = { 'Content-Type': 'application/json' };
    if (token) {
      headers['X-Tavana-Token'] = token;
      headers['Authorization'] = `Bearer ${token}`;
    }
    const res = await fetch(`${url.replace(/\/$/, '')}/api/v1/run/${engineId}`, {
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

export const PhotoTransformation = {
  async run(imageInput, ops = []) {
    if (typeof document === 'undefined' || typeof createImageBitmap === 'undefined') {
      throw new Error('Canvas API is only available in a browser environment.');
    }
    const sourceBlob =
      typeof imageInput === 'string' ? await (await fetch(imageInput)).blob() : imageInput;
    const bitmap = await createImageBitmap(sourceBlob);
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
        const next = document.createElement('canvas');
        next.width = op.width;
        next.height = op.height;
        next.getContext('2d').drawImage(canvas, 0, 0, op.width, op.height);
        canvas = next;
        ctx = canvas.getContext('2d');
        width = op.width;
        height = op.height;
      } else if (op.op === 'crop' && op.width && op.height) {
        const next = document.createElement('canvas');
        next.width = op.width;
        next.height = op.height;
        next.getContext('2d').drawImage(canvas, op.x || 0, op.y || 0, op.width, op.height, 0, 0, op.width, op.height);
        canvas = next;
        ctx = canvas.getContext('2d');
        width = op.width;
        height = op.height;
      } else if (op.op === 'rotate' && op.angle) {
        const rad = (op.angle * Math.PI) / 180;
        const swap = op.angle === 90 || op.angle === 270;
        const next = document.createElement('canvas');
        next.width = swap ? height : width;
        next.height = swap ? width : height;
        const nctx = next.getContext('2d');
        nctx.translate(next.width / 2, next.height / 2);
        nctx.rotate(rad);
        nctx.drawImage(canvas, -width / 2, -height / 2);
        canvas = next;
        ctx = nctx;
        width = next.width;
        height = next.height;
      } else if ((op.op === 'brightness' || op.op === 'contrast') && typeof op.value === 'number') {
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
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Canvas toBlob failed'))),
        'image/jpeg',
        0.92,
      );
    });
  },
};
