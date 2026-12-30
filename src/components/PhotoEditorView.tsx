import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ImagePlus,
  RotateCw,
  RotateCcw,
  Share2,
  Eye,
  EyeOff,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Crop,
  SlidersHorizontal,
  LayoutTemplate,
  Camera,
  Server,
  Sparkles,
  Scissors,
  Square,
} from 'lucide-react';
import {
  DEFAULT_ADJUSTMENTS,
  clampAdjustment,
  decodeNormalizedPhoto,
  isDefaultAdjustments,
  renderAdjustedPhoto,
  rotateRight,
  canvasToExportBlob,
  type CropPreset,
  type DecodedPhoto,
  type PhotoAdjustments,
} from '../core/photo/adjust.ts';
import {
  isNativeCapacitorRuntime,
  saveOrSharePhoto,
} from '../core/photo/save.ts';
import {
  createPhotoEnginePair,
  type PhotoServerTask,
} from '../core/photo/provider.ts';
import {
  EngineError,
  type EngineHealthStatus,
} from '../core/engines/provider.ts';

interface PhotoEditorViewProps {
  localeCode: string;
  onSendToBlur?: (file: File) => void;
  onSendToPoster?: (file: File) => void;
}

const CROP_OPTIONS: { id: CropPreset; labelFa: string; labelEn: string }[] = [
  { id: 'original', labelFa: 'اصلی', labelEn: 'Original' },
  { id: '1:1', labelFa: '1:1', labelEn: '1:1' },
  { id: '4:5', labelFa: '4:5', labelEn: '4:5' },
  { id: '9:16', labelFa: '9:16', labelEn: '9:16' },
];

export function PhotoEditorView({
  localeCode,
  onSendToBlur,
  onSendToPoster,
}: PhotoEditorViewProps) {
  const isFa = localeCode === 'fa';
  const isNative = isNativeCapacitorRuntime();

  const [photoEngine] = useState(() => createPhotoEnginePair());

  const [photo, setPhoto] = useState<DecodedPhoto | null>(null);
  const [hasServerResult, setHasServerResult] = useState<boolean>(false);
  const [fileName, setFileName] = useState<string>('');
  const [adjustments, setAdjustments] = useState<PhotoAdjustments>({
    ...DEFAULT_ADJUSTMENTS,
  });
  const [showOriginal, setShowOriginal] = useState<boolean>(false);
  const [compareMode, setCompareMode] = useState<boolean>(false);
  const [splitPos, setSplitPos] = useState<number>(0.5);
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [handingOff, setHandingOff] = useState<'blur' | 'poster' | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Server + GPU state (consent-gated, zero API keys in UI)
  const [serverPanelOpen, setServerPanelOpen] = useState<boolean>(false);
  const [serverConsent, setServerConsent] = useState<boolean>(false);
  const [serverHealth, setServerHealth] = useState<EngineHealthStatus | null>(null);
  const [checkingServer, setCheckingServer] = useState<boolean>(false);
  const [serverBusy, setServerBusy] = useState<PhotoServerTask | null>(null);
  const [serverProgress, setServerProgress] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const beforeScratchRef = useRef<HTMLCanvasElement | null>(null);
  const afterScratchRef = useRef<HTMLCanvasElement | null>(null);
  const photoRef = useRef<DecodedPhoto | null>(null);
  const originalPhotoRef = useRef<DecodedPhoto | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const serverAbortRef = useRef<AbortController | null>(null);
  const draggingRef = useRef<boolean>(false);
  const rafRef = useRef<number | null>(null);

  // Clean up decoded photo canvases & scratch buffers on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
      serverAbortRef.current?.abort();
      if (photoRef.current && photoRef.current !== originalPhotoRef.current) {
        photoRef.current.dispose();
      }
      photoRef.current = null;
      if (originalPhotoRef.current) {
        originalPhotoRef.current.dispose();
        originalPhotoRef.current = null;
      }
      if (beforeScratchRef.current) {
        beforeScratchRef.current.width = 0;
        beforeScratchRef.current.height = 0;
      }
      if (afterScratchRef.current) {
        afterScratchRef.current.width = 0;
        afterScratchRef.current.height = 0;
      }
    };
  }, []);

  const drawPreview = useCallback(() => {
    const currentPhoto = photoRef.current;
    const display = previewCanvasRef.current;
    if (!currentPhoto || !display) return;

    if (!beforeScratchRef.current) {
      beforeScratchRef.current = document.createElement('canvas');
    }
    if (!afterScratchRef.current) {
      afterScratchRef.current = document.createElement('canvas');
    }

    const refSource = originalPhotoRef.current ?? currentPhoto;
    const beforeCanvas = renderAdjustedPhoto(
      refSource.previewCanvas,
      adjustments,
      beforeScratchRef.current,
      true, // skip color adjustments for Before reference (matches rotate/crop)
    );
    const afterCanvas = renderAdjustedPhoto(
      currentPhoto.previewCanvas,
      adjustments,
      afterScratchRef.current,
      false,
    );

    const w = afterCanvas.width;
    const h = afterCanvas.height;
    display.width = w;
    display.height = h;
    const ctx = display.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, w, h);

    if (showOriginal) {
      ctx.drawImage(beforeCanvas, 0, 0, w, h);
      return;
    }

    if (!compareMode) {
      ctx.drawImage(afterCanvas, 0, 0, w, h);
      return;
    }

    // Before / After split view (left = before, right = after visually regardless of RTL)
    ctx.drawImage(afterCanvas, 0, 0, w, h);
    const clampedSplit = Math.max(0, Math.min(1, splitPos));
    const splitX = Math.round(w * clampedSplit);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, splitX, h);
    ctx.clip();
    ctx.drawImage(beforeCanvas, 0, 0, w, h);
    ctx.restore();

    // Divider line & thumb handle
    const lw = Math.max(2, Math.round(w * 0.005));
    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(splitX, 0);
    ctx.lineTo(splitX, h);
    ctx.stroke();

    const r = Math.max(14, Math.round(Math.min(w, h) * 0.04));
    ctx.fillStyle = '#D4AF37';
    ctx.beginPath();
    ctx.arc(splitX, h / 2, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#09090B';
    ctx.font = `bold ${Math.max(12, Math.round(r * 0.95))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('↔', splitX, h / 2);
  }, [adjustments, compareMode, showOriginal, splitPos]);

  useEffect(() => {
    if (!photo) return;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      drawPreview();
    });
  }, [photo, drawPreview]);

  const handleChoosePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset input value so selecting the same file again still triggers onChange
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    setStatusMsg(null);

    if (!file.type.startsWith('image/') && !/\.(jpe?g|png|webp|gif|bmp)$/i.test(file.name)) {
      setErrorMsg(
        isFa
          ? 'فایل انتخاب‌شده تصویر معتبری نیست.'
          : 'Selected file is not a valid image.',
      );
      return;
    }

    setLoading(true);
    try {
      const decoded = await decodeNormalizedPhoto(file);
      if (photoRef.current && photoRef.current !== originalPhotoRef.current) {
        photoRef.current.dispose();
      }
      if (originalPhotoRef.current) {
        originalPhotoRef.current.dispose();
      }
      originalPhotoRef.current = decoded;
      photoRef.current = decoded;
      setPhoto(decoded);
      setHasServerResult(false);
      setServerConsent(false);
      setServerProgress(null);
      setFileName(file.name);
      setAdjustments({ ...DEFAULT_ADJUSTMENTS });
      setShowOriginal(false);
      setCompareMode(false);
      setSplitPos(0.5);

      if (decoded.wasDownscaled) {
        setStatusMsg(
          isFa
            ? `برای جلوگیری از پر شدن حافظه گوشی، عکس از ${decoded.originalWidth}×${decoded.originalHeight} به ${decoded.workingWidth}×${decoded.workingHeight} تنظیم شد.`
            : `Resized from ${decoded.originalWidth}×${decoded.originalHeight} to ${decoded.workingWidth}×${decoded.workingHeight} to protect device memory.`,
        );
      } else {
        setStatusMsg(
          isFa
            ? 'عکس به‌صورت آفلاین باز شد و آماده ویرایش است.'
            : 'Photo loaded offline and ready to edit.',
        );
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setErrorMsg(
        isFa
          ? `خطا در باز کردن عکس (${message}). لطفاً تصویر دیگری انتخاب کنید.`
          : `Failed to decode image (${message}). Please choose another photo.`,
      );
    } finally {
      setLoading(false);
    }
  };

  const updateSlider = (
    key: 'brightness' | 'contrast' | 'saturation' | 'warmth',
    value: number,
  ) => {
    setShowOriginal(false);
    setAdjustments((prev) => ({ ...prev, [key]: clampAdjustment(value) }));
  };

  const handleRotate = () => {
    setShowOriginal(false);
    setAdjustments((prev) => ({ ...prev, rotation: rotateRight(prev.rotation) }));
  };

  const handleCropChange = (crop: CropPreset) => {
    setShowOriginal(false);
    setAdjustments((prev) => ({ ...prev, crop }));
  };

  const handleReset = () => {
    if (photoRef.current && originalPhotoRef.current && photoRef.current !== originalPhotoRef.current) {
      photoRef.current.dispose();
      photoRef.current = originalPhotoRef.current;
      setPhoto(originalPhotoRef.current);
      setHasServerResult(false);
    }
    setAdjustments({ ...DEFAULT_ADJUSTMENTS });
    setShowOriginal(false);
    setCompareMode(false);
    setSplitPos(0.5);
    setErrorMsg(null);
    setStatusMsg(
      isFa ? 'عکس و تمام تنظیمات به حالت اصلی بازگشتند.' : 'Reverted to original photo and settings.',
    );
  };

  const handleCheckServer = async () => {
    setCheckingServer(true);
    try {
      const health = await photoEngine.server.checkHealth();
      setServerHealth(health);
    } finally {
      setCheckingServer(false);
    }
  };

  const handleRunServerTask = async (task: PhotoServerTask) => {
    const currentPhoto = photoRef.current;
    if (!currentPhoto || serverBusy) return;

    setErrorMsg(null);
    setStatusMsg(null);
    setServerBusy(task);
    setServerProgress(isFa ? 'در حال آماده‌سازی عکس...' : 'Preparing photo...');

    const controller = new AbortController();
    serverAbortRef.current = controller;

    try {
      const inputBlob = await photoEngine.local.run({
        image: await canvasToExportBlob(currentPhoto.sourceCanvas, 'image/jpeg', 0.92),
        options: { adjustments, outputMime: 'image/jpeg', quality: 0.92 },
      });

      const result = await photoEngine.server.run({
        image: inputBlob.output,
        options: { task, scale: 2 },
        consent: {
          granted: serverConsent,
          grantedAtIso: serverConsent ? new Date().toISOString() : undefined,
          scope: 'photo',
        },
        signal: controller.signal,
        onProgress: (stage, qPos) => {
          if (stage === 'uploading') {
            setServerProgress(isFa ? 'در حال ارسال موقت به سرور...' : 'Uploading temporarily...');
          } else if (stage === 'queued') {
            setServerProgress(
              isFa
                ? `در صف GPU${qPos ? ` (نوبت ${qPos})` : ''}...`
                : `Queued on GPU${qPos ? ` (#${qPos})` : ''}...`,
            );
          } else if (stage === 'processing') {
            setServerProgress(isFa ? 'در حال پردازش روی GPU...' : 'Processing on GPU...');
          } else if (stage === 'done') {
            setServerProgress(isFa ? 'در حال دریافت خروجی...' : 'Downloading result...');
          }
        },
      });

      const decoded = await decodeNormalizedPhoto(result.output);
      if (photoRef.current && photoRef.current !== originalPhotoRef.current) {
        photoRef.current.dispose();
      }
      photoRef.current = decoded;
      setPhoto(decoded);
      setHasServerResult(true);
      setAdjustments({ ...DEFAULT_ADJUSTMENTS });
      setCompareMode(true);
      setSplitPos(0.5);
      setStatusMsg(
        result.message ||
          (isFa
            ? 'خروجی سرور GPU دریافت شد.'
            : 'GPU server output received.'),
      );
    } catch (err) {
      if (err instanceof EngineError) {
        if (err.code === 'CANCELLED') {
          setStatusMsg(err.message);
        } else {
          setErrorMsg(err.message);
        }
      } else {
        setErrorMsg(
          isFa
            ? 'ارتباط با سرور GPU برقرار نشد. می‌توانید از ویرایش آفلاین بالا استفاده کنید.'
            : 'GPU server unavailable. You can continue using offline editing.',
        );
      }
    } finally {
      serverAbortRef.current = null;
      setServerBusy(null);
      setServerProgress(null);
    }
  };

  const handleSave = async () => {
    const currentPhoto = photoRef.current;
    if (!currentPhoto || saving) return;

    setSaving(true);
    setErrorMsg(null);
    setStatusMsg(null);
    let exportCanvas: HTMLCanvasElement | null = null;

    try {
      exportCanvas = renderAdjustedPhoto(currentPhoto.sourceCanvas, adjustments);
      const blob = await canvasToExportBlob(exportCanvas, 'image/jpeg', 0.92);
      const base = fileName.replace(/\.[^.]+$/, '') || 'photo';
      const result = await saveOrSharePhoto(blob, {
        filename: `${base}_tavana.jpg`,
        title: isFa ? 'عکس ویرایش‌شده — تواناورس بیوتی' : 'Edited Photo — TAVANAverse Beauty',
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
              ? `عکس ${result.filename} از طریق منوی اشتراک‌گذاری دستگاه ارسال شد.`
              : `Shared ${result.filename} via device share sheet.`,
          );
        } else {
          setStatusMsg(
            isFa
              ? `فایل ${result.filename} (بدون متادیتای EXIF) روی دستگاه دانلود شد.`
              : `Downloaded ${result.filename} locally (EXIF stripped).`,
          );
        }
      } else if (result.cancelled) {
        setStatusMsg(
          isFa ? 'ذخیره یا اشتراک‌گذاری توسط کاربر لغو شد.' : 'Save or share was cancelled.',
        );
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

  const handleHandoff = async (target: 'blur' | 'poster') => {
    const currentPhoto = photoRef.current;
    const callback = target === 'blur' ? onSendToBlur : onSendToPoster;
    if (!currentPhoto || !callback || saving || handingOff) return;

    setHandingOff(target);
    setErrorMsg(null);
    let exportCanvas: HTMLCanvasElement | null = null;
    try {
      exportCanvas = renderAdjustedPhoto(currentPhoto.sourceCanvas, adjustments);
      const blob = await canvasToExportBlob(exportCanvas, 'image/jpeg', 0.92);
      const base = fileName.replace(/\.[^.]+$/, '') || 'photo';
      const suffix = target === 'blur' ? '_edited.jpg' : '_for_poster.jpg';
      const file = new File([blob], `${base}${suffix}`, { type: 'image/jpeg' });
      callback(file);
    } catch (err) {
      setErrorMsg(
        isFa
          ? `خطا در ارسال عکس: ${err instanceof Error ? err.message : String(err)}`
          : `Handoff failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    } finally {
      if (exportCanvas) {
        exportCanvas.width = 0;
        exportCanvas.height = 0;
      }
      setHandingOff(null);
    }
  };

  const updatePointerSplit = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = (e.clientX - rect.left) / rect.width;
    setSplitPos(Math.max(0, Math.min(1, ratio)));
  };

  const sliders: {
    key: 'brightness' | 'contrast' | 'saturation' | 'warmth';
    labelFa: string;
    labelEn: string;
  }[] = [
    { key: 'brightness', labelFa: 'روشنایی', labelEn: 'Brightness' },
    { key: 'contrast', labelFa: 'کنتراست', labelEn: 'Contrast' },
    { key: 'saturation', labelFa: 'اشباع رنگ', labelEn: 'Saturation' },
    { key: 'warmth', labelFa: 'گرما', labelEn: 'Warmth' },
  ];

  const modified = !isDefaultAdjustments(adjustments) || hasServerResult;

  return (
    <div
      dir={isFa ? 'rtl' : 'ltr'}
      className="w-full max-w-2xl mx-auto space-y-4 pb-8"
    >
      {/* Header & Offline Privacy Badge */}
      <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0D0B09] p-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <SlidersHorizontal className="h-5 w-5 text-[#D4AF37] shrink-0" />
            <h1 className="text-lg sm:text-xl font-bold text-[#FAF3E3] truncate">
              {isFa ? 'ویرایشگر عکس آفلاین' : 'Offline Photo Editor'}
            </h1>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300 whitespace-nowrap">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span>
              {isFa ? 'آفلاین · بدون آپلود' : 'Offline · No Upload'}
            </span>
          </span>
        </div>
        <p className="text-xs text-[#B8A98E] leading-relaxed">
          {isFa
            ? 'تمام تغییرات رنگ، برش، چرخش و اصلاح جهت EXIF روی خود گوشی انجام می‌شوند و متادیتای عکس هنگام خروجی حذف می‌شود.'
            : 'All color, crop, rotation, and EXIF orientation fixes run locally on your device. EXIF metadata is stripped on export.'}
        </p>
      </div>

      {/* Feedback banners (honest real outcomes only) */}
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

      {/* Hidden gallery & camera file inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleChoosePhoto}
        className="hidden"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleChoosePhoto}
        className="hidden"
      />

      {/* Preview Stage */}
      <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0D0B09] p-3 space-y-3">
        {photo ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#B8A98E]">
              <span className="truncate max-w-[60%]">
                {fileName || (isFa ? 'عکس انتخاب‌شده' : 'Selected photo')}
              </span>
              <span className="font-mono text-[#D4AF37]" dir="ltr">
                {photo.workingWidth}×{photo.workingHeight}
                {photo.exifOrientation > 1 ? ` · EXIF ${photo.exifOrientation}` : ''}
              </span>
            </div>

            <div className="relative flex items-center justify-center rounded-xl bg-[#050506] border border-[#D4AF37]/20 overflow-hidden min-h-[220px]">
              <canvas
                ref={previewCanvasRef}
                dir="ltr"
                onPointerDown={(e) => {
                  if (!compareMode || showOriginal) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  draggingRef.current = true;
                  updatePointerSplit(e);
                }}
                onPointerMove={(e) => {
                  if (!draggingRef.current || !compareMode || showOriginal) return;
                  updatePointerSplit(e);
                }}
                onPointerUp={() => {
                  draggingRef.current = false;
                }}
                onPointerCancel={() => {
                  draggingRef.current = false;
                }}
                className={`block max-w-full max-h-[55vh] w-auto h-auto object-contain ${
                  compareMode && !showOriginal ? 'touch-none cursor-ew-resize' : ''
                }`}
              />
              {showOriginal && (
                <span className="absolute top-2 start-2 rounded-lg bg-[#09090B]/85 border border-[#D4AF37]/40 px-2.5 py-1 text-[11px] font-semibold text-[#FAF3E3]">
                  {isFa ? 'قبل (اصل)' : 'Before (Original)'}
                </span>
              )}
              {compareMode && !showOriginal && (
                <>
                  <span className="absolute top-2 left-2 rounded-lg bg-[#09090B]/85 border border-[#D4AF37]/30 px-2 py-0.5 text-[10px] font-semibold text-[#FAF3E3]">
                    {isFa ? 'قبل' : 'Before'}
                  </span>
                  <span className="absolute top-2 right-2 rounded-lg bg-[#09090B]/85 border border-[#D4AF37]/60 px-2 py-0.5 text-[10px] font-semibold text-[#D4AF37]">
                    {isFa ? 'بعد' : 'After'}
                  </span>
                </>
              )}
            </div>

            {/* Quick action row below preview */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <button
                type="button"
                disabled={loading || serverBusy !== null}
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D4AF37]/35 bg-[#12100E] px-2 text-xs font-semibold text-[#F0DEC0] hover:bg-[#191612] cursor-pointer disabled:opacity-50"
              >
                <ImagePlus className="h-4 w-4 text-[#D4AF37] shrink-0" />
                <span className="truncate">{isFa ? 'گالری' : 'Gallery'}</span>
              </button>

              <button
                type="button"
                disabled={loading || serverBusy !== null}
                onClick={() => cameraInputRef.current?.click()}
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D4AF37]/35 bg-[#12100E] px-2 text-xs font-semibold text-[#F0DEC0] hover:bg-[#191612] cursor-pointer disabled:opacity-50"
              >
                <Camera className="h-4 w-4 text-[#D4AF37] shrink-0" />
                <span className="truncate">{isFa ? 'دوربین' : 'Camera'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowOriginal(false);
                  setCompareMode((v) => !v);
                }}
                className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-semibold cursor-pointer ${
                  compareMode
                    ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#FAF3E3]'
                    : 'border-[#D4AF37]/30 bg-[#12100E] text-[#F0DEC0]'
                }`}
              >
                {compareMode ? (
                  <EyeOff className="h-4 w-4 text-[#D4AF37] shrink-0" />
                ) : (
                  <Eye className="h-4 w-4 text-[#D4AF37] shrink-0" />
                )}
                <span className="truncate">{isFa ? 'قبل / بعد' : 'Compare'}</span>
              </button>

              <button
                type="button"
                onClick={handleRotate}
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D4AF37]/30 bg-[#12100E] px-2 text-xs font-semibold text-[#F0DEC0] hover:bg-[#191612] cursor-pointer"
              >
                <RotateCw className="h-4 w-4 text-[#D4AF37] shrink-0" />
                <span className="truncate" dir="ltr">
                  {adjustments.rotation}°
                </span>
              </button>

              <button
                type="button"
                disabled={!modified && !compareMode}
                onClick={handleReset}
                className="col-span-2 sm:col-span-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D4AF37]/30 bg-[#12100E] px-2 text-xs font-semibold text-[#F0DEC0] hover:bg-[#191612] cursor-pointer disabled:opacity-40"
              >
                <RotateCcw className="h-4 w-4 text-[#D4AF37] shrink-0" />
                <span className="truncate">{isFa ? 'بازگشت به اصل' : 'Original'}</span>
              </button>
            </div>
          </>
        ) : (
          <div className="py-12 px-4 text-center space-y-4">
            <div className="mx-auto h-14 w-14 rounded-2xl border border-[#D4AF37]/35 bg-[#D4AF37]/10 flex items-center justify-center">
              <ImagePlus className="h-7 w-7 text-[#D4AF37]" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#FAF3E3]">
                {isFa ? 'عکس را از گالری یا دوربین انتخاب کنید' : 'Choose from gallery or take a photo'}
              </p>
              <p className="text-xs text-[#B8A98E]">
                {isFa
                  ? 'JPG، PNG یا WebP — اصلاح جهت EXIF و محافظت حافظه خودکار است.'
                  : 'JPG, PNG, or WebP — automatic EXIF orientation fix and memory guard.'}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
              <button
                type="button"
                disabled={loading}
                onClick={() => fileInputRef.current?.click()}
                className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F0DEC0] px-6 text-sm font-bold text-[#09090B] cursor-pointer disabled:opacity-60"
              >
                <ImagePlus className="h-4 w-4" />
                <span>
                  {loading
                    ? isFa
                      ? 'در حال باز کردن...'
                      : 'Loading...'
                    : isFa
                      ? 'انتخاب از گالری'
                      : 'Choose from Gallery'}
                </span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => cameraInputRef.current?.click()}
                className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/45 bg-[#12100E] px-6 text-sm font-semibold text-[#FAF3E3] hover:bg-[#191612] cursor-pointer disabled:opacity-60"
              >
                <Camera className="h-4 w-4 text-[#D4AF37]" />
                <span>{isFa ? 'گرفتن عکس با دوربین' : 'Take Photo'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Controls — active when a photo is loaded */}
      {photo && (
        <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0D0B09] p-4 space-y-5">
          {/* Hold / toggle original button */}
          <button
            type="button"
            onPointerDown={() => setShowOriginal(true)}
            onPointerUp={() => setShowOriginal(false)}
            onPointerLeave={() => setShowOriginal(false)}
            onPointerCancel={() => setShowOriginal(false)}
            className="w-full min-h-[40px] rounded-xl border border-[#D4AF37]/25 bg-[#12100E] px-3 text-xs text-[#F0DEC0] select-none cursor-pointer"
          >
            {isFa
              ? 'نگه دارید تا نسخه اصلی را ببینید'
              : 'Press and hold to view original'}
          </button>

          {/* Color & Tone Sliders */}
          <div className="space-y-4">
            {sliders.map((slider) => {
              const value = adjustments[slider.key];
              return (
                <div key={slider.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label
                      htmlFor={`slider-${slider.key}`}
                      className="font-medium text-[#FAF3E3]"
                    >
                      {isFa ? slider.labelFa : slider.labelEn}
                    </label>
                    <span
                      dir="ltr"
                      className={`font-mono text-xs ${
                        value !== 0 ? 'text-[#D4AF37] font-semibold' : 'text-[#8E816C]'
                      }`}
                    >
                      {value > 0 ? `+${value}` : value}
                    </span>
                  </div>
                  <input
                    id={`slider-${slider.key}`}
                    type="range"
                    min={-100}
                    max={100}
                    step={1}
                    value={value}
                    onChange={(e) => updateSlider(slider.key, Number(e.target.value))}
                    className="w-full h-2 rounded-lg accent-[#D4AF37] cursor-pointer"
                  />
                </div>
              );
            })}
          </div>

          {/* Crop Presets */}
          <div className="space-y-2 pt-3 border-t border-[#D4AF37]/15">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#FAF3E3]">
              <Crop className="h-3.5 w-3.5 text-[#D4AF37]" />
              <span>{isFa ? 'برش (Crop)' : 'Crop Ratio'}</span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {CROP_OPTIONS.map((opt) => {
                const active = adjustments.crop === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleCropChange(opt.id)}
                    className={`min-h-[42px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#FAF3E3]'
                        : 'border-[#D4AF37]/25 bg-[#12100E] text-[#B8A98E]'
                    }`}
                  >
                    <span dir={opt.id === 'original' ? undefined : 'ltr'}>
                      {isFa ? opt.labelFa : opt.labelEn}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Server + GPU Provider (consent-gated, zero client API keys) */}
          <div className="space-y-3 pt-3 border-t border-[#D4AF37]/15">
            <button
              type="button"
              onClick={() => {
                const next = !serverPanelOpen;
                setServerPanelOpen(next);
                if (next && !serverHealth) {
                  void handleCheckServer();
                }
              }}
              className="w-full min-h-[40px] flex items-center justify-between gap-2 rounded-xl border border-[#D4AF37]/25 bg-[#12100E] px-3 text-xs font-medium text-[#FAF3E3] cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <Server className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span>
                  {isFa
                    ? 'پردازش ابری اختیاری (سرور + GPU)'
                    : 'Optional Cloud Processing (Server + GPU)'}
                </span>
              </span>
              <span className="text-[11px] text-[#B8A98E]">
                {photoEngine.server.isConfigured()
                  ? serverPanelOpen
                    ? isFa
                      ? 'بستن'
                      : 'Hide'
                    : isFa
                      ? 'باز کردن'
                      : 'Open'
                  : isFa
                    ? 'تنظیم نشده'
                    : 'Not configured'}
              </span>
            </button>

            {serverPanelOpen && (
              <div className="rounded-xl border border-[#D4AF37]/20 bg-[#12100E] p-3 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="text-[#B8A98E]">
                    {checkingServer
                      ? isFa
                        ? 'در حال بررسی اتصال سرور...'
                        : 'Checking server...'
                      : serverHealth?.message ||
                        (photoEngine.server.isConfigured()
                          ? isFa
                            ? 'آماده بررسی اتصال سرور'
                            : 'Ready to check server'
                          : isFa
                            ? 'آدرس سرور GPU تنظیم نشده است — می‌توانید از ویرایش آفلاین بالا استفاده کنید.'
                            : 'GPU server URL is not configured — continue using offline editing above.')}
                  </span>
                  <button
                    type="button"
                    disabled={checkingServer}
                    onClick={handleCheckServer}
                    className="rounded-lg border border-[#D4AF37]/30 px-2.5 py-1 text-[11px] text-[#F0DEC0] cursor-pointer disabled:opacity-50"
                  >
                    {isFa ? 'بررسی سرور' : 'Check Server'}
                  </button>
                </div>

                <label className="flex items-start gap-2 text-[11px] text-[#D6C4A4] cursor-pointer leading-relaxed">
                  <input
                    type="checkbox"
                    checked={serverConsent}
                    onChange={(e) => setServerConsent(e.target.checked)}
                    className="mt-0.5 accent-[#D4AF37] shrink-0"
                  />
                  <span>
                    {isFa
                      ? 'رضایت مشتری را برای ارسال موقت این عکس به سرور گرفته‌ام. عکس اصلی بلافاصله پس از پردازش از سرور حذف می‌شود.'
                      : 'I have customer consent to send this photo temporarily to the server. The original photo is deleted immediately after processing.'}
                  </span>
                </label>

                {serverBusy ? (
                  <div className="space-y-2">
                    <div className="text-[11px] text-[#D4AF37] text-center">
                      {serverProgress}
                    </div>
                    <button
                      type="button"
                      onClick={() => serverAbortRef.current?.abort()}
                      className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-500/40 bg-red-500/10 text-xs font-semibold text-red-200 cursor-pointer"
                    >
                      <Square className="h-3.5 w-3.5" />
                      <span>{isFa ? 'لغو پردازش سرور' : 'Cancel Server Job'}</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={!serverConsent || saving || handingOff !== null}
                      onClick={() => handleRunServerTask('enhance')}
                      className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D4AF37]/35 bg-[#0D0B09] px-3 text-xs font-semibold text-[#FAF3E3] cursor-pointer disabled:opacity-40"
                    >
                      <Sparkles className="h-4 w-4 text-[#D4AF37] shrink-0" />
                      <span>{isFa ? 'بهبود کیفیت (GPU)' : 'Enhance (GPU)'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={!serverConsent || saving || handingOff !== null}
                      onClick={() => handleRunServerTask('remove-bg')}
                      className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D4AF37]/35 bg-[#0D0B09] px-3 text-xs font-semibold text-[#FAF3E3] cursor-pointer disabled:opacity-40"
                    >
                      <Scissors className="h-4 w-4 text-[#D4AF37] shrink-0" />
                      <span>{isFa ? 'حذف پس‌زمینه (GPU)' : 'Remove BG (GPU)'}</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Save / Android Share Sheet Button */}
          <div className="pt-3 border-t border-[#D4AF37]/15 space-y-2">
            <button
              type="button"
              disabled={saving || handingOff !== null}
              onClick={handleSave}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F0DEC0] px-4 text-sm font-bold text-[#09090B] hover:brightness-105 cursor-pointer disabled:opacity-50"
            >
              <Share2 className="h-4 w-4" />
              <span>
                {saving
                  ? isFa
                    ? 'در حال آماده‌سازی خروجی...'
                    : 'Preparing export...'
                  : isNative
                    ? isFa
                      ? 'ذخیره / اشتراک‌گذاری در اندروید'
                      : 'Save / Share (Android)'
                    : isFa
                      ? 'ذخیره / اشتراک‌گذاری عکس'
                      : 'Save / Share Photo'}
              </span>
            </button>
            {(onSendToBlur || onSendToPoster) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {onSendToBlur && (
                  <button
                    type="button"
                    disabled={saving || handingOff !== null}
                    onClick={() => handleHandoff('blur')}
                    className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D4AF37]/35 bg-[#12100E] px-3 text-xs font-semibold text-[#F0DEC0] hover:border-[#D4AF37] hover:bg-[#191612] cursor-pointer disabled:opacity-50"
                  >
                    <EyeOff className="h-4 w-4 text-[#D4AF37] shrink-0" />
                    <span>
                      {handingOff === 'blur'
                        ? isFa
                          ? 'در حال ارسال...'
                          : 'Sending...'
                        : isFa
                          ? 'ارسال به تار کردن چهره'
                          : 'Send to Face Blur'}
                    </span>
                  </button>
                )}
                {onSendToPoster && (
                  <button
                    type="button"
                    disabled={saving || handingOff !== null}
                    onClick={() => handleHandoff('poster')}
                    className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D4AF37]/35 bg-[#12100E] px-3 text-xs font-semibold text-[#F0DEC0] hover:border-[#D4AF37] hover:bg-[#191612] cursor-pointer disabled:opacity-50"
                  >
                    <LayoutTemplate className="h-4 w-4 text-[#D4AF37] shrink-0" />
                    <span>
                      {handingOff === 'poster'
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
            )}
            <p className="text-[11px] text-center text-[#8E816C]">
              {isNative
                ? isFa
                  ? 'خروجی با @capacitor/filesystem و صفحه اشتراک‌گذاری اندروید ذخیره می‌شود.'
                  : 'Saves via @capacitor/filesystem and the native Android share sheet.'
                : isFa
                  ? 'در نسخه وب، از منوی اشتراک‌گذاری مرورگر یا دانلود مستقیم روی دستگاه استفاده می‌شود.'
                  : 'In web mode, uses browser share sheet when available or direct local download.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
