import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function renderIconPng(size, { maskable = false, rounded = true } = {}) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  // Obsidian black background #0B0A08
  const bgR = 0x0b;
  const bgG = 0x0a;
  const bgB = 0x08;
  // Brushed gold #D4AF37
  const fgR = 0xd4;
  const fgG = 0xaf;
  const fgB = 0x37;
  // Warm champagne #F0DEC0
  const dotR = 0xf0;
  const dotG = 0xde;
  const dotB = 0xc0;

  const radius = rounded && !maskable ? size * 0.22 : 0;
  const padScale = maskable ? 0.68 : 1.0;

  function insideRoundedRect(x, y) {
    if (radius <= 0) return true;
    const cx = x < radius ? radius : x > size - radius ? size - radius : x;
    const cy = y < radius ? radius : y > size - radius ? size - radius : y;
    const dx = x - cx;
    const dy = y - cy;
    return dx * dx + dy * dy <= radius * radius;
  }

  for (let y = 0; y < size; y += 1) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0; // filter type None
    for (let x = 0; x < size; x += 1) {
      const idx = rowStart + 1 + x * 4;
      if (!insideRoundedRect(x + 0.5, y + 0.5)) {
        raw[idx] = 0;
        raw[idx + 1] = 0;
        raw[idx + 2] = 0;
        raw[idx + 3] = 0;
        continue;
      }

      const nx = ((x + 0.5) / size - 0.5) / padScale + 0.5;
      const ny = ((y + 0.5) / size - 0.5) / padScale + 0.5;
      const gx = nx * 512;
      const gy = ny * 512;

      const inTopBar = gx >= 148 && gx <= 364 && gy >= 164 && gy <= 200;
      const inStem = gx >= 238 && gx <= 274 && gy >= 200 && gy <= 348;
      const ddx = gx - 256;
      const ddy = gy - 378;
      const inDot = ddx * ddx + ddy * ddy <= 14 * 14;

      const nearEdge =
        !maskable &&
        ((gx >= 20 && gx <= 30 && gy >= 20 && gy <= 492) ||
          (gx >= 482 && gx <= 492 && gy >= 20 && gy <= 492) ||
          (gy >= 20 && gy <= 30 && gx >= 20 && gx <= 492) ||
          (gy >= 482 && gy <= 492 && gx >= 20 && gx <= 492));

      if (inTopBar || inStem) {
        raw[idx] = fgR;
        raw[idx + 1] = fgG;
        raw[idx + 2] = fgB;
        raw[idx + 3] = 255;
      } else if (inDot) {
        raw[idx] = dotR;
        raw[idx + 1] = dotG;
        raw[idx + 2] = dotB;
        raw[idx + 3] = 255;
      } else if (nearEdge) {
        raw[idx] = 0x73;
        raw[idx + 1] = 0x5f;
        raw[idx + 2] = 0x22;
        raw[idx + 3] = 255;
      } else {
        raw[idx] = bgR;
        raw[idx + 1] = bgG;
        raw[idx + 2] = bgB;
        raw[idx + 3] = 255;
      }
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const outDir = path.resolve(process.cwd(), 'public');
fs.mkdirSync(outDir, { recursive: true });

fs.writeFileSync(path.join(outDir, 'pwa-192x192.png'), renderIconPng(192, { maskable: false, rounded: true }));
fs.writeFileSync(path.join(outDir, 'pwa-512x512.png'), renderIconPng(512, { maskable: false, rounded: true }));
fs.writeFileSync(path.join(outDir, 'pwa-maskable-512x512.png'), renderIconPng(512, { maskable: true, rounded: false }));
fs.writeFileSync(path.join(outDir, 'apple-touch-icon.png'), renderIconPng(180, { maskable: false, rounded: false }));
console.log('Regenerated obsidian-gold-champagne PWA icons in /public');
