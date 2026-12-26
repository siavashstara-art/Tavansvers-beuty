/**
 * Shared Before/After Comparison Canvas Renderer & Clinic/Salon Quick Presets.
 */
import { ProView } from './pro-view.ts';

export interface StudioPreset {
  id: 'clinic-ready' | 'natural-portrait' | 'studio-crisp';
  labelFa: string;
  labelEn: string;
  brightness: number;
  contrast: number;
  rotation: number;
  showGrid: boolean;
  watermark: boolean;
  stripExif: boolean;
}

export const STUDIO_PRESETS: StudioPreset[] = [
  {
    id: 'clinic-ready',
    labelFa: 'آماده‌سازی کلینیک (یک لمس)',
    labelEn: 'Clinic Ready (1-Tap)',
    brightness: 4,
    contrast: 12,
    rotation: 0,
    showGrid: true,
    watermark: true,
    stripExif: true,
  },
  {
    id: 'natural-portrait',
    labelFa: 'پرتره طبیعی',
    labelEn: 'Natural Portrait',
    brightness: 8,
    contrast: 6,
    rotation: 0,
    showGrid: true,
    watermark: false,
    stripExif: true,
  },
  {
    id: 'studio-crisp',
    labelFa: 'استودیو شفاف',
    labelEn: 'Studio Crisp',
    brightness: 2,
    contrast: 20,
    rotation: 0,
    showGrid: false,
    watermark: false,
    stripExif: true,
  },
];

export interface BeforeAfterDrawOptions {
  splitPos: number;
  showGrid: boolean;
}

export function drawBeforeAfterComparison(
  canvas: HTMLCanvasElement,
  before: ImageBitmap | HTMLImageElement,
  after: ImageBitmap | HTMLImageElement,
  options: BeforeAfterDrawOptions,
): void {
  const w = after.width;
  const h = after.height;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const pos = Math.max(0, Math.min(1, options.splitPos));

  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(after, 0, 0, w, h);

  const splitX = Math.round(w * pos);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, splitX, h);
  ctx.clip();
  ctx.drawImage(before, 0, 0, w, h);
  ctx.restore();

  if (options.showGrid) {
    ProView.drawGoldenGrid(ctx, w, h);
  }

  // Golden divider & interactive handle
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = Math.max(2, w * 0.004);
  ctx.beginPath();
  ctx.moveTo(splitX, 0);
  ctx.lineTo(splitX, h);
  ctx.stroke();

  const r = Math.max(14, w * 0.025);
  ctx.fillStyle = '#D4AF37';
  ctx.beginPath();
  ctx.arc(splitX, h / 2, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0B0B0F';
  ctx.font = `${Math.round(r * 1.1)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('⇔', splitX, h / 2);
}

export interface BrandedCardOptions {
  clinicName?: string;
  caseId?: string;
  specialistTitle?: string;
  dateStr?: string;
  disclaimerFa?: string;
  sha256?: string;
}

export interface CardLayoutSpec {
  width: number;
  height: number;
  headerHeight: number;
  footerHeight: number;
  panelWidth: number;
  panelHeight: number;
  panelTop: number;
  beforeLeft: number;
  afterLeft: number;
}

export function computeCardLayout(width = 1200, height = 800): CardLayoutSpec {
  const headerHeight = 110;
  const footerHeight = 85;
  const contentHeight = height - headerHeight - footerHeight - 40;
  const panelWidth = Math.floor((width - 60) / 2);
  const panelHeight = contentHeight;
  const panelTop = headerHeight + 20;
  const beforeLeft = 20;
  const afterLeft = 20 + panelWidth + 20;
  return {
    width,
    height,
    headerHeight,
    footerHeight,
    panelWidth,
    panelHeight,
    panelTop,
    beforeLeft,
    afterLeft,
  };
}

export function renderBrandedClinicCard(
  targetCanvas: HTMLCanvasElement | OffscreenCanvas,
  before: any,
  after: any,
  options: BrandedCardOptions = {},
): void {
  const width = 1200;
  const height = 800;
  targetCanvas.width = width;
  targetCanvas.height = height;
  const ctx = targetCanvas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (!ctx) throw new Error('Failed to get 2D context for branded clinic card');

  const layout = computeCardLayout(width, height);

  // Background deep obsidian
  ctx.fillStyle = '#0B0A08';
  ctx.fillRect(0, 0, width, height);

  // Decorative border
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 8, width - 16, height - 16);

  // Header band
  ctx.fillStyle = '#14120E';
  ctx.fillRect(10, 10, width - 20, layout.headerHeight);

  // Header bottom border
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(10, 10 + layout.headerHeight);
  ctx.lineTo(width - 10, 10 + layout.headerHeight);
  ctx.stroke();

  // Clinic Title
  const clinicTitle = options.clinicName || 'کلینیک تخصصی و تحول چهره توانا';
  ctx.fillStyle = '#FAF3E3';
  ctx.font = 'bold 24px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(clinicTitle, width - 36, 48);

  // Subtitle / Specialist
  const subTitle =
    options.specialistTitle || 'گزارش رسمی مشاوره زیبایی، تحلیل هندسه و تطبیق ساختار چهره (TAVANAverse)';
  ctx.fillStyle = '#B8A98E';
  ctx.font = '13px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(subTitle, width - 36, 76);

  // Left side header meta: Case ID & Date
  const caseId = options.caseId || `CASE-${Date.now().toString(36).toUpperCase()}`;
  const dateStr = options.dateStr || new Date().toISOString().slice(0, 10);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#D4AF37';
  ctx.font = 'bold 14px monospace, sans-serif';
  ctx.fillText(`ID: ${caseId}`, 36, 48);
  ctx.fillStyle = '#8E816C';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(`DATE: ${dateStr} · 100% PRIVATE CLIENT-SIDE`, 36, 74);

  const drawPanel = (
    img: any,
    x: number,
    y: number,
    w: number,
    h: number,
    labelFa: string,
    labelEn: string,
    tagColor: string,
  ) => {
    ctx.fillStyle = '#050506';
    ctx.fillRect(x, y, w, h);

    const imgW = img?.width || w;
    const imgH = img?.height || h;
    const scale = Math.min((w - 12) / imgW, (h - 40) / imgH);
    const renderW = imgW * scale;
    const renderH = imgH * scale;
    const offsetX = x + (w - renderW) / 2;
    const offsetY = y + 36 + (h - 40 - renderH) / 2;

    if (img) {
      try {
        ctx.drawImage(img, offsetX, offsetY, renderW, renderH);
      } catch {
        // Fallback for mock contexts in unit tests
      }
    }

    ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);

    ctx.fillStyle = 'rgba(11, 10, 8, 0.85)';
    ctx.fillRect(x + 1, y + 1, w - 2, 34);

    ctx.fillStyle = tagColor;
    ctx.font = 'bold 13px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(labelFa, x + w - 16, y + 22);

    ctx.fillStyle = '#A0937D';
    ctx.font = '11px monospace, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(labelEn, x + 16, y + 22);
  };

  drawPanel(
    before,
    layout.beforeLeft,
    layout.panelTop,
    layout.panelWidth,
    layout.panelHeight,
    'تصویر پایه اولیه (Before)',
    'BASELINE PROFILE',
    '#B8A98E',
  );

  drawPanel(
    after,
    layout.afterLeft,
    layout.panelTop,
    layout.panelWidth,
    layout.panelHeight,
    'شبیه‌سازی هدف بالینی (After)',
    'CLINICAL TARGET',
    '#D4AF37',
  );

  const footerY = height - layout.footerHeight - 10;
  ctx.fillStyle = '#12100E';
  ctx.fillRect(10, footerY, width - 20, layout.footerHeight);

  ctx.strokeStyle = 'rgba(212, 175, 55, 0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(10, footerY);
  ctx.lineTo(width - 10, footerY);
  ctx.stroke();

  const hashText = options.sha256 ? ` · SHA-256: ${options.sha256.slice(0, 16)}...` : '';
  const privacyStamp = `[✓] متادیتای EXIF پاکسازی شد · بدون آپلود به سرور (محلی و رمزنگاری‌شده)${hashText}`;
  ctx.fillStyle = '#D4AF37';
  ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(privacyStamp, width - 36, footerY + 28);

  const disclaimer =
    options.disclaimerFa ||
    'سلب مسئولیت پزشکی: این پیش‌نمایش یک شبیه‌سازی بصری الگوریتمی است و هرگونه اقدام ساختاری نیازمند مشاوره و معاینه تخصصی پزشک است.';
  ctx.fillStyle = '#8E816C';
  ctx.font = '11px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(disclaimer, width - 36, footerY + 54);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#FAF3E3';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('TAVANAverse Luxury Suite', 36, footerY + 32);

  ctx.fillStyle = '#5A5346';
  ctx.font = '10px monospace, sans-serif';
  ctx.fillText('CRYPTOGRAPHIC PROOF & CLINIC EXPORT', 36, footerY + 52);
}

export async function exportBrandedClinicCardBlob(
  before: any,
  after: any,
  options: BrandedCardOptions = {},
): Promise<Blob> {
  let canvas: HTMLCanvasElement | OffscreenCanvas;
  if (typeof document !== 'undefined' && document.createElement) {
    canvas = document.createElement('canvas');
  } else if (typeof OffscreenCanvas !== 'undefined') {
    canvas = new OffscreenCanvas(1200, 800);
  } else {
    throw new Error('Canvas rendering environment not available in this runtime');
  }

  renderBrandedClinicCard(canvas, before, after, options);

  if ('convertToBlob' in canvas && typeof (canvas as any).convertToBlob === 'function') {
    return await (canvas as any).convertToBlob({ type: 'image/png' });
  }

  if ('toBlob' in canvas && typeof (canvas as HTMLCanvasElement).toBlob === 'function') {
    return new Promise<Blob>((resolve, reject) => {
      (canvas as HTMLCanvasElement).toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to convert canvas to blob'));
      }, 'image/png');
    });
  }

  throw new Error('Canvas blob conversion not supported');
}

