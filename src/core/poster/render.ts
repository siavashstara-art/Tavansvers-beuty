/**
 * TAVANAverse Beauty — Offline Poster Generator Core (5 Templates)
 *
 * Pure layout math + Canvas 2D renderer supporting:
 * - 5 templates: overlay (روی عکس), magazine (مجله‌ای), promo (تخفیفی),
 *                before-after (قبل و بعد), pricelist (لیست قیمت)
 * - 3 sizes: 1:1 (1080×1080), 4:5 (1080×1350), 9:16 (1080×1920)
 * - Optional fields: salonName, logo, title, subtitle, priceText, phoneText, orderText, badgeText
 *   (empty fields omitted cleanly — no empty boxes or gaps)
 * - Ready-made Persian promo copy presets (offline, zero AI needed)
 * - Adjustable backdrop darkness (scrim) behind text (0..100%)
 * - Safe Persian/RTL word-wrapping so long text never gets squished or clipped
 *
 * Runs 100% offline. Never uploads photos or requires external APIs.
 */

export type PosterTemplateId =
  | 'overlay'
  | 'magazine'
  | 'promo'
  | 'before-after'
  | 'pricelist';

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

export interface PosterCopyPreset {
  id: string;
  labelFa: string;
  labelEn: string;
  template: PosterTemplateId;
  badgeText: string;
  title: string;
  subtitle: string;
  priceText: string;
  orderText: string;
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
  { id: 'before-after', labelFa: 'قبل و بعد', labelEn: 'Before/After' },
  { id: 'pricelist', labelFa: 'لیست قیمت', labelEn: 'Price List' },
];

export const POSTER_COPY_PRESETS: readonly PosterCopyPreset[] = [
  {
    id: 'salon-offer',
    labelFa: 'تخفیف فصلی سالن',
    labelEn: 'Seasonal Offer',
    template: 'promo',
    badgeText: '۲۰٪ تخفیف ویژه',
    title: 'جشنواره زیبایی و استایل این هفته',
    subtitle: 'رنگ و لایت، کراتین و میکاپ تخصصی با مواد اورجینال',
    priceText: 'شروع از ۱,۵۰۰,۰۰۰ تومان',
    orderText: 'رزرو نوبت از طریق دایرکت یا واتساپ',
  },
  {
    id: 'clinic-transform',
    labelFa: 'مقایسه قبل و بعد',
    labelEn: 'Before / After',
    template: 'before-after',
    badgeText: '',
    title: 'تغییر طبیعی و هماهنگ با چهره شما',
    subtitle: 'تصویر بصری جهت مشاوره — نتیجه واقعی به ویژگی‌های فردی بستگی دارد.',
    priceText: 'مشاوره تخصصی با وقت قبلی',
    orderText: 'برای هماهنگی نوبت تماس بگیرید',
  },
  {
    id: 'editorial-look',
    labelFa: 'پوستر لوکس مجله‌ای',
    labelEn: 'Editorial Luxury',
    template: 'magazine',
    badgeText: '',
    title: 'زیبایی ماندگار، با امضای اختصاصی',
    subtitle: 'طراحی استایل و میکاپ متناسب با نور، چهره و سلیقه شما',
    priceText: '',
    orderText: 'پذیرش با رزرو قبلی',
  },
  {
    id: 'price-card',
    labelFa: 'کارت لیست قیمت',
    labelEn: 'Price Menu',
    template: 'pricelist',
    badgeText: '',
    title: 'تعرفه خدمات تخصصی',
    subtitle:
      'اصلاح و ابرو: ۲۵۰ هزار تومان\nمیکاپ روزانه: ۱,۲۰۰ هزار تومان\nپکیج عروس VIP: تماس بگیرید\nرنگ و لایت: شروع از ۲,۵۰۰ هزار تومان',
    priceText: 'تخفیف ۱۰٪ برای رزرو آنلاین',
    orderText: 'همین حالا نوبت خود را ثبت کنید',
  },
];

export interface PosterOptions {
  template: PosterTemplateId;
  size: PosterSizeId;
  salonName?: string;
  title?: string;
  subtitle?: string;
  priceText?: string;
  phoneText?: string;
  orderText?: string;
  /** Used on the 'promo' template (e.g. "۲۰٪ تخفیف ویژه") */
  badgeText?: string;
  /** 0 (transparent) to 100 (strong dark scrim) */
  scrimDarkness: number;
  rtl?: boolean;
}

export interface PosterImages {
  main?: HTMLCanvasElement | ImageBitmap | null;
  after?: HTMLCanvasElement | ImageBitmap | null;
  logo?: HTMLCanvasElement | ImageBitmap | null;
}

export interface CoverCropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export interface PosterTextContent {
  salonName: string;
  title: string;
  subtitle: string;
  priceText: string;
  phoneText: string;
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
  options: Pick<
    PosterOptions,
    'template' | 'salonName' | 'title' | 'subtitle' | 'priceText' | 'phoneText' | 'orderText' | 'badgeText'
  >,
): PosterTextContent {
  const salonName = (options.salonName ?? '').trim();
  const title = (options.title ?? '').trim();
  const subtitle = (options.subtitle ?? '').trim();
  const priceText = (options.priceText ?? '').trim();
  const phoneText = (options.phoneText ?? '').trim();
  const orderText = (options.orderText ?? '').trim();
  const badgeText = options.template === 'promo' ? (options.badgeText ?? '').trim() : '';

  return {
    salonName,
    title,
    subtitle,
    priceText,
    phoneText,
    orderText,
    badgeText,
    hasAnyText: Boolean(salonName || title || subtitle || priceText || phoneText || orderText || badgeText),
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
    return { sx: (safeSW - sw) / 2, sy: 0, sw, sh: safeSH };
  }

  const sh = safeSW / dstRatio;
  return { sx: 0, sy: (safeSH - sh) / 2, sw: safeSW, sh };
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

      if (measureWidth(word) <= maxWidth) {
        currentLine = word;
        continue;
      }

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

export function renderPosterCanvas(
  targetCanvas: HTMLCanvasElement,
  sourceInput: HTMLCanvasElement | ImageBitmap | PosterImages | null,
  options: PosterOptions,
): void {
  const images: PosterImages =
    sourceInput && ('main' in sourceInput || 'after' in sourceInput || 'logo' in sourceInput)
      ? (sourceInput as PosterImages)
      : { main: sourceInput as HTMLCanvasElement | ImageBitmap | null };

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

  ctx.fillStyle = '#0B0A08';
  ctx.fillRect(0, 0, w, h);

  const measureWithFont = (weight: string) => (str: string, fontSize: number) => {
    ctx.font = `${weight} ${fontSize}px ${FONT_STACK}`;
    return ctx.measureText(str).width;
  };

  const drawCover = (
    img: HTMLCanvasElement | ImageBitmap | null | undefined,
    x: number,
    y: number,
    pw: number,
    ph: number,
  ) => {
    if (!img) {
      const bg = ctx.createLinearGradient(x, y, x + pw, y + ph);
      bg.addColorStop(0, '#1B1712');
      bg.addColorStop(1, '#0D0B09');
      ctx.fillStyle = bg;
      ctx.fillRect(x, y, pw, ph);
      return;
    }
    const crop = computeCoverCrop(img.width, img.height, pw, ph);
    ctx.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, x, y, pw, ph);
  };

  const drawContainLogo = (x: number, y: number, maxSize: number) => {
    const logo = images.logo;
    if (!logo || logo.width <= 0 || logo.height <= 0) return;
    const scale = Math.min(maxSize / logo.width, maxSize / logo.height);
    const lw = logo.width * scale;
    const lh = logo.height * scale;
    ctx.save();
    drawRoundedRect(ctx, x, y, maxSize, maxSize, 14);
    ctx.fillStyle = 'rgba(11, 10, 8, 0.72)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.drawImage(logo, x + (maxSize - lw) / 2, y + (maxSize - lh) / 2, lw, lh);
    ctx.restore();
  };

  const drawHeaderBar = (topY: number, padX: number) => {
    if (!images.logo && !text.salonName) return topY;
    const logoSize = images.logo ? 78 : 0;
    const barH = Math.max(logoSize, text.salonName ? 60 : 0);

    if (images.logo) {
      const lx = rtl ? w - padX - logoSize : padX;
      drawContainLogo(lx, topY, logoSize);
    }

    if (text.salonName) {
      const availW = w - padX * 2 - (images.logo ? logoSize + 20 : 0);
      const tx = rtl
        ? w - padX - (images.logo ? logoSize + 20 : 0)
        : padX + (images.logo ? logoSize + 20 : 0);
      ctx.save();
      ctx.font = `bold ${Math.round(w * 0.032)}px ${FONT_STACK}`;
      ctx.fillStyle = '#FAF3E3';
      ctx.textAlign = rtl ? 'right' : 'left';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.65)';
      ctx.shadowBlur = 8;
      ctx.fillText(text.salonName, tx, topY + barH / 2, availW);
      ctx.restore();
    }
    return topY + barH + 20;
  };

  const padX = Math.round(w * 0.072);
  const maxTextW = w - padX * 2;
  const textX = rtl ? w - padX : padX;
  const textAlign: CanvasTextAlign = rtl ? 'right' : 'left';

  if (options.template === 'before-after') {
    const headerBottom = drawHeaderBar(Math.round(h * 0.045), padX);
    const topY = Math.max(Math.round(h * 0.07), headerBottom + 8);
    const footerReserve = text.title || text.subtitle || text.priceText || text.phoneText || text.orderText
      ? Math.round(h * (options.size === '9:16' ? 0.28 : options.size === '4:5' ? 0.31 : 0.34))
      : Math.round(h * 0.05);
    const photoAreaH = Math.max(240, h - topY - footerReserve - 24);
    const gap = 16;
    const panelW = Math.floor((maxTextW - gap) / 2);

    // Side-by-side Before / After (left = before, right = after)
    const drawLabeledPanel = (
      img: HTMLCanvasElement | ImageBitmap | null | undefined,
      px: number,
      label: string,
      accent: string,
    ) => {
      ctx.save();
      drawRoundedRect(ctx, px, topY, panelW, photoAreaH, 20);
      ctx.clip();
      drawCover(img, px, topY, panelW, photoAreaH);
      ctx.restore();

      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, px, topY, panelW, photoAreaH, 20);
      ctx.stroke();

      // Label pill
      drawRoundedRect(ctx, px + 18, topY + 18, 130, 46, 12);
      ctx.fillStyle = 'rgba(11, 10, 8, 0.85)';
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.font = `bold 24px ${FONT_STACK}`;
      ctx.fillStyle = accent;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, px + 83, topY + 41);
    };

    drawLabeledPanel(images.main, padX, rtl ? 'قبل' : 'BEFORE', '#C8B99E');
    drawLabeledPanel(images.after ?? images.main, padX + panelW + gap, rtl ? 'بعد' : 'AFTER', '#D4AF37');

    // Bottom info card
    const panelY = topY + photoAreaH + 22;
    const panelH = h - Math.round(h * 0.04) - panelY;
    if (panelH > 60 && (text.title || text.subtitle || text.priceText || text.phoneText || text.orderText)) {
      drawRoundedRect(ctx, padX, panelY, maxTextW, panelH, 22);
      ctx.fillStyle = `rgba(18, 16, 14, ${Math.max(0.55, scrimAlpha).toFixed(3)})`;
      ctx.fill();
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.4)';
      ctx.lineWidth = 2;
      ctx.stroke();

      let cy = panelY + 26;
      const innerW = maxTextW - 48;
      const availH = Math.max(60, panelH - 52);

      const titleFit = fitWrappedText(text.title, innerW, Math.round(availH * 0.36), 44, 24, 1.3, measureWithFont('bold'));
      const subFit = fitWrappedText(text.subtitle, innerW, Math.round(availH * 0.28), 28, 18, 1.38, measureWithFont('normal'));
      const ctaLine = [text.priceText, text.phoneText].filter(Boolean).join('  |  ');
      const orderFit = fitWrappedText(text.orderText, innerW, Math.round(availH * 0.22), 26, 18, 1.3, measureWithFont('bold'));

      ctx.textAlign = textAlign;
      ctx.textBaseline = 'top';
      const innerX = rtl ? padX + maxTextW - 24 : padX + 24;

      if (titleFit.lines.length > 0) {
        ctx.font = `bold ${titleFit.fontSize}px ${FONT_STACK}`;
        ctx.fillStyle = '#FAF3E3';
        for (const line of titleFit.lines) {
          ctx.fillText(line, innerX, cy, innerW);
          cy += titleFit.lineHeight;
        }
        cy += 10;
      }
      if (subFit.lines.length > 0) {
        ctx.font = `normal ${subFit.fontSize}px ${FONT_STACK}`;
        ctx.fillStyle = '#D6C4A4';
        for (const line of subFit.lines) {
          ctx.fillText(line, innerX, cy, innerW);
          cy += subFit.lineHeight;
        }
        cy += 10;
      }
      if (ctaLine) {
        ctx.font = `bold 26px ${FONT_STACK}`;
        ctx.fillStyle = '#D4AF37';
        ctx.fillText(ctaLine, innerX, cy, innerW);
        cy += 38;
      }
      if (orderFit.lines.length > 0) {
        ctx.font = `bold ${orderFit.fontSize}px ${FONT_STACK}`;
        ctx.fillStyle = '#FAF3E3';
        for (const line of orderFit.lines) {
          ctx.fillText(line, innerX, cy, innerW);
          cy += orderFit.lineHeight;
        }
      }
    }
  } else if (options.template === 'pricelist') {
    // Luxury Price List Card
    const inset = Math.round(w * 0.05);
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.5)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);

    // Optional background photo dimmed by scrim slider
    if (images.main) {
      drawCover(images.main, inset + 2, inset + 2, w - (inset + 2) * 2, h - (inset + 2) * 2);
      ctx.fillStyle = `rgba(9, 9, 11, ${Math.max(0.45, scrimAlpha).toFixed(3)})`;
      ctx.fillRect(inset + 2, inset + 2, w - (inset + 2) * 2, h - (inset + 2) * 2);
    }

    let cy = drawHeaderBar(inset + 34, inset + 34);
    const contentW = w - (inset + 34) * 2;
    const cx = rtl ? w - inset - 34 : inset + 34;

    // Gold divider
    ctx.fillStyle = '#D4AF37';
    ctx.fillRect(inset + 34, cy, contentW, 3);
    cy += 34;

    const reserveBottom = (text.priceText ? 76 : 0) + (text.phoneText ? 54 : 0) + (text.orderText ? 84 : 0) + inset + 42;
    const bodyAvailH = Math.max(120, h - reserveBottom - cy);

    const titleFit = fitWrappedText(text.title, contentW, Math.round(bodyAvailH * 0.25), 54, 28, 1.3, measureWithFont('bold'));
    const subFit = fitWrappedText(text.subtitle, contentW, Math.round(bodyAvailH * 0.72), 34, 20, 1.65, measureWithFont('normal'));

    ctx.textAlign = textAlign;
    ctx.textBaseline = 'top';

    if (titleFit.lines.length > 0) {
      ctx.font = `bold ${titleFit.fontSize}px ${FONT_STACK}`;
      ctx.fillStyle = '#FAF3E3';
      for (const line of titleFit.lines) {
        ctx.fillText(line, cx, cy, contentW);
        cy += titleFit.lineHeight;
      }
      cy += 24;
    }

    if (subFit.lines.length > 0) {
      ctx.font = `normal ${subFit.fontSize}px ${FONT_STACK}`;
      ctx.fillStyle = '#EADCC3';
      for (const line of subFit.lines) {
        ctx.fillText(line, cx, cy, contentW);
        cy += subFit.lineHeight;
      }
    }

    let fy = h - inset - 34;
    if (text.orderText) {
      const boxH = 68;
      fy -= boxH;
      drawRoundedRect(ctx, inset + 34, fy, contentW, boxH, 16);
      ctx.fillStyle = '#D4AF37';
      ctx.fill();
      ctx.font = `bold 28px ${FONT_STACK}`;
      ctx.fillStyle = '#09090B';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text.orderText, w / 2, fy + boxH / 2, contentW - 32);
      fy -= 16;
    }
    if (text.phoneText) {
      fy -= 40;
      ctx.font = `bold 28px ${FONT_STACK}`;
      ctx.fillStyle = '#FAF3E3';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text.phoneText, w / 2, fy + 20, contentW);
      fy -= 12;
    }
    if (text.priceText) {
      fy -= 48;
      ctx.font = `bold 30px ${FONT_STACK}`;
      ctx.fillStyle = '#D4AF37';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text.priceText, w / 2, fy + 24, contentW);
    }
  } else if (options.template === 'overlay') {
    drawCover(images.main, 0, 0, w, h);

    if (scrimAlpha > 0) {
      const grad = ctx.createLinearGradient(0, h * 0.2, 0, h);
      grad.addColorStop(0, `rgba(9, 9, 11, ${(scrimAlpha * 0.14).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(9, 9, 11, ${(scrimAlpha * 0.68).toFixed(3)})`);
      grad.addColorStop(1, `rgba(9, 9, 11, ${scrimAlpha.toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    drawHeaderBar(Math.round(h * 0.045), padX);

    if (text.title || text.subtitle || text.priceText || text.phoneText || text.orderText) {
      const bottomMargin = Math.round(h * 0.068);
      const maxBlockH = Math.round(h * 0.5);

      const titleFit = fitWrappedText(text.title, maxTextW, Math.round(maxBlockH * 0.4), Math.round(w * 0.066), 30, 1.32, measureWithFont('bold'));
      const subtitleFit = fitWrappedText(text.subtitle, maxTextW, Math.round(maxBlockH * 0.3), Math.round(w * 0.035), 22, 1.42, measureWithFont('normal'));
      const metaLine = [text.priceText, text.phoneText].filter(Boolean).join('  ·  ');
      const metaFit = fitWrappedText(metaLine, maxTextW, 84, 30, 20, 1.35, measureWithFont('bold'));
      const orderFit = fitWrappedText(text.orderText, maxTextW - 56, 120, Math.round(w * 0.032), 20, 1.35, measureWithFont('bold'));

      const gap = Math.round(h * 0.016);
      const orderBoxH = orderFit.lines.length > 0 ? orderFit.totalHeight + 34 : 0;
      const totalStackH =
        (titleFit.lines.length > 0 ? titleFit.totalHeight + gap : 0) +
        (subtitleFit.lines.length > 0 ? subtitleFit.totalHeight + gap : 0) +
        (metaFit.lines.length > 0 ? metaFit.totalHeight + gap : 0) +
        orderBoxH;

      let cursorY = Math.max(Math.round(h * 0.14), h - bottomMargin - totalStackH);

      ctx.fillStyle = '#D4AF37';
      ctx.fillRect(rtl ? w - padX - 88 : padX, cursorY - 20, 88, 5);

      ctx.textAlign = textAlign;
      ctx.textBaseline = 'top';

      if (titleFit.lines.length > 0) {
        ctx.font = `bold ${titleFit.fontSize}px ${FONT_STACK}`;
        ctx.fillStyle = '#FAF3E3';
        for (const line of titleFit.lines) {
          ctx.fillText(line, textX, cursorY, maxTextW);
          cursorY += titleFit.lineHeight;
        }
        cursorY += gap;
      }

      if (subtitleFit.lines.length > 0) {
        ctx.font = `normal ${subtitleFit.fontSize}px ${FONT_STACK}`;
        ctx.fillStyle = '#E6D6B8';
        for (const line of subtitleFit.lines) {
          ctx.fillText(line, textX, cursorY, maxTextW);
          cursorY += subtitleFit.lineHeight;
        }
        cursorY += gap;
      }

      if (metaFit.lines.length > 0) {
        ctx.font = `bold ${metaFit.fontSize}px ${FONT_STACK}`;
        ctx.fillStyle = '#D4AF37';
        for (const line of metaFit.lines) {
          ctx.fillText(line, textX, cursorY, maxTextW);
          cursorY += metaFit.lineHeight;
        }
        cursorY += gap;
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
    const outerPad = Math.round(w * 0.055);
    const frameW = w - outerPad * 2;
    const hasBottom = Boolean(text.title || text.subtitle || text.priceText || text.phoneText || text.orderText);
    const textAreaRatio = hasBottom ? (options.size === '9:16' ? 0.28 : options.size === '4:5' ? 0.32 : 0.34) : 0;
    const headerTop = outerPad + 6;
    const headerBottom = images.logo || text.salonName
      ? drawHeaderBar(headerTop, outerPad + 8)
      : (() => {
          const topBandH = Math.round(h * 0.05);
          ctx.fillStyle = '#D4AF37';
          ctx.font = `bold ${Math.round(w * 0.022)}px ${FONT_STACK}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('TAVANAVERSE BEAUTY EDITION', w / 2, outerPad + topBandH / 2);
          return outerPad + topBandH;
        })();

    const photoY = headerBottom + 8;
    const bottomTextH = Math.round(h * textAreaRatio);
    const photoH = Math.max(200, h - outerPad - photoY - (hasBottom ? bottomTextH : 0));

    ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(outerPad - 12, outerPad - 12, frameW + 24, h - (outerPad - 12) * 2);

    drawCover(images.main, outerPad, photoY, frameW, photoH);

    if (scrimAlpha > 0) {
      const pGrad = ctx.createLinearGradient(0, photoY, 0, photoY + photoH);
      pGrad.addColorStop(0, 'rgba(11, 10, 8, 0)');
      pGrad.addColorStop(1, `rgba(11, 10, 8, ${(scrimAlpha * 0.45).toFixed(3)})`);
      ctx.fillStyle = pGrad;
      ctx.fillRect(outerPad, photoY, frameW, photoH);
    }

    if (hasBottom) {
      const panelY = photoY + photoH;
      const panelH = h - outerPad - panelY;
      ctx.fillStyle = `rgba(14, 12, 10, ${Math.max(0.28, scrimAlpha).toFixed(3)})`;
      ctx.fillRect(outerPad, panelY, frameW, panelH);

      const innerW = frameW - 56;
      const innerTextX = rtl ? outerPad + frameW - 28 : outerPad + 28;
      const availH = Math.max(80, panelH - 44);

      const titleFit = fitWrappedText(text.title, innerW, Math.round(availH * 0.4), Math.round(w * 0.056), 26, 1.32, measureWithFont('bold'));
      const subtitleFit = fitWrappedText(text.subtitle, innerW, Math.round(availH * 0.3), Math.round(w * 0.031), 20, 1.42, measureWithFont('normal'));
      const metaLine = [text.priceText, text.phoneText].filter(Boolean).join('  ·  ');
      const metaFit = fitWrappedText(metaLine, innerW, 70, 26, 18, 1.35, measureWithFont('bold'));
      const orderFit = fitWrappedText(text.orderText, innerW, Math.round(availH * 0.2), Math.round(w * 0.028), 18, 1.35, measureWithFont('bold'));

      const gap = 12;
      const totalStackH =
        (titleFit.lines.length > 0 ? titleFit.totalHeight + gap : 0) +
        (subtitleFit.lines.length > 0 ? subtitleFit.totalHeight + gap : 0) +
        (metaFit.lines.length > 0 ? metaFit.totalHeight + gap : 0) +
        orderFit.totalHeight;

      let cursorY = panelY + Math.max(20, (panelH - totalStackH) / 2);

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
        cursorY += gap;
      }
      if (subtitleFit.lines.length > 0) {
        ctx.font = `normal ${subtitleFit.fontSize}px ${FONT_STACK}`;
        ctx.fillStyle = '#D6C4A4';
        for (const line of subtitleFit.lines) {
          ctx.fillText(line, innerTextX, cursorY, innerW);
          cursorY += subtitleFit.lineHeight;
        }
        cursorY += gap;
      }
      if (metaFit.lines.length > 0) {
        ctx.font = `bold ${metaFit.fontSize}px ${FONT_STACK}`;
        ctx.fillStyle = '#D4AF37';
        for (const line of metaFit.lines) {
          ctx.fillText(line, innerTextX, cursorY, innerW);
          cursorY += metaFit.lineHeight;
        }
        cursorY += gap;
      }
      if (orderFit.lines.length > 0) {
        ctx.font = `bold ${orderFit.fontSize}px ${FONT_STACK}`;
        ctx.fillStyle = '#FAF3E3';
        for (const line of orderFit.lines) {
          ctx.fillText(line, innerTextX, cursorY, innerW);
          cursorY += orderFit.lineHeight;
        }
      }
    }
  } else {
    // 'promo' (تخفیفی)
    drawCover(images.main, 0, 0, w, h);

    if (scrimAlpha > 0) {
      ctx.fillStyle = `rgba(9, 9, 11, ${(scrimAlpha * 0.85).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }

    const inset = Math.round(w * 0.045);
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.5)';
    ctx.lineWidth = 3;
    ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);

    const afterHeaderY = drawHeaderBar(inset + 26, padX);

    if (text.badgeText) {
      const badgeFit = fitWrappedText(text.badgeText, maxTextW - 64, 140, Math.round(w * 0.046), 24, 1.3, measureWithFont('bold'));
      const badgeH = badgeFit.totalHeight + 34;
      const badgeY = Math.max(inset + 34, afterHeaderY + 10);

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

    if (text.title || text.subtitle || text.priceText || text.phoneText || text.orderText) {
      const cardPadX = padX + 24;
      const cardW = w - padX * 2;
      const cardInnerW = cardW - 64;
      const maxCardH = Math.round(h * 0.48);

      const titleFit = fitWrappedText(text.title, cardInnerW, Math.round(maxCardH * 0.36), Math.round(w * 0.062), 28, 1.32, measureWithFont('bold'));
      const subtitleFit = fitWrappedText(text.subtitle, cardInnerW, Math.round(maxCardH * 0.28), Math.round(w * 0.034), 22, 1.42, measureWithFont('normal'));
      const metaLine = [text.priceText, text.phoneText].filter(Boolean).join('  ·  ');
      const metaFit = fitWrappedText(metaLine, cardInnerW, 84, 30, 20, 1.35, measureWithFont('bold'));
      const orderFit = fitWrappedText(text.orderText, cardInnerW - 24, 120, Math.round(w * 0.034), 20, 1.35, measureWithFont('bold'));

      const gap = 16;
      const orderBoxH = orderFit.lines.length > 0 ? orderFit.totalHeight + 32 : 0;
      const cardContentH =
        (titleFit.lines.length > 0 ? titleFit.totalHeight + gap : 0) +
        (subtitleFit.lines.length > 0 ? subtitleFit.totalHeight + gap : 0) +
        (metaFit.lines.length > 0 ? metaFit.totalHeight + gap : 0) +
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
        cursorY += gap;
      }
      if (subtitleFit.lines.length > 0) {
        ctx.font = `normal ${subtitleFit.fontSize}px ${FONT_STACK}`;
        ctx.fillStyle = '#E6D6B8';
        for (const line of subtitleFit.lines) {
          ctx.fillText(line, w / 2, cursorY, cardInnerW);
          cursorY += subtitleFit.lineHeight;
        }
        cursorY += gap;
      }
      if (metaFit.lines.length > 0) {
        ctx.font = `bold ${metaFit.fontSize}px ${FONT_STACK}`;
        ctx.fillStyle = '#D4AF37';
        for (const line of metaFit.lines) {
          ctx.fillText(line, w / 2, cursorY, cardInnerW);
          cursorY += metaFit.lineHeight;
        }
        cursorY += gap;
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
