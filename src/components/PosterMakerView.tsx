import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ImagePlus,
  LayoutTemplate,
  Share2,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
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
  POSTER_SIZES,
  POSTER_TEMPLATES,
  renderPosterCanvas,
  type PosterSizeId,
  type PosterTemplateId,
} from '../core/poster/render.ts';

interface PosterMakerViewProps {
  localeCode: string;
}

export function PosterMakerView({ localeCode }: PosterMakerViewProps) {
  const isFa = localeCode === 'fa';
  const isNative = isNativeCapacitorRuntime();

  const [photo, setPhoto] = useState<DecodedPhoto | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [template, setTemplate] = useState<PosterTemplateId>('overlay');
  const [size, setSize] = useState<PosterSizeId>('4:5');
  const [title, setTitle] = useState<string>('');
  const [subtitle, setSubtitle] = useState<string>('');
  const [orderText, setOrderText] = useState<string>('');
  const [badgeText, setBadgeText] = useState<string>('');
  const [scrimDarkness, setScrimDarkness] = useState<number>(62);
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const photoRef = useRef<DecodedPhoto | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (photoRef.current) {
        photoRef.current.dispose();
        photoRef.current = null;
      }
    };
  }, []);

  const drawPosterPreview = useCallback(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    try {
      renderPosterCanvas(canvas, photoRef.current?.sourceCanvas ?? null, {
        template,
        size,
        title,
        subtitle,
        orderText,
        badgeText,
        scrimDarkness,
        rtl: isFa,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    }
  }, [template, size, title, subtitle, orderText, badgeText, scrimDarkness, isFa]);

  useEffect(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      drawPosterPreview();
    });
  }, [photo, drawPosterPreview]);

  const handleChoosePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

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
      const decoded = await decodeNormalizedPhoto(file);
      if (photoRef.current) {
        photoRef.current.dispose();
      }
      photoRef.current = decoded;
      setPhoto(decoded);
      setFileName(file.name);
      setStatusMsg(
        isFa
          ? 'عکس بدون آپلود روی دستگاه باز شد.'
          : 'Photo loaded locally with zero uploads.',
      );
    } catch (err) {
      setErrorMsg(
        isFa
          ? `خطا در باز کردن عکس: ${err instanceof Error ? err.message : String(err)}`
          : `Failed to decode image: ${err instanceof Error ? err.message : String(err)}`,
      );
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setTemplate('overlay');
    setSize('4:5');
    setTitle('');
    setSubtitle('');
    setOrderText('');
    setBadgeText('');
    setScrimDarkness(62);
    setErrorMsg(null);
    setStatusMsg(isFa ? 'تنظیمات پوستر بازنشانی شد.' : 'Poster settings reset.');
  };

  const handleExport = async () => {
    if (saving) return;
    setSaving(true);
    setErrorMsg(null);
    setStatusMsg(null);
    let exportCanvas: HTMLCanvasElement | null = null;
    try {
      exportCanvas = document.createElement('canvas');
      renderPosterCanvas(exportCanvas, photoRef.current?.sourceCanvas ?? null, {
        template,
        size,
        title,
        subtitle,
        orderText,
        badgeText,
        scrimDarkness,
        rtl: isFa,
      });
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
              ? `پوستر ${result.filename} روی دستگاه دانلود شد.`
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
              {isFa ? 'پوسترساز آفلاین' : 'Offline Poster Maker'}
            </h1>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300 whitespace-nowrap">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span>{isFa ? 'آفلاین · بدون آپلود' : 'Offline · No Upload'}</span>
          </span>
        </div>
        <p className="text-xs text-[#B8A98E] leading-relaxed">
          {isFa
            ? 'افکت زیبایی داخل پوستر اعمال نمی‌شود؛ ابتدا عکس را در تب «ویرایشگر عکس» ویرایش و ذخیره کنید، سپس اینجا انتخاب نمایید.'
            : 'No beauty filters run inside the poster maker. Edit and save your photo in the Photo Editor tab first, then select it here.'}
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200 flex items-start gap-2"
        >
          <AlertTriangle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
          <span className="break-words">{errorMsg}</span>
        </div>
      )}
      {statusMsg && !errorMsg && (
        <div
          role="status"
          className="rounded-xl border border-[#D4AF37]/35 bg-[#D4AF37]/10 p-3 text-xs text-[#F0DEC0] flex items-start gap-2"
        >
          <CheckCircle2 className="h-4 w-4 text-[#D4AF37] shrink-0 mt-0.5" />
          <span className="break-words">{statusMsg}</span>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleChoosePhoto}
        className="hidden"
      />

      {/* Live Preview Canvas */}
      <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0D0B09] p-3 space-y-3">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#B8A98E]">
          <span className="truncate max-w-[65%]">
            {photo
              ? fileName || (isFa ? 'عکس انتخاب‌شده' : 'Selected photo')
              : isFa
                ? 'بدون عکس (زمینه ساده)'
                : 'No photo (solid background)'}
          </span>
          <span dir="ltr" className="font-mono text-[#D4AF37]">
            {size}
          </span>
        </div>

        <div className="flex items-center justify-center rounded-xl bg-[#050506] border border-[#D4AF37]/20 p-2">
          <canvas
            ref={previewCanvasRef}
            className="block max-w-full max-h-[55vh] w-auto h-auto rounded-lg"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D4AF37]/40 bg-[#12100E] px-3 text-xs font-semibold text-[#F0DEC0] hover:bg-[#191612] cursor-pointer disabled:opacity-50"
          >
            <ImagePlus className="h-4 w-4 text-[#D4AF37] shrink-0" />
            <span>{photo ? (isFa ? 'تغییر عکس' : 'Change Photo') : (isFa ? 'انتخاب عکس' : 'Choose Photo')}</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D4AF37]/30 bg-[#12100E] px-3 text-xs font-semibold text-[#F0DEC0] hover:bg-[#191612] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4 text-[#D4AF37] shrink-0" />
            <span>{isFa ? 'بازنشانی' : 'Reset'}</span>
          </button>
        </div>
      </div>

      {/* Poster Controls */}
      <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0D0B09] p-4 space-y-4">
        {/* 3 Templates */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-[#FAF3E3]">
            {isFa ? 'قالب پوستر' : 'Template'}
          </label>
          <div className="grid grid-cols-3 gap-2">
            {POSTER_TEMPLATES.map((tpl) => {
              const active = template === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setTemplate(tpl.id)}
                  className={`min-h-[42px] rounded-xl border text-xs font-semibold cursor-pointer ${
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
            {POSTER_SIZES.map((sz) => {
              const active = size === sz.id;
              return (
                <button
                  key={sz.id}
                  type="button"
                  onClick={() => setSize(sz.id)}
                  className={`min-h-[42px] rounded-xl border text-xs font-semibold cursor-pointer ${
                    active
                      ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#FAF3E3]'
                      : 'border-[#D4AF37]/25 bg-[#12100E] text-[#B8A98E]'
                  }`}
                >
                  {isFa ? sz.labelFa : sz.labelEn}
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional text fields */}
        <div className="space-y-3 pt-2 border-t border-[#D4AF37]/15">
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
                className="w-full min-h-[42px] rounded-xl border border-[#D4AF37]/30 bg-[#12100E] px-3 text-xs text-[#FAF3E3]"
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
              {isFa ? 'زیرتیتر (اختیاری)' : 'Subtitle (optional)'}
            </label>
            <textarea
              id="poster-subtitle"
              rows={2}
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder={isFa ? 'توضیح کوتاه یا معرفی خدمات...' : 'Short description or details...'}
              className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#12100E] px-3 py-2 text-xs text-[#FAF3E3] resize-y"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="poster-order" className="text-xs text-[#FAF3E3]">
              {isFa ? 'متن سفارش / تماس (اختیاری)' : 'Order / Contact Text (optional)'}
            </label>
            <input
              id="poster-order"
              type="text"
              value={orderText}
              onChange={(e) => setOrderText(e.target.value)}
              placeholder={isFa ? 'مثال: رزرو نوبت از طریق دایرکت یا واتساپ' : 'e.g. Book via WhatsApp or DM'}
              className="w-full min-h-[42px] rounded-xl border border-[#D4AF37]/30 bg-[#12100E] px-3 text-xs text-[#FAF3E3]"
            />
          </div>
        </div>

        {/* Backdrop darkness slider */}
        <div className="space-y-1.5 pt-2 border-t border-[#D4AF37]/15">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="poster-scrim" className="font-medium text-[#FAF3E3]">
              {isFa ? 'تیرگی پشت متن' : 'Text Backdrop Darkness'}
            </label>
            <span dir="ltr" className="font-mono text-[#D4AF37]">
              {scrimDarkness}%
            </span>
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

        {/* Export / Save */}
        <div className="pt-3 border-t border-[#D4AF37]/15 space-y-2">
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
                    ? 'ذخیره پوستر'
                    : 'Save Poster'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
