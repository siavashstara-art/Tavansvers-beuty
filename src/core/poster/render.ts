/**
 * TAVANAverse Beauty — Offline Poster Generator Core
 *
 * Pure layout math + Canvas 2D renderer supporting:
 * - 3 templates: overlay (روی عکس), magazine (مجله‌ای), promo (تخفیفی)
 * - 3 sizes: 1:1 (1080×1080), 4:5 (1080×1350), 9:16 (1080×1920)
 * - Optional title, subtitle, order/CTA text, and promo badge (empty fields omitted cleanly)
 * - Adjustable backdrop darkness (scrim) behind text (0..100%)
 * - Safe Persian/RTL word-wrapping so long text never gets squished or clipped
 *
 * Runs 100% offline. No sample images and no beauty filters are bundled here.
 */

export type PosterTemplateId = 'overlay' | 'magazine' | 'promo';
export type PosterSizeId = '1:1' | '4:5' | '9:16';

export interface PosterSizeSpec {
  id: PosterSizeId;
  width: number;
  height: number;
  labelFa: string;
  labelEn: string;
}

export interface PosterTemplateSpec {
  id: PosterTemplateId;
  labelFa: string;
  labelEn: string;
}

export const POSTER_SIZES: readonly PosterSizeSpec[] = [
  { id: '1:1', width: 1080, height: 1080, labelFa: 'مربع 1:1', labelEn: 'Square 1:1' },
  { id: '4:5', width: 1080, height: 1350, labelFa: 'پرتره 4:5', labelEn: 'Portrait 4:5' },
  { id: '9:16', width: 1080, height: 1920, labelFa: 'استوری 9:16', labelEn: 'Story 9:16' },
];

export const POSTER_TEMPLATES: readonly PosterTemplateSpec[] = [
  { id: 'overlay', labelFa: 'روی عکس', labelEn: 'Overlay' },
  { id: 'magazine', labelFa: 'مجله‌ای', labelEn: 'Magazine' },
  { id: 'promo', labelFa: 'تخفیفی', labelEn: 'Promo' },
];

export interface PosterOptions {
  template: PosterTemplateId;
  size: PosterSizeId;
  title?: string;
  subtitle?: string;
  orderText?: string;
  /** Used on the 'promo' template (e.g. "۲۰٪ تخفیف ویژه") */
  badgeText?: string;
  /** 0 (transparent) to 100 (strong dark scrim) */
  scrimDarkness: number;
  rtl?: boolean;
}

export interface CoverCropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export interface PosterTextContent {
  title: string;
  subtitle: string;
  orderText: string;
  badgeText: string;
  hasAnyText: boolean;
}

export function getPosterSize(sizeId: PosterSizeId): PosterSizeSpec {
  return POSTER_SIZES.find((s) => s.id === sizeId) ?? POSTER_SIZES[0];
}

/** Clamps slider 0..100 into safe alpha 0..0.92 */
export function clampScrimOpacity(scrimDarkness: number): number {
  if (!Number.isFinite(scrimDarkness)) return 0.55;
  const clamped = Math.max(0, Math.min(100, scrimDarkness));
  return Number(((clamped / 100) * 0.92).toFixed(3));
}

/** Filters whitespace-only strings so empty fields never reserve blank boxes. */
export function normalizePosterText(
  options: Pick<PosterOptions, 'template' | 'title' | 'subtitle' | 'orderText' | 'badgeText'>,
): PosterTextContent {
  const title = (options.title ?? '').trim();
  const subtitle = (options.subtitle ?? '').trim();
  const orderText = (options.orderText ?? '').trim();
  const badgeText =
    options.template === 'promo' ? (options.badgeText ?? '').trim() : '';

  return {
    title,
    subtitle,
    orderText,
    badgeText,
    hasAnyText: Boolean(title || subtitle || orderText || badgeText),
  };
}

/** Aspect-fill cover crop math so photos never stretch on 1:1, 4:5, or 9:16. */
export function computeCoverCrop(
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
): CoverCropRect {
  const safeSW = Math.max(1, srcW);
  const safeSH = Math.max(1, srcH);
  const safeDW = Math.max(1, dstW);
  const safeDH = Math.max(1, dstH);

  const srcRatio = safeSW / safeSH;
  const dstRatio = safeDW / safeDH;

  if (Math.abs(srcRatio - dstRatio) < 0.001) {
    return { sx: 0, sy: 0, sw: safeSW, sh: safeSH };
  }

  if (srcRatio > dstRatio) {
    const sw = safeSH * dstRatio;
    return {
      sx: (safeSW - sw) / 2,
      sy: 0,
      sw,
      sh: safeSH,
    };
  }

  const sh = safeSW / dstRatio;
  return {
    sx: 0,
    sy: (safeSH - sh) / 2,
    sw: safeSW,
    sh,
  };
}

/**
 * Splits a paragraph into wrapped lines using a supplied width measurement function
 * (or character length fallback for Node unit tests). Breaks ultra-long unbroken tokens
 * by character so text never overflows or squishes horizontally.
 */
export function wrapTextLines(
  text: string,
  maxWidth: number,
  measureWidth: (str: string) => number = (s) => s.length,
): string[] {
  const cleaned = text.trim();
  if (!cleaned || maxWidth <= 0) return [];

  const result: string[] = [];
  const paragraphs = cleaned.split(/\r?\n/);

  for (const rawPara of paragraphs) {
    const para = rawPara.trim();
    if (!para) continue;

    const words = para.split(/\s+/);
    let currentLine = '';

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (measureWidth(candidate) <= maxWidth) {
        currentLine = candidate;
        continue;
      }

      if (currentLine) {
        result.push(currentLine);
        currentLine = '';
      }

      // Single word fits on a fresh line
      if (measureWidth(word) <= maxWidth) {
        currentLine = word;
        continue;
      }

      // Break an exceptionally long unbroken word safely by character
      let chunk = '';
      for (const ch of Array.from(word)) {
        const nextChunk = chunk + ch;
        if (chunk && measureWidth(nextChunk) > maxWidth) {
          result.push(chunk);
          chunk = ch;
        } else {
          chunk = nextChunk;
        }
      }
      currentLine = chunk;
    }

    if (currentLine) {
      result.push(currentLine);
    }
  }

  return result;
}

export interface FittedBlock {
  fontSize: number;
  lineHeight: number;
  lines: string[];
  totalHeight: number;
}

/**
 * Fits wrapped text into a vertical budget by gently stepping font size down
 * (never below minFontSize) instead of horizontally compressing or truncating Persian text.
 */
export function fitWrappedText(
  text: string,
  maxWidth: number,
  maxHeight: number,
  initialFontSize: number,
  minFontSize: number,
  lineHeightFactor: number,
  measureForFontSize: (str: string, fontSize: number) => number,
): FittedBlock {
  const trimmed = text.trim();
  if (!trimmed) {
    return { fontSize: initialFontSize, lineHeight: 0, lines: [], totalHeight: 0 };
  }

  let fontSize = initialFontSize;
  let lines: string[] = [];
  let lineHeight = Math.round(fontSize * lineHeightFactor);

  while (fontSize >= minFontSize) {
    lineHeight = Math.round(fontSize * lineHeightFactor);
    lines = wrapTextLines(trimmed, maxWidth, (s) => measureForFontSize(s, fontSize));
    const totalHeight = lines.length * lineHeight;
    if (totalHeight <= maxHeight || fontSize === minFontSize) {
      return { fontSize, lineHeight, lines, totalHeight };
    }
    fontSize = Math.max(minFontSize, Math.floor(fontSize - 3));
  }

  return { fontSize: minFontSize, lineHeight, lines, totalHeight: lines.length * lineHeight };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function setDirection(ctx: CanvasRenderingContext2D, rtl: boolean): void {
  if ('direction' in ctx) {
    (ctx as CanvasRenderingContext2D & { direction: string }).direction = rtl ? 'rtl' : 'ltr';
  }
}

const FONT_STACK = 'Vazirmatn, "Noto Naskh Arabic", Tahoma, system-ui, sans-serif';

/**
 * Renders the poster onto `targetCanvas` at exact target dimensions (1080×1080, 1080×1350, or 1080×1920).
 * No external fonts or network calls are required; system fallback ensures full offline support.
 */
export function renderPosterCanvas(
  targetCanvas: HTMLCanvasElement,
  sourceImage: HTMLCanvasElement | ImageBitmap | null,
  options: PosterOptions,
): void {
  const size = getPosterSize(options.size);
  const w = size.width;
  const h = size.height;
  const rtl = options.rtl !== false;
  const scrimAlpha = clampScrimOpacity(options.scrimDarkness);
  const text = normalizePosterText(options);

  targetCanvas.width = w;
  targetCanvas.height = h;
  const ctx = targetCanvas.getContext('2d');
  if (!ctx) {
    throw new Error('CANVAS_2D_UNAVAILABLE');
  }

  ctx.save();
  setDirection(ctx, rtl);

  // Base background
  ctx.fillStyle = '#0B0A08';
  ctx.fillRect(0, 0, w, h);

  const measureWithFont = (weight: string) => (str: string, fontSize: number) => {
    ctx.font = `${weight} ${fontSize}px ${FONT_STACK}`;
    return ctx.measureText(str).width;
  };

  const drawPhotoCover = (x: number, y: number, pw: number, ph: number) => {
    if (!sourceImage) {
      const bg = ctx.createLinearGradient(x, y, x + pw, y + ph);
      bg.addColorStop(0, '#1B1712');
      bg.addColorStop(1, '#0D0B09');
      ctx.fillStyle = bg;
      ctx.fillRect(x, y, pw, ph);
      return;
    }
    const crop = computeCoverCrop(sourceImage.width, sourceImage.height, pw, ph);
    ctx.drawImage(sourceImage, crop.sx, crop.sy, crop.sw, crop.sh, x, y, pw, ph);
  };

  const padX = Math.round(w * 0.075);
  const maxTextW = w - padX * 2;
  const textX = rtl ? w - padX : padX;
  const textAlign: CanvasTextAlign = rtl ? 'right' : 'left';

  if (options.template === 'overlay') {
    // Full-bleed photo with adjustable gradient scrim behind text
    drawPhotoCover(0, 0, w, h);

    if (scrimAlpha > 0) {
      const grad = ctx.createLinearGradient(0, h * 0.25, 0, h);
      grad.addColorStop(0, `rgba(9, 9, 11, ${(scrimAlpha * 0.12).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(9, 9, 11, ${(scrimAlpha * 0.65).toFixed(3)})`);
      grad.addColorStop(1, `rgba(9, 9, 11, ${scrimAlpha.toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    if (text.hasAnyText) {
      const bottomMargin = Math.round(h * 0.075);
      const maxBlockH = Math.round(h * 0.48);

      const titleFit = fitWrappedText(
        text.title,
        maxTextW,
        Math.round(maxBlockH * 0.48),
        Math.round(w * 0.068),
        32,
        1.32,
        measureWithFont('bold'),
      );
      const subtitleFit = fitWrappedText(
        text.subtitle,
        maxTextW,
        Math.round(maxBlockH * 0.34),
        Math.round(w * 0.036),
        22,
        1.42,
        measureWithFont('normal'),
      );
      const orderFit = fitWrappedText(
        text.orderText,
        maxTextW - 56,
        Math.round(maxBlockH * 0.24),
        Math.round(w * 0.032),
        20,
        1.35,
        measureWithFont('bold'),
      );

      const gap = Math.round(h * 0.018);
      const orderBoxH = orderFit.lines.length > 0 ? orderFit.totalHeight + 34 : 0;
      const totalStackH =
        (titleFit.lines.length > 0 ? titleFit.totalHeight + (subtitleFit.lines.length > 0 || orderBoxH > 0 ? gap : 0) : 0) +
        (subtitleFit.lines.length > 0 ? subtitleFit.totalHeight + (orderBoxH > 0 ? gap + 8 : 0) : 0) +
        orderBoxH;

      let cursorY = Math.max(Math.round(h * 0.12), h - bottomMargin - totalStackH);

      // Gold accent rule above text stack
      ctx.fillStyle = '#D4AF37';
      ctx.fillRect(rtl ? w - padX - 88 : padX, cursorY - 22, 88, 5);

      ctx.textAlign = textAlign;
      ctx.textBaseline = 'top';

      if (titleFit.lines.length > 0) {
        ctx.font = `bold ${titleFit.fontSize}px ${FONT_STACK}`;
        ctx.fillStyle = '#FAF3E3';
        for (const line of titleFit.lines) {
          ctx.fillText(line, textX, cursorY, maxTextW);
          cursorY += titleFit.lineHeight;
        }
        if (subtitleFit.lines.length > 0 || orderBoxH > 0) {
          cursorY += gap;
        }
      }

      if (subtitleFit.lines.length > 0) {
        ctx.font = `normal ${subtitleFit.fontSize}px ${FONT_STACK}`;
        ctx.fillStyle = '#E6D6B8';
        for (const line of subtitleFit.lines) {
          ctx.fillText(line, textX, cursorY, maxTextW);
          cursorY += subtitleFit.lineHeight;
        }
        if (orderBoxH > 0) {
          cursorY += gap + 8;
        }
      }

      if (orderFit.lines.length > 0) {
        drawRoundedRect(ctx, padX, cursorY, maxTextW, orderBoxH, 20);
        ctx.fillStyle = '#D4AF37';
        ctx.fill();

        ctx.font = `bold ${orderFit.fontSize}px ${FONT_STACK}`;
        ctx.fillStyle = '#09090B';
        ctx.textAlign = 'center';
        let oy = cursorY + 17;
        for (const line of orderFit.lines) {
          ctx.fillText(line, w / 2, oy, maxTextW - 40);
          oy += orderFit.lineHeight;
        }
      }
    }
  } else if (options.template === 'magazine') {
    // Editorial magazine frame: clean masthead line, framed photo, dedicated text column
    const outerPad = Math.round(w * 0.055);
    const frameW = w - outerPad * 2;
    const textAreaRatio = text.hasAnyText
      ? options.size === '9:16'
        ? 0.28
        : options.size === '4:5'
          ? 0.32
          : 0.34
      : 0;
    const topBandH = Math.round(h * 0.055);
    const bottomTextH = Math.round(h * textAreaRatio);
    const photoY = outerPad + topBandH;
    const photoH = Math.max(200, h - outerPad - photoY - (text.hasAnyText ? bottomTextH : 0));

    // Hairline gold editorial border
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(outerPad - 12, outerPad - 12, frameW + 24, h - (outerPad - 12) * 2);

    // Subtle masthead bar
    ctx.fillStyle = '#D4AF37';
    ctx.font = `bold ${Math.round(w * 0.022)}px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TAVANAVERSE BEAUTY EDITION', w / 2, outerPad + topBandH / 2 - 4);

    // Framed photo
    drawPhotoCover(outerPad, photoY, frameW, photoH);

    // Adjustable dark tint overlay on photo bottom edge for seamless transition
    if (scrimAlpha > 0) {
      const pGrad = ctx.createLinearGradient(0, photoY, 0, photoY + photoH);
      pGrad.addColorStop(0, 'rgba(11, 10, 8, 0)');
      pGrad.addColorStop(1, `rgba(11, 10, 8, ${(scrimAlpha * 0.45).toFixed(3)})`);
      ctx.fillStyle = pGrad;
      ctx.fillRect(outerPad, photoY, frameW, photoH);
    }

    if (text.hasAnyText) {
      const panelY = photoY + photoH;
      const panelH = h - outerPad - panelY;

      // Dark panel backing adjusted by scrim slider
      ctx.fillStyle = `rgba(14, 12, 10, ${Math.max(0.25, scrimAlpha).toFixed(3)})`;
      ctx.fillRect(outerPad, panelY, frameW, panelH);

      const innerPadX = outerPad + 28;
      const innerW = frameW - 56;
      const innerTextX = rtl ? outerPad + frameW - 28 : innerPadX;
      const availH = Math.max(80, panelH - 44);

      const titleFit = fitWrappedText(
        text.title,
        innerW,
        Math.round(availH * 0.46),
        Math.round(w * 0.058),
        28,
        1.32,
        measureWithFont('bold'),
      );
      const subtitleFit = fitWrappedText(
        text.subtitle,
        innerW,
        Math.round(availH * 0.34),
        Math.round(w * 0.032),
        20,
        1.42,
        measureWithFont('normal'),
      );
      const orderFit = fitWrappedText(
        text.orderText,
        innerW,
        Math.round(availH * 0.24),
        Math.round(w * 0.028),
        18,
        1.35,
        measureWithFont('bold'),
      );

      const gap = 14;
      const totalStackH =
        (titleFit.lines.length > 0 ? titleFit.totalHeight + (subtitleFit.lines.length > 0 || orderFit.lines.length > 0 ? gap : 0) : 0) +
        (subtitleFit.lines.length > 0 ? subtitleFit.totalHeight + (orderFit.lines.length > 0 ? gap + 4 : 0) : 0) +
        (orderFit.lines.length > 0 ? orderFit.totalHeight : 0);

      let cursorY = panelY + Math.max(22, (panelH - totalStackH) / 2);

      // Gold separator line
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(outerPad, panelY);
      ctx.lineTo(outerPad + frameW, panelY);
      ctx.stroke();

      ctx.textAlign = textAlign;
      ctx.textBaseline = 'top';

      if (titleFit.lines.length > 0) {
        ctx.font = `bold ${titleFit.fontSize}px ${FONT_STACK}`;
        ctx.fillStyle = '#FAF3E3';
        for (const line of titleFit.lines) {
          ctx.fillText(line, innerTextX, cursorY, innerW);
          cursorY += titleFit.lineHeight;
        }
        if (subtitleFit.lines.length > 0 || orderFit.lines.length > 0) {
          cursorY += gap;
        }
      }

      if (subtitleFit.lines.length > 0) {
        ctx.font = `normal ${subtitleFit.fontSize}px ${FONT_STACK}`;
        ctx.fillStyle = '#D6C4A4';
        for (const line of subtitleFit.lines) {
          ctx.fillText(line, innerTextX, cursorY, innerW);
          cursorY += subtitleFit.lineHeight;
        }
        if (orderFit.lines.length > 0) {
          cursorY += gap + 4;
        }
      }

      if (orderFit.lines.length > 0) {
        ctx.font = `bold ${orderFit.fontSize}px ${FONT_STACK}`;
        ctx.fillStyle = '#D4AF37';
        for (const line of orderFit.lines) {
          ctx.fillText(line, innerTextX, cursorY, innerW);
          cursorY += orderFit.lineHeight;
        }
      }
    }
  } else {
    // 'promo' (تخفیفی) template: photo + adjustable full dark scrim + prominent badge & offer card
    drawPhotoCover(0, 0, w, h);

    if (scrimAlpha > 0) {
      ctx.fillStyle = `rgba(9, 9, 11, ${(scrimAlpha * 0.85).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Gold decorative corner frame
    const inset = Math.round(w * 0.045);
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.5)';
    ctx.lineWidth = 3;
    ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);

    // Top promo badge (only rendered when non-empty)
    if (text.badgeText) {
      const badgeFit = fitWrappedText(
        text.badgeText,
        maxTextW - 64,
        140,
        Math.round(w * 0.046),
        24,
        1.3,
        measureWithFont('bold'),
      );
      const badgeH = badgeFit.totalHeight + 34;
      const badgeY = inset + Math.round(h * 0.045);

      drawRoundedRect(ctx, padX, badgeY, maxTextW, badgeH, 24);
      ctx.fillStyle = '#B91C1C';
      ctx.fill();
      ctx.strokeStyle = '#F0DEC0';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font = `bold ${badgeFit.fontSize}px ${FONT_STACK}`;
      ctx.fillStyle = '#FAF3E3';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      let by = badgeY + 17;
      for (const line of badgeFit.lines) {
        ctx.fillText(line, w / 2, by, maxTextW - 48);
        by += badgeFit.lineHeight;
      }
    }

    // Bottom offer card (only rendered when title/subtitle/orderText exists)
    if (text.title || text.subtitle || text.orderText) {
      const cardPadX = padX + 24;
      const cardW = w - padX * 2;
      const cardInnerW = cardW - 64;
      const maxCardH = Math.round(h * 0.46);

      const titleFit = fitWrappedText(
        text.title,
        cardInnerW,
        Math.round(maxCardH * 0.42),
        Math.round(w * 0.064),
        30,
        1.32,
        measureWithFont('bold'),
      );
      const subtitleFit = fitWrappedText(
        text.subtitle,
        cardInnerW,
        Math.round(maxCardH * 0.3),
        Math.round(w * 0.035),
        22,
        1.42,
        measureWithFont('normal'),
      );
      const orderFit = fitWrappedText(
        text.orderText,
        cardInnerW - 24,
        Math.round(maxCardH * 0.24),
        Math.round(w * 0.034),
        20,
        1.35,
        measureWithFont('bold'),
      );

      const gap = 18;
      const orderBoxH = orderFit.lines.length > 0 ? orderFit.totalHeight + 32 : 0;
      const cardContentH =
        (titleFit.lines.length > 0 ? titleFit.totalHeight + (subtitleFit.lines.length > 0 || orderBoxH > 0 ? gap : 0) : 0) +
        (subtitleFit.lines.length > 0 ? subtitleFit.totalHeight + (orderBoxH > 0 ? gap + 8 : 0) : 0) +
        orderBoxH;

      const cardH = cardContentH + 64;
      const cardY = Math.max(inset + 180, h - inset - Math.round(h * 0.04) - cardH);

      drawRoundedRect(ctx, padX, cardY, cardW, cardH, 28);
      ctx.fillStyle = `rgba(14, 12, 10, ${Math.max(0.45, Math.min(0.92, scrimAlpha + 0.2)).toFixed(3)})`;
      ctx.fill();
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      let cursorY = cardY + 32;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';

      if (titleFit.lines.length > 0) {
        ctx.font = `bold ${titleFit.fontSize}px ${FONT_STACK}`;
        ctx.fillStyle = '#FAF3E3';
        for (const line of titleFit.lines) {
          ctx.fillText(line, w / 2, cursorY, cardInnerW);
          cursorY += titleFit.lineHeight;
        }
        if (subtitleFit.lines.length > 0 || orderBoxH > 0) {
          cursorY += gap;
        }
      }

      if (subtitleFit.lines.length > 0) {
        ctx.font = `normal ${subtitleFit.fontSize}px ${FONT_STACK}`;
        ctx.fillStyle = '#E6D6B8';
        for (const line of subtitleFit.lines) {
          ctx.fillText(line, w / 2, cursorY, cardInnerW);
          cursorY += subtitleFit.lineHeight;
        }
        if (orderBoxH > 0) {
          cursorY += gap + 8;
        }
      }

      if (orderFit.lines.length > 0) {
        drawRoundedRect(ctx, cardPadX, cursorY, cardW - 48, orderBoxH, 18);
        ctx.fillStyle = '#D4AF37';
        ctx.fill();

        ctx.font = `bold ${orderFit.fontSize}px ${FONT_STACK}`;
        ctx.fillStyle = '#09090B';
        let oy = cursorY + 16;
        for (const line of orderFit.lines) {
          ctx.fillText(line, w / 2, oy, cardW - 72);
          oy += orderFit.lineHeight;
        }
      }
    }
  }

  ctx.restore();
}
