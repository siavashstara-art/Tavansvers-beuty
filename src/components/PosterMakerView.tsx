import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ImagePlus,
  LayoutTemplate,
  Share2,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  Trash2,
  Bookmark,
} from 'lucide-react';
import {
  canvasToExportBlob,
  decodeNormalizedPhoto,
  type DecodedPhoto,
} from '../core/photo/adjust.ts';
import {
  isNativeCapacitorRuntime,
  saveOrSharePhoto,
} from '../core/photo/save.ts';
import {
  POSTER_COPY_PRESETS,
  POSTER_SIZES,
  POSTER_TEMPLATES,
  renderPosterCanvas,
  type PosterCopyPreset,
  type PosterSizeId,
  type PosterTemplateId,
} from '../core/poster/render.ts';

import {
  clearSalonBranding,
  loadSalonBranding,
  saveSalonBranding,
} from '../core/poster/branding.ts';

interface PosterMakerViewProps {
  localeCode: string;
  incomingFile?: { file: File; nonce: number } | null;
}

const MAX_SAVED_LOGO_DIM = 256;
const MAX_SAVED_LOGO_LEN = 350_000;

function encodeLogoForStorage(source: HTMLCanvasElement): string | null {
  const scale = Math.min(1, MAX_SAVED_LOGO_DIM / Math.max(source.width, source.height, 1));
  const w = Math.max(1, Math.round(source.width * scale));
  const h = Math.max(1, Math.round(source.height * scale));
  const scratch = document.createElement('canvas');
  scratch.width = w;
  scratch.height = h;
  try {
    const ctx = scratch.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(source, 0, 0, w, h);
    const png = scratch.toDataURL('image/png');
    if (png.length <= MAX_SAVED_LOGO_LEN) return png;
    const jpg = scratch.toDataURL('image/jpeg', 0.85);
    return jpg.length <= MAX_SAVED_LOGO_LEN ? jpg : null;
  } catch {
    return null;
  } finally {
    scratch.width = 0;
    scratch.height = 0;
  }
}

export function PosterMakerView({ localeCode, incomingFile }: PosterMakerViewProps) {
  const isFa = localeCode === 'fa';
  const isNative = isNativeCapacitorRuntime();

  const [photo, setPhoto] = useState<DecodedPhoto | null>(null);
  const [afterPhoto, setAfterPhoto] = useState<DecodedPhoto | null>(null);
  const [logoPhoto, setLogoPhoto] = useState<DecodedPhoto | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [template, setTemplate] = useState<PosterTemplateId>('overlay');
  const [size, setSize] = useState<PosterSizeId>('4:5');
  const [salonName, setSalonName] = useState<string>(() => loadSalonBranding().salonName);
  const [title, setTitle] = useState<string>('');
  const [subtitle, setSubtitle] = useState<string>('');
  const [priceText, setPriceText] = useState<string>('');
  const [phoneText, setPhoneText] = useState<string>(() => loadSalonBranding().phoneText);
  const [orderText, setOrderText] = useState<string>('');
  const [badgeText, setBadgeText] = useState<string>('');
  const [scrimDarkness, setScrimDarkness] = useState<number>(62);
  const [hasSavedBranding, setHasSavedBranding] = useState<boolean>(() => {
    const saved = loadSalonBranding();
    return Boolean(saved.salonName || saved.phoneText || saved.logoDataUrl);
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mainPhotoRef = useRef<DecodedPhoto | null>(null);
  const afterPhotoRef = useRef<DecodedPhoto | null>(null);
  const logoPhotoRef = useRef<DecodedPhoto | null>(null);
  const mainInputRef = useRef<HTMLInputElement | null>(null);
  const afterInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const handledNonceRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      mainPhotoRef.current?.dispose();
      afterPhotoRef.current?.dispose();
      logoPhotoRef.current?.dispose();
    };
  }, []);

  // Restore saved salon logo (if any) once on mount
  useEffect(() => {
    const saved = loadSalonBranding();
    if (!saved.logoDataUrl) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(saved.logoDataUrl!);
        const blob = await res.blob();
        if (cancelled) return;
        const file = new File([blob], 'salon_logo.png', { type: blob.type || 'image/png' });
        const decoded = await decodeNormalizedPhoto(file, 512, 512 * 512);
        if (cancelled) {
          decoded.dispose();
          return;
        }
        logoPhotoRef.current?.dispose();
        logoPhotoRef.current = decoded;
        setLogoPhoto(decoded);
      } catch {
        // Ignore corrupt saved logo data URL
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const drawPosterPreview = useCallback(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    try {
      renderPosterCanvas(
        canvas,
        {
          main: mainPhotoRef.current?.sourceCanvas ?? null,
          after: afterPhotoRef.current?.sourceCanvas ?? null,
          logo: logoPhotoRef.current?.sourceCanvas ?? null,
        },
        {
          template,
          size,
          salonName,
          title,
          subtitle,
          priceText,
          phoneText,
          orderText,
          badgeText,
          scrimDarkness,
          rtl: isFa,
        },
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    }
  }, [template, size, salonName, title, subtitle, priceText, phoneText, orderText, badgeText, scrimDarkness, isFa]);

  useEffect(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      drawPosterPreview();
    });
  }, [photo, afterPhoto, logoPhoto, drawPosterPreview]);

  const decodeIntoSlot = useCallback(
    async (file: File, slot: 'main' | 'after' | 'logo', fromHandoff = false) => {
      setErrorMsg(null);
      setStatusMsg(null);
      if (!file.type.startsWith('image/') && !/\.(jpe?g|png|webp|gif|bmp)$/i.test(file.name)) {
        setErrorMsg(
          isFa ? 'فایل انتخاب‌شده تصویر معتبری نیست.' : 'Selected file is not a valid image.',
        );
        return;
      }

      setLoading(true);
      try {
        const maxDim = slot === 'logo' ? 512 : 1600;
        const decoded = await decodeNormalizedPhoto(file, maxDim, maxDim * maxDim);
        if (slot === 'main') {
          mainPhotoRef.current?.dispose();
          mainPhotoRef.current = decoded;
          setPhoto(decoded);
          setFileName(file.name);
        } else if (slot === 'after') {
          afterPhotoRef.current?.dispose();
          afterPhotoRef.current = decoded;
          setAfterPhoto(decoded);
        } else {
          logoPhotoRef.current?.dispose();
          logoPhotoRef.current = decoded;
          setLogoPhoto(decoded);
        }
        setStatusMsg(
          fromHandoff
            ? isFa
              ? 'عکس آماده مستقیم به پوسترساز منتقل شد.'
              : 'Photo transferred directly into Poster Maker.'
            : isFa
              ? 'تصویر به‌صورت کاملاً آفلاین بارگذاری شد.'
              : 'Image loaded locally with zero uploads.',
        );
      } catch (err) {
        setErrorMsg(
          isFa
            ? `خطا در باز کردن تصویر: ${err instanceof Error ? err.message : String(err)}`
            : `Failed to decode image: ${err instanceof Error ? err.message : String(err)}`,
        );
      } finally {
        setLoading(false);
      }
    },
    [isFa],
  );

  useEffect(() => {
    if (!incomingFile || handledNonceRef.current === incomingFile.nonce) return;
    handledNonceRef.current = incomingFile.nonce;
    void decodeIntoSlot(incomingFile.file, 'main', true);
  }, [incomingFile, decodeIntoSlot]);

  const loadLocalImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    slot: 'main' | 'after' | 'logo',
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await decodeIntoSlot(file, slot, false);
  };

  const applyCopyPreset = (preset: PosterCopyPreset) => {
    setTemplate(preset.template);
    setBadgeText(preset.badgeText);
    setTitle(preset.title);
    setSubtitle(preset.subtitle);
    setPriceText(preset.priceText);
    setOrderText(preset.orderText);
    setStatusMsg(
      isFa ? `متن آماده «${preset.labelFa}» اعمال شد.` : `Applied preset "${preset.labelEn}".`,
    );
  };

  const clearLogo = () => {
    logoPhotoRef.current?.dispose();
    logoPhotoRef.current = null;
    setLogoPhoto(null);
  };

  const handleSaveBranding = () => {
    setErrorMsg(null);
    const logoDataUrl = logoPhotoRef.current
      ? encodeLogoForStorage(logoPhotoRef.current.sourceCanvas)
      : null;
    const ok = saveSalonBranding({ salonName, phoneText, logoDataUrl });
    if (ok) {
      setHasSavedBranding(Boolean(salonName.trim() || phoneText.trim() || logoDataUrl));
      setStatusMsg(
        logoPhotoRef.current && !logoDataUrl
          ? isFa
            ? 'نام و تلفن سالن ذخیره شد (حجم لوگو برای حافظه محلی زیاد بود).'
            : 'Saved salon name and phone (logo was too large for local storage).'
          : isFa
            ? 'برند سالن (نام، تلفن و لوگو) روی گوشی ذخیره شد.'
            : 'Salon branding saved locally on this device.',
      );
    } else {
      setErrorMsg(
        isFa
          ? 'ذخیره برند روی حافظه محلی انجام نشد.'
          : 'Could not save branding to local storage.',
      );
    }
  };

  const handleClearBranding = () => {
    clearSalonBranding();
    setHasSavedBranding(false);
    setStatusMsg(
      isFa ? 'برند ذخیره‌شده از حافظه دستگاه پاک شد.' : 'Saved salon branding cleared.',
    );
  };

  const handleReset = () => {
    setTemplate('overlay');
    setSize('4:5');
    setSalonName('');
    setTitle('');
    setSubtitle('');
    setPriceText('');
    setPhoneText('');
    setOrderText('');
    setBadgeText('');
    setScrimDarkness(62);
    setErrorMsg(null);
    setStatusMsg(isFa ? 'تنظیمات متن و قالب بازنشانی شد.' : 'Poster text and template reset.');
  };

  const handleExport = async () => {
    if (saving) return;
    setSaving(true);
    setErrorMsg(null);
    setStatusMsg(null);
    let exportCanvas: HTMLCanvasElement | null = null;
    try {
      exportCanvas = document.createElement('canvas');
      renderPosterCanvas(
        exportCanvas,
        {
          main: mainPhotoRef.current?.sourceCanvas ?? null,
          after: afterPhotoRef.current?.sourceCanvas ?? null,
          logo: logoPhotoRef.current?.sourceCanvas ?? null,
        },
        {
          template,
          size,
          salonName,
          title,
          subtitle,
          priceText,
          phoneText,
          orderText,
          badgeText,
          scrimDarkness,
          rtl: isFa,
        },
      );
      const blob = await canvasToExportBlob(exportCanvas, 'image/jpeg', 0.94);
      const sizeSlug = size.replace(':', 'x');
      const result = await saveOrSharePhoto(blob, {
        filename: `tavana_poster_${template}_${sizeSlug}_${Date.now()}.jpg`,
        title: isFa ? 'پوستر — تواناورس بیوتی' : 'Poster — TAVANAverse Beauty',
        dialogTitle: isFa ? 'ذخیره یا اشتراک‌گذاری پوستر' : 'Save or Share Poster',
        preferWebShare: true,
      });

      if (result.ok) {
        if (result.method === 'android-share') {
          setStatusMsg(
            isFa
              ? `پوستر ${result.filename} آماده شد و صفحه اشتراک‌گذاری اندروید باز شد.`
              : `Prepared ${result.filename} and opened Android share sheet.`,
          );
        } else if (result.method === 'web-share') {
          setStatusMsg(
            isFa
              ? `پوستر ${result.filename} از طریق منوی اشتراک‌گذاری ارسال شد.`
              : `Shared ${result.filename} via share sheet.`,
          );
        } else {
          setStatusMsg(
            isFa
              ? `پوستر ${result.filename} روی دستگاه ذخیره شد.`
              : `Downloaded ${result.filename} locally.`,
          );
        }
      } else if (result.cancelled) {
        setStatusMsg(isFa ? 'ذخیره یا اشتراک‌گذاری لغو شد.' : 'Save or share cancelled.');
      } else {
        setErrorMsg(
          isFa
            ? `ذخیره انجام نشد: ${result.error ?? 'خطای ناشناخته'}`
            : `Save failed: ${result.error ?? 'Unknown error'}`,
        );
      }
    } catch (err) {
      setErrorMsg(
        isFa
          ? `خطا در خروجی گرفتن: ${err instanceof Error ? err.message : String(err)}`
          : `Export failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    } finally {
      if (exportCanvas) {
        exportCanvas.width = 0;
        exportCanvas.height = 0;
      }
      setSaving(false);
    }
  };

  return (
    <div dir={isFa ? 'rtl' : 'ltr'} className="w-full max-w-2xl mx-auto space-y-4 pb-8">
      <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0D0B09] p-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <LayoutTemplate className="h-5 w-5 text-[#D4AF37] shrink-0" />
            <h1 className="text-lg sm:text-xl font-bold text-[#FAF3E3] truncate">
              {isFa ? 'پوسترساز آفلاین (۵ قالب)' : 'Offline Poster Maker (5 Templates)'}
            </h1>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300 whitespace-nowrap">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span>{isFa ? 'آفلاین · خروجی JPG' : 'Offline · JPG'}</span>
          </span>
        </div>
        <p className="text-xs text-[#B8A98E] leading-relaxed">
          {isFa
            ? 'نام سالن، لوگو، قیمت، تلفن، عکس قبل/بعد و متن‌های آماده همگی روی خود گوشی رسم می‌شوند. افکت زیبایی داخل پوستر نیست — ابتدا عکس را در تب «ویرایشگر عکس» ویرایش کنید.'
            : 'Salon name, logo, price, phone, before/after photos, and copy presets render locally. Edit photos in the Photo Editor tab first if needed.'}
        </p>
      </div>

      {errorMsg && (
        <div role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200 flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
          <span className="break-words">{errorMsg}</span>
        </div>
      )}
      {statusMsg && !errorMsg && (
        <div role="status" className="rounded-xl border border-[#D4AF37]/35 bg-[#D4AF37]/10 p-3 text-xs text-[#F0DEC0] flex items-start gap-2">
          <CheckCircle2 className="h-4 w-4 text-[#D4AF37] shrink-0 mt-0.5" />
          <span className="break-words">{statusMsg}</span>
        </div>
      )}

      <input ref={mainInputRef} type="file" accept="image/*" onChange={(e) => loadLocalImage(e, 'main')} className="hidden" />
      <input ref={afterInputRef} type="file" accept="image/*" onChange={(e) => loadLocalImage(e, 'after')} className="hidden" />
      <input ref={logoInputRef} type="file" accept="image/*" onChange={(e) => loadLocalImage(e, 'logo')} className="hidden" />

      {/* Live Preview */}
      <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0D0B09] p-3 space-y-3">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#B8A98E]">
          <span className="truncate max-w-[65%]">
            {photo ? fileName : (isFa ? 'بدون عکس (زمینه ساده)' : 'No photo (solid background)')}
          </span>
          <span dir="ltr" className="font-mono text-[#D4AF37]">{size}</span>
        </div>

        <div className="flex items-center justify-center rounded-xl bg-[#050506] border border-[#D4AF37]/20 p-2">
          <canvas ref={previewCanvasRef} className="block max-w-full max-h-[52vh] w-auto h-auto rounded-lg" />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => mainInputRef.current?.click()}
            className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D4AF37]/40 bg-[#12100E] px-2 text-xs font-semibold text-[#F0DEC0] cursor-pointer disabled:opacity-50"
          >
            <ImagePlus className="h-4 w-4 text-[#D4AF37] shrink-0" />
            <span>{template === 'before-after' ? (isFa ? 'عکس قبل' : 'Before Photo') : (photo ? (isFa ? 'تغییر عکس' : 'Change') : (isFa ? 'انتخاب عکس' : 'Choose Photo'))}</span>
          </button>

          {template === 'before-after' ? (
            <button
              type="button"
              disabled={loading}
              onClick={() => afterInputRef.current?.click()}
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D4AF37]/40 bg-[#12100E] px-2 text-xs font-semibold text-[#F0DEC0] cursor-pointer disabled:opacity-50"
            >
              <ImagePlus className="h-4 w-4 text-[#D4AF37] shrink-0" />
              <span>{afterPhoto ? (isFa ? 'تغییر عکس بعد' : 'Change After') : (isFa ? 'عکس بعد' : 'After Photo')}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D4AF37]/30 bg-[#12100E] px-2 text-xs font-semibold text-[#F0DEC0] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4 text-[#D4AF37] shrink-0" />
              <span>{isFa ? 'بازنشانی' : 'Reset'}</span>
            </button>
          )}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => logoInputRef.current?.click()}
            className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D4AF37]/25 bg-[#12100E] px-3 text-xs text-[#F0DEC0] cursor-pointer"
          >
            <ImagePlus className="h-3.5 w-3.5 text-[#D4AF37]" />
            <span>{logoPhoto ? (isFa ? 'تغییر لوگو' : 'Change Logo') : (isFa ? 'افزودن لوگو (اختیاری)' : 'Add Logo (optional)')}</span>
          </button>
          {logoPhoto && (
            <button
              type="button"
              onClick={clearLogo}
              className="min-h-[38px] px-3 rounded-xl border border-[#D4AF37]/25 bg-[#12100E] text-xs text-[#B8A98E] cursor-pointer"
              aria-label={isFa ? 'حذف لوگو' : 'Remove logo'}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          {template === 'before-after' && (
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[38px] px-3 rounded-xl border border-[#D4AF37]/25 bg-[#12100E] text-xs text-[#B8A98E] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Ready-made Persian copy presets */}
      <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0D0B09] p-4 space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-medium text-[#FAF3E3]">
          <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" />
          <span>{isFa ? 'متن‌های تبلیغاتی آماده (آفلاین)' : 'Ready-made Promo Copy'}</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {POSTER_COPY_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyCopyPreset(preset)}
              className="min-h-[38px] rounded-xl border border-[#D4AF37]/25 bg-[#12100E] px-2.5 text-[11px] font-semibold text-[#F0DEC0] hover:border-[#D4AF37] cursor-pointer"
            >
              {isFa ? preset.labelFa : preset.labelEn}
            </button>
          ))}
        </div>
      </div>

      {/* Controls */}
      <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0D0B09] p-4 space-y-4">
        {/* 5 Templates */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-[#FAF3E3]">
            {isFa ? 'قالب پوستر' : 'Template'}
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {POSTER_TEMPLATES.map((tpl) => {
              const active = template === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setTemplate(tpl.id)}
                  className={`min-h-[40px] rounded-xl border text-xs font-semibold cursor-pointer ${
                    active
                      ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#FAF3E3]'
                      : 'border-[#D4AF37]/25 bg-[#12100E] text-[#B8A98E]'
                  }`}
                >
                  {isFa ? tpl.labelFa : tpl.labelEn}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3 Sizes */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-[#FAF3E3]">
            {isFa ? 'اندازه خروجی' : 'Output Size'}
          </label>
          <div className="grid grid-cols-3 gap-2">
            {POSTER_SIZES.map((sz) => (
              <button
                key={sz.id}
                type="button"
                onClick={() => setSize(sz.id)}
                className={`min-h-[40px] rounded-xl border text-xs font-semibold cursor-pointer ${
                  size === sz.id
                    ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#FAF3E3]'
                    : 'border-[#D4AF37]/25 bg-[#12100E] text-[#B8A98E]'
                }`}
              >
                {isFa ? sz.labelFa : sz.labelEn}
              </button>
            ))}
          </div>
        </div>

        {/* Optional Fields */}
        <div className="space-y-3 pt-2 border-t border-[#D4AF37]/15">
          <div className="space-y-1">
            <label htmlFor="poster-salon" className="text-xs text-[#FAF3E3]">
              {isFa ? 'نام سالن / کلینیک (اختیاری)' : 'Salon / Clinic Name (optional)'}
            </label>
            <input
              id="poster-salon"
              type="text"
              value={salonName}
              onChange={(e) => setSalonName(e.target.value)}
              placeholder={isFa ? 'مثال: سالن زیبایی توانا' : 'e.g. TAVANA Beauty Studio'}
              className="w-full min-h-[40px] rounded-xl border border-[#D4AF37]/30 bg-[#12100E] px-3 text-xs text-[#FAF3E3]"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleSaveBranding}
              className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D4AF37]/35 bg-[#12100E] px-3 text-xs font-semibold text-[#F0DEC0] hover:border-[#D4AF37] cursor-pointer"
            >
              <Bookmark className="h-3.5 w-3.5 text-[#D4AF37] shrink-0" />
              <span>
                {isFa ? 'ذخیره برند سالن (نام، تلفن و لوگو)' : 'Save Salon Branding'}
              </span>
            </button>
            {hasSavedBranding && (
              <button
                type="button"
                onClick={handleClearBranding}
                className="min-h-[38px] px-3 rounded-xl border border-[#D4AF37]/25 bg-[#12100E] text-xs text-[#B8A98E] hover:text-[#FAF3E3] cursor-pointer"
                aria-label={isFa ? 'پاک‌کردن برند ذخیره‌شده' : 'Clear saved branding'}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>

          {template === 'promo' && (
            <div className="space-y-1">
              <label htmlFor="poster-badge" className="text-xs text-[#FAF3E3]">
                {isFa ? 'برچسب تخفیف (اختیاری)' : 'Discount Badge (optional)'}
              </label>
              <input
                id="poster-badge"
                type="text"
                value={badgeText}
                onChange={(e) => setBadgeText(e.target.value)}
                placeholder={isFa ? 'مثال: ۲۰٪ تخفیف ویژه' : 'e.g. 20% OFF'}
                className="w-full min-h-[40px] rounded-xl border border-[#D4AF37]/30 bg-[#12100E] px-3 text-xs text-[#FAF3E3]"
              />
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="poster-title" className="text-xs text-[#FAF3E3]">
              {isFa ? 'تیتر اصلی (اختیاری)' : 'Title (optional)'}
            </label>
            <textarea
              id="poster-title"
              rows={2}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={isFa ? 'عنوان پوستر را بنویسید...' : 'Enter poster title...'}
              className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#12100E] px-3 py-2 text-xs text-[#FAF3E3] resize-y"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="poster-subtitle" className="text-xs text-[#FAF3E3]">
              {template === 'pricelist'
                ? isFa
                  ? 'موارد لیست قیمت (هر خط یک مورد)'
                  : 'Price list items (one per line)'
                : isFa
                  ? 'زیرتیتر (اختیاری)'
                  : 'Subtitle (optional)'}
            </label>
            <textarea
              id="poster-subtitle"
              rows={template === 'pricelist' ? 4 : 2}
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder={
                template === 'pricelist'
                  ? isFa
                    ? 'اصلاح و ابرو: ۲۵۰ هزار تومان\nمیکاپ: ۱,۲۰۰ هزار تومان'
                    : 'Haircut: $40\nMakeup: $90'
                  : isFa
                    ? 'توضیح کوتاه یا معرفی خدمات...'
                    : 'Short description...'
              }
              className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#12100E] px-3 py-2 text-xs text-[#FAF3E3] resize-y"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="poster-price" className="text-xs text-[#FAF3E3]">
                {isFa ? 'قیمت / تعرفه (اختیاری)' : 'Price (optional)'}
              </label>
              <input
                id="poster-price"
                type="text"
                value={priceText}
                onChange={(e) => setPriceText(e.target.value)}
                placeholder={isFa ? 'مثال: ۱,۲۰۰,۰۰۰ تومان' : 'e.g. $95'}
                className="w-full min-h-[40px] rounded-xl border border-[#D4AF37]/30 bg-[#12100E] px-3 text-xs text-[#FAF3E3]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="poster-phone" className="text-xs text-[#FAF3E3]">
                {isFa ? 'شماره تلفن (اختیاری)' : 'Phone (optional)'}
              </label>
              <input
                id="poster-phone"
                type="tel"
                dir="ltr"
                value={phoneText}
                onChange={(e) => setPhoneText(e.target.value)}
                placeholder="0912 000 0000"
                className="w-full min-h-[40px] rounded-xl border border-[#D4AF37]/30 bg-[#12100E] px-3 text-xs text-[#FAF3E3] text-left"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="poster-order" className="text-xs text-[#FAF3E3]">
              {isFa ? 'متن سفارش / دکمه اقدام (اختیاری)' : 'Order / CTA Text (optional)'}
            </label>
            <input
              id="poster-order"
              type="text"
              value={orderText}
              onChange={(e) => setOrderText(e.target.value)}
              placeholder={isFa ? 'مثال: رزرو نوبت از طریق دایرکت یا واتساپ' : 'e.g. Book via WhatsApp'}
              className="w-full min-h-[40px] rounded-xl border border-[#D4AF37]/30 bg-[#12100E] px-3 text-xs text-[#FAF3E3]"
            />
          </div>
        </div>

        <div className="space-y-1.5 pt-2 border-t border-[#D4AF37]/15">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="poster-scrim" className="font-medium text-[#FAF3E3]">
              {isFa ? 'تیرگی پشت متن' : 'Text Backdrop Darkness'}
            </label>
            <span dir="ltr" className="font-mono text-[#D4AF37]">{scrimDarkness}%</span>
          </div>
          <input
            id="poster-scrim"
            type="range"
            min={0}
            max={100}
            step={1}
            value={scrimDarkness}
            onChange={(e) => setScrimDarkness(Number(e.target.value))}
            className="w-full h-2 rounded-lg accent-[#D4AF37] cursor-pointer"
          />
        </div>

        <div className="pt-3 border-t border-[#D4AF37]/15">
          <button
            type="button"
            disabled={saving}
            onClick={handleExport}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F0DEC0] px-4 text-sm font-bold text-[#09090B] hover:brightness-105 cursor-pointer disabled:opacity-50"
          >
            <Share2 className="h-4 w-4" />
            <span>
              {saving
                ? isFa
                  ? 'در حال تولید پوستر...'
                  : 'Rendering poster...'
                : isNative
                  ? isFa
                    ? 'ذخیره / اشتراک‌گذاری در اندروید'
                    : 'Save / Share (Android)'
                  : isFa
                    ? 'ذخیره پوستر JPG'
                    : 'Save Poster JPG'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
