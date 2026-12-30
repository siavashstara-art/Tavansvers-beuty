import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ImagePlus,
  Plus,
  Trash2,
  RotateCcw,
  Share2,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  EyeOff,
  LayoutTemplate,
} from 'lucide-react';
import {
  canvasToExportBlob,
  decodeNormalizedPhoto,
  type DecodedPhoto,
} from '../core/photo/adjust.ts';
import {
  clampPrivacyRegion,
  createPrivacyRegion,
  hitTestPrivacyRegion,
  renderPrivacyBlurredCanvas,
  type PrivacyBlurMode,
  type PrivacyRegion,
  type PrivacyShape,
} from '../core/photo/blur.ts';
import {
  isNativeCapacitorRuntime,
  saveOrSharePhoto,
} from '../core/photo/save.ts';

interface FaceBlurViewProps {
  localeCode: string;
  incomingFile?: { file: File; nonce: number } | null;
  onSendToPoster?: (file: File) => void;
}

const MODE_OPTIONS: { id: PrivacyBlurMode; labelFa: string; labelEn: string }[] = [
  { id: 'blur', labelFa: 'تار (Blur)', labelEn: 'Blur' },
  { id: 'pixelate', labelFa: 'پیکسلی', labelEn: 'Pixelate' },
  { id: 'mask', labelFa: 'پوشش کامل', labelEn: 'Solid Mask' },
];

const SHAPE_OPTIONS: { id: PrivacyShape; labelFa: string; labelEn: string }[] = [
  { id: 'ellipse', labelFa: 'بیضی (چهره)', labelEn: 'Oval (Face)' },
  { id: 'rect', labelFa: 'مستطیل', labelEn: 'Rectangle' },
];

export function FaceBlurView({
  localeCode,
  incomingFile,
  onSendToPoster,
}: FaceBlurViewProps) {
  const isFa = localeCode === 'fa';
  const isNative = isNativeCapacitorRuntime();

  const [photo, setPhoto] = useState<DecodedPhoto | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [regions, setRegions] = useState<PrivacyRegion[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showOriginal, setShowOriginal] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [handingOff, setHandingOff] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const photoRef = useRef<DecodedPhoto | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragRef = useRef<{ id: string; offsetX: number; offsetY: number } | null>(null);
  const rafRef = useRef<number | null>(null);
  const handledNonceRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (photoRef.current) {
        photoRef.current.dispose();
        photoRef.current = null;
      }
    };
  }, []);

  const drawPreview = useCallback(() => {
    const currentPhoto = photoRef.current;
    const canvas = previewCanvasRef.current;
    if (!currentPhoto || !canvas) return;

    if (showOriginal) {
      canvas.width = currentPhoto.previewCanvas.width;
      canvas.height = currentPhoto.previewCanvas.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(currentPhoto.previewCanvas, 0, 0);
      }
      return;
    }

    renderPrivacyBlurredCanvas(
      currentPhoto.previewCanvas,
      regions,
      canvas,
      selectedId,
      true,
    );
  }, [regions, selectedId, showOriginal]);

  useEffect(() => {
    if (!photo) return;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      drawPreview();
    });
  }, [photo, drawPreview]);

  const selectedRegion = regions.find((r) => r.id === selectedId) ?? null;

  const loadFile = useCallback(
    async (file: File, fromHandoff = false) => {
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
        if (photoRef.current) photoRef.current.dispose();
        photoRef.current = decoded;
        setPhoto(decoded);
        setFileName(file.name);
        // Seed one default oval in upper-center so user immediately sees how to drag/resize
        const initial = createPrivacyRegion(0.5, 0.38, {
          rx: 0.14,
          ry: 0.18,
          mode: 'blur',
          shape: 'ellipse',
          intensity: 60,
        });
        setRegions([initial]);
        setSelectedId(initial.id);
        setShowOriginal(false);
        setStatusMsg(
          fromHandoff
            ? isFa
              ? 'عکس ویرایش‌شده مستقیم منتقل شد. نواحی چهره را تنظیم کنید.'
              : 'Edited photo received. Adjust face privacy regions below.'
            : isFa
              ? 'روی عکس لمس یا بکشید تا چهره‌ها را بپوشانید (برای عکس گروهی چند ناحیه اضافه کنید).'
              : 'Tap or drag on the photo to cover faces (add multiple regions for group photos).',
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
    },
    [isFa],
  );

  useEffect(() => {
    if (!incomingFile || handledNonceRef.current === incomingFile.nonce) return;
    handledNonceRef.current = incomingFile.nonce;
    void loadFile(incomingFile.file, true);
  }, [incomingFile, loadFile]);

  const handleChoosePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await loadFile(file, false);
  };

  const getNormalizedCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      nx: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      ny: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!photo || showOriginal) return;
    const pt = getNormalizedCoords(e);
    if (!pt) return;

    // Check top-most region first
    for (let i = regions.length - 1; i >= 0; i--) {
      const r = regions[i];
      if (hitTestPrivacyRegion(r, pt.nx, pt.ny)) {
        setSelectedId(r.id);
        dragRef.current = { id: r.id, offsetX: pt.nx - r.cx, offsetY: pt.ny - r.cy };
        e.currentTarget.setPointerCapture(e.pointerId);
        return;
      }
    }

    // Tapped empty spot → add a new region matching current active settings (great for group photos!)
    const baseMode = selectedRegion?.mode ?? 'blur';
    const baseShape = selectedRegion?.shape ?? 'ellipse';
    const baseIntensity = selectedRegion?.intensity ?? 60;
    const newRegion = createPrivacyRegion(pt.nx, pt.ny, {
      rx: selectedRegion?.rx ?? 0.13,
      ry: selectedRegion?.ry ?? 0.17,
      mode: baseMode,
      shape: baseShape,
      intensity: baseIntensity,
    });
    setRegions((prev) => [...prev, newRegion]);
    setSelectedId(newRegion.id);
    dragRef.current = { id: newRegion.id, offsetX: 0, offsetY: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag || showOriginal) return;
    const pt = getNormalizedCoords(e);
    if (!pt) return;
    setRegions((prev) =>
      prev.map((r) =>
        r.id === drag.id
          ? clampPrivacyRegion({ ...r, cx: pt.nx - drag.offsetX, cy: pt.ny - drag.offsetY })
          : r,
      ),
    );
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const updateSelected = (patch: Partial<PrivacyRegion>) => {
    if (!selectedId) return;
    setRegions((prev) =>
      prev.map((r) => (r.id === selectedId ? clampPrivacyRegion({ ...r, ...patch }) : r)),
    );
  };

  const handleAddRegion = () => {
    const offset = (regions.length % 4) * 0.06;
    const added = createPrivacyRegion(
      Math.min(0.85, 0.35 + offset),
      Math.min(0.8, 0.35 + offset),
      {
        mode: selectedRegion?.mode ?? 'blur',
        shape: selectedRegion?.shape ?? 'ellipse',
        intensity: selectedRegion?.intensity ?? 60,
        rx: selectedRegion?.rx ?? 0.13,
        ry: selectedRegion?.ry ?? 0.17,
      },
    );
    setRegions((prev) => [...prev, added]);
    setSelectedId(added.id);
  };

  const handleDeleteSelected = () => {
    if (!selectedId) return;
    setRegions((prev) => {
      const next = prev.filter((r) => r.id !== selectedId);
      setSelectedId(next.length > 0 ? next[next.length - 1].id : null);
      return next;
    });
  };

  const handleClearAll = () => {
    setRegions([]);
    setSelectedId(null);
    setStatusMsg(isFa ? 'تمام نواحی حذف شدند.' : 'All privacy regions cleared.');
  };

  const handleSave = async () => {
    const currentPhoto = photoRef.current;
    if (!currentPhoto || saving) return;
    setSaving(true);
    setErrorMsg(null);
    setStatusMsg(null);
    let exportCanvas: HTMLCanvasElement | null = null;
    try {
      exportCanvas = renderPrivacyBlurredCanvas(
        currentPhoto.sourceCanvas,
        regions,
        undefined,
        null,
        false, // never render selection guides on exported file!
      );
      const blob = await canvasToExportBlob(exportCanvas, 'image/jpeg', 0.92);
      const base = fileName.replace(/\.[^.]+$/, '') || 'photo';
      const result = await saveOrSharePhoto(blob, {
        filename: `${base}_private.jpg`,
        title: isFa ? 'عکس محافظت‌شده — تواناورس بیوتی' : 'Privacy-Protected Photo',
        dialogTitle: isFa ? 'ذخیره یا اشتراک‌گذاری عکس' : 'Save or Share Photo',
        preferWebShare: true,
      });

      if (result.ok) {
        if (result.method === 'android-share') {
          setStatusMsg(
            isFa
              ? `فایل ${result.filename} آماده شد و صفحه اشتراک‌گذاری اندروید باز شد.`
              : `Prepared ${result.filename} and opened Android share sheet.`,
          );
        } else if (result.method === 'web-share') {
          setStatusMsg(
            isFa
              ? `عکس ${result.filename} از طریق منوی اشتراک‌گذاری ارسال شد.`
              : `Shared ${result.filename} via share sheet.`,
          );
        } else {
          setStatusMsg(
            isFa
              ? `عکس ${result.filename} (بدون متادیتای EXIF) ذخیره شد.`
              : `Saved ${result.filename} locally (EXIF stripped).`,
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
          ? `خطا در ذخیره عکس: ${err instanceof Error ? err.message : String(err)}`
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

  const handleSendToPoster = async () => {
    const currentPhoto = photoRef.current;
    if (!currentPhoto || !onSendToPoster || saving || handingOff) return;
    setHandingOff(true);
    setErrorMsg(null);
    let exportCanvas: HTMLCanvasElement | null = null;
    try {
      exportCanvas = renderPrivacyBlurredCanvas(
        currentPhoto.sourceCanvas,
        regions,
        undefined,
        null,
        false,
      );
      const blob = await canvasToExportBlob(exportCanvas, 'image/jpeg', 0.92);
      const base = fileName.replace(/\.[^.]+$/, '') || 'photo';
      const file = new File([blob], `${base}_private.jpg`, { type: 'image/jpeg' });
      onSendToPoster(file);
    } catch (err) {
      setErrorMsg(
        isFa
          ? `خطا در ارسال به پوسترساز: ${err instanceof Error ? err.message : String(err)}`
          : `Failed to send to Poster Maker: ${err instanceof Error ? err.message : String(err)}`,
      );
    } finally {
      if (exportCanvas) {
        exportCanvas.width = 0;
        exportCanvas.height = 0;
      }
      setHandingOff(false);
    }
  };

  return (
    <div dir={isFa ? 'rtl' : 'ltr'} className="w-full max-w-2xl mx-auto space-y-4 pb-8">
      <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0D0B09] p-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <EyeOff className="h-5 w-5 text-[#D4AF37] shrink-0" />
            <h1 className="text-lg sm:text-xl font-bold text-[#FAF3E3] truncate">
              {isFa ? 'تار کردن و محو چهره (دستی و آفلاین)' : 'Face Blur & Privacy Mask'}
            </h1>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300 whitespace-nowrap">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span>{isFa ? 'بدون نیاز به مدل AI' : 'No AI Model Needed'}</span>
          </span>
        </div>
        <p className="text-xs text-[#B8A98E] leading-relaxed">
          {isFa
            ? 'روی هر چهره در عکس (حتی عکس‌های گروهی) ضربه بزنید یا دایره را بکشید. پردازش کاملاً محلی است و هیچ عکسی آپلود نمی‌شود.'
            : 'Tap any face (works on group photos too) or drag an existing mask. Runs 100% locally with zero uploads.'}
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

      <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0D0B09] p-3 space-y-3">
        {photo ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#B8A98E]">
              <span className="truncate max-w-[60%]">{fileName}</span>
              <span className="text-[#D4AF37] font-semibold">
                {isFa ? `${regions.length} ناحیه` : `${regions.length} region(s)`}
              </span>
            </div>

            <div className="flex items-center justify-center rounded-xl bg-[#050506] border border-[#D4AF37]/20 overflow-hidden min-h-[220px]">
              <canvas
                ref={previewCanvasRef}
                dir="ltr"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="block max-w-full max-h-[55vh] w-auto h-auto touch-none cursor-crosshair"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={handleAddRegion}
                className="min-h-[42px] inline-flex items-center justify-center gap-1 rounded-xl border border-[#D4AF37]/40 bg-[#12100E] px-2 text-xs font-semibold text-[#FAF3E3] cursor-pointer"
              >
                <Plus className="h-4 w-4 text-[#D4AF37] shrink-0" />
                <span>{isFa ? 'افزودن ناحیه' : 'Add Region'}</span>
              </button>
              <button
                type="button"
                disabled={!selectedRegion}
                onClick={handleDeleteSelected}
                className="min-h-[42px] inline-flex items-center justify-center gap-1 rounded-xl border border-[#D4AF37]/30 bg-[#12100E] px-2 text-xs font-semibold text-[#F0DEC0] disabled:opacity-40 cursor-pointer"
              >
                <Trash2 className="h-4 w-4 text-[#D4AF37] shrink-0" />
                <span>{isFa ? 'حذف انتخابی' : 'Delete'}</span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[42px] inline-flex items-center justify-center gap-1 rounded-xl border border-[#D4AF37]/30 bg-[#12100E] px-2 text-xs font-semibold text-[#F0DEC0] cursor-pointer"
              >
                <ImagePlus className="h-4 w-4 text-[#D4AF37] shrink-0" />
                <span>{isFa ? 'تغییر عکس' : 'Change'}</span>
              </button>
              <button
                type="button"
                disabled={regions.length === 0}
                onClick={handleClearAll}
                className="min-h-[42px] inline-flex items-center justify-center gap-1 rounded-xl border border-[#D4AF37]/30 bg-[#12100E] px-2 text-xs font-semibold text-[#F0DEC0] disabled:opacity-40 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4 text-[#D4AF37] shrink-0" />
                <span>{isFa ? 'پاک‌کردن همه' : 'Clear All'}</span>
              </button>
            </div>
          </>
        ) : (
          <div className="py-12 px-4 text-center space-y-4">
            <div className="mx-auto h-14 w-14 rounded-2xl border border-[#D4AF37]/35 bg-[#D4AF37]/10 flex items-center justify-center">
              <EyeOff className="h-7 w-7 text-[#D4AF37]" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#FAF3E3]">
                {isFa ? 'انتخاب عکس برای محو کردن چهره' : 'Choose a photo to blur faces'}
              </p>
              <p className="text-xs text-[#B8A98E]">
                {isFa
                  ? 'مناسب عکس تکی و گروهی — تار کردن، پیکسلی یا پوشش تیره.'
                  : 'Single or group photos — blur, pixelate, or solid mask.'}
              </p>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={() => fileInputRef.current?.click()}
              className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F0DEC0] px-6 text-sm font-bold text-[#09090B] cursor-pointer disabled:opacity-60"
            >
              <ImagePlus className="h-4 w-4" />
              <span>{loading ? (isFa ? 'در حال باز کردن...' : 'Loading...') : (isFa ? 'انتخاب عکس' : 'Choose Photo')}</span>
            </button>
          </div>
        )}
      </div>

      {photo && (
        <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0D0B09] p-4 space-y-4">
          <button
            type="button"
            onPointerDown={() => setShowOriginal(true)}
            onPointerUp={() => setShowOriginal(false)}
            onPointerLeave={() => setShowOriginal(false)}
            onPointerCancel={() => setShowOriginal(false)}
            className="w-full min-h-[40px] rounded-xl border border-[#D4AF37]/25 bg-[#12100E] px-3 text-xs text-[#F0DEC0] select-none cursor-pointer"
          >
            {isFa ? 'نگه دارید تا عکس اصلی را ببینید' : 'Press and hold to view original'}
          </button>

          {selectedRegion && (
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-medium text-[#FAF3E3]">
                  {isFa ? 'نوع پوشش' : 'Mask Mode'}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {MODE_OPTIONS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => updateSelected({ mode: m.id })}
                      className={`min-h-[40px] rounded-xl border text-xs font-semibold cursor-pointer ${
                        selectedRegion.mode === m.id
                          ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#FAF3E3]'
                          : 'border-[#D4AF37]/25 bg-[#12100E] text-[#B8A98E]'
                      }`}
                    >
                      {isFa ? m.labelFa : m.labelEn}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-[#FAF3E3]">
                  {isFa ? 'شکل ناحیه' : 'Shape'}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {SHAPE_OPTIONS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => updateSelected({ shape: s.id })}
                      className={`min-h-[40px] rounded-xl border text-xs font-semibold cursor-pointer ${
                        selectedRegion.shape === s.id
                          ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#FAF3E3]'
                          : 'border-[#D4AF37]/25 bg-[#12100E] text-[#B8A98E]'
                      }`}
                    >
                      {isFa ? s.labelFa : s.labelEn}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="blur-rx" className="text-[#FAF3E3]">
                      {isFa ? 'عرض ناحیه' : 'Width'}
                    </label>
                    <span dir="ltr" className="font-mono text-[#D4AF37]">
                      {Math.round(selectedRegion.rx * 200)}%
                    </span>
                  </div>
                  <input
                    id="blur-rx"
                    type="range"
                    min={4}
                    max={45}
                    value={Math.round(selectedRegion.rx * 100)}
                    onChange={(e) => updateSelected({ rx: Number(e.target.value) / 100 })}
                    className="w-full h-2 accent-[#D4AF37]"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="blur-ry" className="text-[#FAF3E3]">
                      {isFa ? 'ارتفاع ناحیه' : 'Height'}
                    </label>
                    <span dir="ltr" className="font-mono text-[#D4AF37]">
                      {Math.round(selectedRegion.ry * 200)}%
                    </span>
                  </div>
                  <input
                    id="blur-ry"
                    type="range"
                    min={4}
                    max={45}
                    value={Math.round(selectedRegion.ry * 100)}
                    onChange={(e) => updateSelected({ ry: Number(e.target.value) / 100 })}
                    className="w-full h-2 accent-[#D4AF37]"
                  />
                </div>
              </div>

              {selectedRegion.mode !== 'mask' && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="blur-intensity" className="text-[#FAF3E3]">
                      {selectedRegion.mode === 'pixelate'
                        ? isFa
                          ? 'درشتی پیکسل‌ها'
                          : 'Pixel Block Size'
                        : isFa
                          ? 'شدت تار شدن'
                          : 'Blur Strength'}
                    </label>
                    <span dir="ltr" className="font-mono text-[#D4AF37]">
                      {selectedRegion.intensity}%
                    </span>
                  </div>
                  <input
                    id="blur-intensity"
                    type="range"
                    min={10}
                    max={100}
                    value={selectedRegion.intensity}
                    onChange={(e) => updateSelected({ intensity: Number(e.target.value) })}
                    className="w-full h-2 accent-[#D4AF37]"
                  />
                </div>
              )}
            </div>
          )}

          <div className="pt-3 border-t border-[#D4AF37]/15 space-y-2">
            <button
              type="button"
              disabled={saving || handingOff}
              onClick={handleSave}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F0DEC0] px-4 text-sm font-bold text-[#09090B] hover:brightness-105 cursor-pointer disabled:opacity-50"
            >
              <Share2 className="h-4 w-4" />
              <span>
                {saving
                  ? isFa
                    ? 'در حال ذخیره...'
                    : 'Saving...'
                  : isNative
                    ? isFa
                      ? 'ذخیره / اشتراک‌گذاری در اندروید'
                      : 'Save / Share (Android)'
                    : isFa
                      ? 'ذخیره عکس محافظت‌شده'
                      : 'Save Protected Photo'}
              </span>
            </button>
            {onSendToPoster && (
              <button
                type="button"
                disabled={saving || handingOff}
                onClick={handleSendToPoster}
                className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D4AF37]/35 bg-[#12100E] px-3 text-xs font-semibold text-[#F0DEC0] hover:border-[#D4AF37] hover:bg-[#191612] cursor-pointer disabled:opacity-50"
              >
                <LayoutTemplate className="h-4 w-4 text-[#D4AF37] shrink-0" />
                <span>
                  {handingOff
                    ? isFa
                      ? 'در حال ارسال...'
                      : 'Sending...'
                    : isFa
                      ? 'ارسال به پوسترساز'
                      : 'Send to Poster Maker'}
                </span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
