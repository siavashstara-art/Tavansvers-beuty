import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  Sliders,
  Upload,
  Shield,
  Grid,
  Download,
  RotateCw,
  Plug,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Database,
  Lock,
  Copy,
  Award,
} from 'lucide-react';
import {
  ApiSdk,
  ClientRouter,
  MediaLibrary,
  PhotoTransformation,
  type PhotoOp,
} from '../core/runtime/client-engines.ts';
import {
  drawBeforeAfterComparison,
  exportBrandedClinicCardBlob,
  STUDIO_PRESETS,
  type StudioPreset,
} from '../core/runtime/before-after.ts';
import { ExifCleaner } from '../core/runtime/pro-view.ts';
import { StrictPrivacy } from '../core/runtime/privacy-mode.ts';
import { BeautyProfile } from '../core/adapters/beauty-profile.ts';
import { EncryptedArchive } from '../core/adapters/encrypted-archive.ts';
import { ENGINE_REGISTRY } from '../core/registry/index.ts';
import type { TranslationDictionary } from '../core/i18n/index.ts';
import { PhotoEditorView } from './PhotoEditorView.tsx';

const PosterMakerView = lazy(() =>
  import('./PosterMakerView.tsx').then((m) => ({ default: m.PosterMakerView })),
);
const FaceBlurView = lazy(() =>
  import('./FaceBlurView.tsx').then((m) => ({ default: m.FaceBlurView })),
);

interface ClientStudioViewProps {
  t: TranslationDictionary;
  localeCode: string;
}

interface FileMeta {
  name: string;
  size: number;
  type: string;
  sha256: string;
  hasExif: boolean;
}

export function ClientStudioView({ t: _t, localeCode }: ClientStudioViewProps) {
  const isFa = localeCode === 'fa';
  const [studioTab, setStudioTab] = useState<'photo' | 'blur' | 'poster' | 'clinic'>('photo');
  const [sharedToBlur, setSharedToBlur] = useState<{ file: File; nonce: number } | null>(null);
  const [sharedToPoster, setSharedToPoster] = useState<{ file: File; nonce: number } | null>(null);
  const handoffNonceRef = useRef<number>(0);
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [meta, setMeta] = useState<FileMeta | null>(null);
  const [beforeBitmap, setBeforeBitmap] = useState<ImageBitmap | null>(null);
  const [afterBitmap, setAfterBitmap] = useState<ImageBitmap | null>(null);
  const [afterBlob, setAfterBlob] = useState<Blob | null>(null);
  const [brightness, setBrightness] = useState<number>(0);
  const [contrast, setContrast] = useState<number>(0);
  const [rotation, setRotation] = useState<number>(0);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [watermark, setWatermark] = useState<boolean>(false);
  const [strictPrivacy, setStrictPrivacy] = useState<boolean>(() => StrictPrivacy.isEnabled());
  const [splitPos, setSplitPos] = useState<number>(0.5);
  const [selectedEngine, setSelectedEngine] = useState<string>('photo-transformation');
  const [simulateGpu, setSimulateGpu] = useState<boolean>(false);
  const [busy, setBusy] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [clinicName, setClinicName] = useState<string>(
    () => (isFa ? 'کلینیک تخصصی و تحول چهره توانا' : 'TAVANAverse Aesthetic Clinic'),
  );
  const [generatingCard, setGeneratingCard] = useState<boolean>(false);

  // External API health checker (public base URL only — zero secrets stored here)
  const [apiBaseUrl, setApiBaseUrl] = useState<string>(
    () => (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '',
  );
  const [apiStatus, setApiStatus] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const draggingRef = useRef<boolean>(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const [inspected, hasExif, bmp] = await Promise.all([
        MediaLibrary.inspect(file),
        ExifCleaner.hasExif(file),
        createImageBitmap(file),
      ]);
      setSourceFile(file);
      setMeta({
        name: inspected.name,
        size: inspected.size,
        type: inspected.type,
        sha256: inspected.sha256,
        hasExif,
      });
      setBeforeBitmap(bmp);
      setAfterBitmap(bmp);
      setAfterBlob(file);
      setBrightness(0);
      setContrast(0);
      setRotation(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const runPipeline = async (opts: {
    b: number;
    c: number;
    rot: number;
    wm: boolean;
    stripOnly?: boolean;
  }) => {
    if (!sourceFile) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      let blob: Blob;
      if (opts.stripOnly) {
        blob = await ExifCleaner.clean(sourceFile);
      } else {
        const ops: PhotoOp[] = [];
        if (opts.rot !== 0) ops.push({ op: 'rotate', angle: opts.rot });
        if (opts.b !== 0) ops.push({ op: 'brightness', value: opts.b });
        if (opts.c !== 0) ops.push({ op: 'contrast', value: opts.c });
        blob = await PhotoTransformation.run(sourceFile, ops);
      }

      if (opts.wm) {
        const tempBmp = await createImageBitmap(blob);
        blob = await StrictPrivacy.addWatermark(tempBmp);
      }

      const processedBmp = await createImageBitmap(blob);
      setAfterBlob(blob);
      setAfterBitmap(processedBmp);
      setNotice(
        isFa ? 'پردازش آفلاین با موفقیت روی مرورگر انجام شد.' : 'Offline processing completed locally.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const applyPreset = async (preset: StudioPreset) => {
    setBrightness(preset.brightness);
    setContrast(preset.contrast);
    setRotation(preset.rotation);
    setShowGrid(preset.showGrid);
    setWatermark(preset.watermark);
    if (sourceFile) {
      await runPipeline({
        b: preset.brightness,
        c: preset.contrast,
        rot: preset.rotation,
        wm: preset.watermark,
        stripOnly: false,
      });
    } else {
      setNotice(
        isFa
          ? `تنظیمات «${preset.labelFa}» آماده شد؛ یک تصویر انتخاب کنید.`
          : `"${preset.labelEn}" preset selected; choose a local image to apply.`,
      );
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !beforeBitmap || !afterBitmap) return;
    drawBeforeAfterComparison(canvas, beforeBitmap, afterBitmap, {
      splitPos,
      showGrid,
    });
  }, [beforeBitmap, afterBitmap, splitPos, showGrid]);

  const updatePointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = (e.clientX - rect.left) / rect.width;
    setSplitPos(Math.max(0, Math.min(1, ratio)));
  };

  const toggleStrictPrivacy = () => {
    if (strictPrivacy) {
      StrictPrivacy.disable();
      setStrictPrivacy(false);
    } else {
      StrictPrivacy.enable();
      setStrictPrivacy(true);
    }
  };

  const handleSavePresetToProfile = async () => {
    try {
      const name = `studio-${new Date().toISOString().slice(0, 16).replace('T', '_')}`;
      await BeautyProfile.save(name, {
        source: 'client-studio',
        brightness,
        contrast,
        rotation,
        showGrid,
        watermark,
        strictPrivacy,
      });
      setNotice(
        isFa
          ? `تنظیمات فعلی با نام «${name}» در پروفایل‌های زیبایی (IndexedDB) ذخیره شد.`
          : `Current settings saved to Beauty Profiles as "${name}".`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleSaveToEncryptedVault = async () => {
    if (!afterBlob) return;
    try {
      const id = `photo_${Date.now()}.png`;
      await EncryptedArchive.save(id, afterBlob);
      setNotice(
        isFa
          ? `تصویر خروجی با شناسه «${id}» در آرشیو رمزنگاری‌شده (AES-GCM) ذخیره شد.`
          : `Processed image saved to Encrypted Vault as "${id}".`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleDownload = () => {
    if (!afterBlob) return;
    const url = URL.createObjectURL(afterBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tavana_processed_${Date.now()}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleLoadLiveClinicSample = async () => {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const sampleUrl = '/src/assets/images/hero_obsidian_gold_1798197278783.jpg';
      const response = await fetch(sampleUrl);
      if (!response.ok) {
        throw new Error(`Failed to load sample image (status: ${response.status})`);
      }
      const blob = await response.blob();
      const file = new File([blob], 'tavana_clinic_live_case.jpg', { type: 'image/jpeg' });
      const [inspected, hasExif, bmp] = await Promise.all([
        MediaLibrary.inspect(file),
        ExifCleaner.hasExif(file),
        createImageBitmap(file),
      ]);
      setSourceFile(file);
      setMeta({
        name: isFa ? 'پرونده نمونه کلینیک (زنده)' : 'Live Clinic Demo Case',
        size: inspected.size,
        type: inspected.type,
        sha256: inspected.sha256,
        hasExif,
      });
      setBeforeBitmap(bmp);

      // Generate enhanced clinic baseline (contrast +12, brightness +4)
      const ops: PhotoOp[] = [
        { op: 'brightness', value: 4 },
        { op: 'contrast', value: 12 },
      ];
      const processedBlob = await PhotoTransformation.run(file, ops);
      const processedBmp = await createImageBitmap(processedBlob);
      setAfterBlob(processedBlob);
      setAfterBitmap(processedBmp);
      setBrightness(4);
      setContrast(12);
      setRotation(0);
      setShowGrid(true);
      setSplitPos(0.5);
      setNotice(
        isFa
          ? 'پرونده نمونه کلینیک بارگذاری شد. اسلایدر مقایسه، شبکه نسبت طلایی و صدور کارت آماده استفاده هستند.'
          : 'Live Clinic Case loaded. Comparison slider, Golden Grid, and Clinic Card export are ready.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleExportClinicCard = async () => {
    if (!beforeBitmap || !afterBitmap) return;
    setGeneratingCard(true);
    setError(null);
    try {
      const cardBlob = await exportBrandedClinicCardBlob(beforeBitmap, afterBitmap, {
        clinicName: clinicName.trim() || undefined,
        caseId: `TVN-CLINIC-${(meta?.sha256 || '2026').slice(0, 8).toUpperCase()}`,
        dateStr: new Date().toLocaleDateString(isFa ? 'fa-IR' : 'en-US'),
        sha256: meta?.sha256,
      });
      const url = URL.createObjectURL(cardBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tavana_clinic_card_${Date.now()}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice(
        isFa
          ? 'کارت رسمی و مجلل مشاوره کلینیک (۱۲۰۰x۸۰۰) با موفقیت تولید و دانلود شد.'
          : 'High-res 1200x800 Branded Clinic Consultation Card generated and downloaded.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setGeneratingCard(false);
    }
  };

  const handleCheckApiHealth = async () => {
    setApiStatus(null);
    if (!apiBaseUrl.trim()) {
      setApiStatus(
        isFa ? 'ابتدا آدرس http/https سرور API را وارد کنید.' : 'Enter an http/https API base URL first.',
      );
      return;
    }
    try {
      const data = await ApiSdk.checkHealth(apiBaseUrl);
      setApiStatus(
        isFa
          ? `متصل شد · موتورها: ${String(data.engines ?? '?')} · GPU: ${data.gpu ? 'بله' : 'خیر'}`
          : `Connected · engines: ${String(data.engines ?? '?')} · GPU: ${data.gpu ? 'yes' : 'no'}`,
      );
    } catch (err) {
      setApiStatus(err instanceof Error ? err.message : String(err));
    }
  };

  const curlSnippet = `curl -X POST "${(apiBaseUrl || 'https://YOUR_API_HOST').replace(/\/$/, '')}/api/v1/run/${selectedEngine}" -H "Content-Type: application/json" -H "Authorization: Bearer $TAVANA_GPU_TOKEN" -d '{"payload":{"op":"list"}}'`;

  const handleCopyCurl = async () => {
    try {
      await navigator.clipboard.writeText(curlSnippet);
      setNotice(isFa ? 'دستور curl کپی شد.' : 'curl command copied.');
    } catch {
      setError(isFa ? 'دسترسی به کلیپ‌بورد در این مرورگر ممکن نشد.' : 'Clipboard access unavailable.');
    }
  };

  const routeInfo = ClientRouter.pickEffective(
    selectedEngine,
    { gpu: simulateGpu },
    strictPrivacy,
  );

  return (
    <div className="space-y-6 pb-10">
      <div
        role="tablist"
        aria-label={isFa ? 'بخش‌های استودیو' : 'Studio sections'}
        className="max-w-2xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-2xl border border-[#D4AF37]/25 bg-[#0D0B09] p-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={studioTab === 'photo'}
          onClick={() => setStudioTab('photo')}
          className={`min-h-[42px] rounded-xl text-xs font-semibold px-1.5 transition-colors cursor-pointer ${
            studioTab === 'photo'
              ? 'bg-[#D4AF37]/20 text-[#FAF3E3] border border-[#D4AF37]/45'
              : 'text-[#B8A98E] border border-transparent hover:text-[#FAF3E3]'
          }`}
        >
          {isFa ? 'ویرایشگر عکس' : 'Photo Editor'}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={studioTab === 'blur'}
          onClick={() => setStudioTab('blur')}
          className={`min-h-[42px] rounded-xl text-xs font-semibold px-1.5 transition-colors cursor-pointer ${
            studioTab === 'blur'
              ? 'bg-[#D4AF37]/20 text-[#FAF3E3] border border-[#D4AF37]/45'
              : 'text-[#B8A98E] border border-transparent hover:text-[#FAF3E3]'
          }`}
        >
          {isFa ? 'تار کردن چهره' : 'Face Blur'}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={studioTab === 'poster'}
          onClick={() => setStudioTab('poster')}
          className={`min-h-[42px] rounded-xl text-xs font-semibold px-1.5 transition-colors cursor-pointer ${
            studioTab === 'poster'
              ? 'bg-[#D4AF37]/20 text-[#FAF3E3] border border-[#D4AF37]/45'
              : 'text-[#B8A98E] border border-transparent hover:text-[#FAF3E3]'
          }`}
        >
          {isFa ? 'پوسترساز' : 'Poster Maker'}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={studioTab === 'clinic'}
          onClick={() => setStudioTab('clinic')}
          className={`min-h-[42px] rounded-xl text-xs font-semibold px-1.5 transition-colors cursor-pointer ${
            studioTab === 'clinic'
              ? 'bg-[#D4AF37]/20 text-[#FAF3E3] border border-[#D4AF37]/45'
              : 'text-[#B8A98E] border border-transparent hover:text-[#FAF3E3]'
          }`}
        >
          {isFa ? 'استودیو کلینیک' : 'Clinic Studio'}
        </button>
      </div>

      {studioTab === 'photo' ? (
        <PhotoEditorView
          localeCode={localeCode}
          onSendToBlur={(file) => {
            handoffNonceRef.current += 1;
            setSharedToBlur({ file, nonce: handoffNonceRef.current });
            setStudioTab('blur');
          }}
          onSendToPoster={(file) => {
            handoffNonceRef.current += 1;
            setSharedToPoster({ file, nonce: handoffNonceRef.current });
            setStudioTab('poster');
          }}
        />
      ) : studioTab === 'blur' ? (
        <Suspense
          fallback={
            <div className="py-16 text-center text-xs text-[#B8A98E]">
              {isFa ? 'در حال بارگذاری...' : 'Loading...'}
            </div>
          }
        >
          <FaceBlurView
            localeCode={localeCode}
            incomingFile={sharedToBlur}
            onSendToPoster={(file) => {
              handoffNonceRef.current += 1;
              setSharedToPoster({ file, nonce: handoffNonceRef.current });
              setStudioTab('poster');
            }}
          />
        </Suspense>
      ) : studioTab === 'poster' ? (
        <Suspense
          fallback={
            <div className="py-16 text-center text-xs text-[#B8A98E]">
              {isFa ? 'در حال بارگذاری...' : 'Loading...'}
            </div>
          }
        >
          <PosterMakerView localeCode={localeCode} incomingFile={sharedToPoster} />
        </Suspense>
      ) : (
        <div className="space-y-8">
      <header className="border-b border-[#D4AF37]/20 pb-6 space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-3.5 py-1 text-xs font-semibold text-[#D4AF37]">
          <Sliders className="h-3.5 w-3.5" />
          <span>{isFa ? 'استودیو کلاینت‌ساید آفلاین (Track A)' : 'Offline Client-Side Studio (Track A)'}</span>
        </div>
        <h1 className="font-luxury-display text-3xl sm:text-4xl font-bold text-[#FAF3E3]">
          {isFa ? 'استودیو پردازش، کلینیک و مقایسه قبل/بعد' : 'Client Studio, Clinic Pack & Before/After'}
        </h1>
        <p className="text-base text-[#B8A98E] max-w-3xl leading-relaxed">
          {isFa
            ? 'تمام پردازش‌های این بخش مستقیماً داخل مرورگر با Canvas و WebCrypto انجام می‌شوند (بدون ارسال تصویر به سرور). پریست‌های یک‌لمسی کلینیک، ذخیره در پروفایل زیبایی و بایگانی رمزنگاری‌شده همگی متصل هستند.'
            : 'All processing runs locally in your browser via Canvas and WebCrypto with zero uploads. One-tap clinic presets, Beauty Profiles, and the AES-GCM Vault are now connected directly.'}
        </p>
      </header>

      {error && (
        <div className="p-4 rounded-xl border border-red-500/40 bg-red-500/10 text-sm text-red-200 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="p-4 rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 text-sm text-[#F0DEC0] flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#D4AF37] shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <section className="rounded-2xl border border-[#D4AF37]/20 bg-[#12100E] p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#FAF3E3]">
            {isFa ? 'بسته سریع کلینیک و سالن (یک لمس)' : 'Clinic & Salon Quick Pack (1-Tap)'}
          </h2>
          <span className="text-[11px] text-[#B8A98E]">
            {isFa
              ? 'یادآوری صادقانه: شبیه‌سازی بصری است، نه نتیجه یا پیش‌بینی پزشکی.'
              : 'Visual simulation only — not a medical outcome or prediction.'}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {STUDIO_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              disabled={busy}
              onClick={() => applyPreset(preset)}
              className="min-h-[44px] rounded-xl border border-[#D4AF37]/30 bg-[#0D0B09] px-4 text-xs font-semibold text-[#F0DEC0] hover:border-[#D4AF37] hover:bg-[#191612] transition-colors cursor-pointer disabled:opacity-50"
            >
              {isFa ? preset.labelFa : preset.labelEn}
            </button>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-5 rounded-2xl border border-[#D4AF37]/25 bg-[#0D0B09] p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#12100E] px-3 text-xs font-semibold text-[#F0DEC0] hover:bg-[#191612] cursor-pointer">
              <Upload className="h-4 w-4 text-[#D4AF37] shrink-0" />
              <span>{isFa ? 'انتخاب تصویر' : 'Choose Local Image'}</span>
              <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
            </label>
            <button
              type="button"
              disabled={busy}
              onClick={handleLoadLiveClinicSample}
              className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/50 bg-gradient-to-r from-[#D4AF37]/20 via-[#F0DEC0]/15 to-[#D4AF37]/20 px-3 text-xs font-semibold text-[#FAF3E3] hover:border-[#D4AF37] hover:bg-[#D4AF37]/30 transition-all cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4 text-[#D4AF37] shrink-0" />
              <span>{isFa ? 'نمونه زنده کلینیک' : 'Live Clinic Case'}</span>
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs text-[#B8A98E] mb-1">
                <span>{isFa ? 'روشنایی' : 'Brightness'}</span>
                <span>{brightness}</span>
              </div>
              <input
                type="range"
                min={-100}
                max={100}
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                className="w-full accent-[#D4AF37]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-[#B8A98E] mb-1">
                <span>{isFa ? 'کنتراست' : 'Contrast'}</span>
                <span>{contrast}</span>
              </div>
              <input
                type="range"
                min={-100}
                max={100}
                value={contrast}
                onChange={(e) => setContrast(Number(e.target.value))}
                className="w-full accent-[#D4AF37]"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="min-h-[40px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D4AF37]/30 bg-[#12100E] px-3 text-xs text-[#F0DEC0] cursor-pointer"
              >
                <RotateCw className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span>{rotation}°</span>
              </button>
              <button
                type="button"
                onClick={() => setShowGrid((g) => !g)}
                className={`min-h-[40px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 text-xs cursor-pointer ${
                  showGrid
                    ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#FAF3E3]'
                    : 'border-[#D4AF37]/25 bg-[#12100E] text-[#B8A98E]'
                }`}
              >
                <Grid className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span>{isFa ? 'شبکه طلایی' : 'Golden Grid'}</span>
              </button>
            </div>

            <label className="flex items-center justify-between gap-3 rounded-xl border border-[#D4AF37]/20 bg-[#12100E] px-4 py-3 text-xs text-[#F0DEC0] cursor-pointer">
              <span>{isFa ? 'واترمارک Privacy-Processed' : 'Privacy-Processed Watermark'}</span>
              <input
                type="checkbox"
                checked={watermark}
                onChange={(e) => setWatermark(e.target.checked)}
                className="accent-[#D4AF37]"
              />
            </label>

            <button
              type="button"
              onClick={toggleStrictPrivacy}
              className={`w-full min-h-[44px] flex items-center justify-between rounded-xl border px-4 text-xs font-semibold cursor-pointer ${
                strictPrivacy
                  ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#FAF3E3]'
                  : 'border-[#D4AF37]/25 bg-[#12100E] text-[#B8A98E]'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Shield className="h-4 w-4 text-[#D4AF37]" />
                {isFa ? 'حالت حریم خصوصی سخت‌گیرانه' : 'Strict Privacy Mode'}
              </span>
              <span>{strictPrivacy ? 'ON' : 'OFF'}</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!sourceFile || busy}
                onClick={() =>
                  runPipeline({ b: brightness, c: contrast, rot: rotation, wm: watermark })
                }
                className="min-h-[44px] rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F0DEC0] text-[#09090B] text-xs font-semibold disabled:opacity-40 cursor-pointer"
              >
                {isFa ? 'اعمال تغییرات' : 'Apply Edits'}
              </button>
              <button
                type="button"
                disabled={!sourceFile || busy}
                onClick={() =>
                  runPipeline({
                    b: 0,
                    c: 0,
                    rot: 0,
                    wm: watermark,
                    stripOnly: true,
                  })
                }
                className="min-h-[44px] rounded-xl border border-[#D4AF37]/35 bg-[#12100E] text-[#F0DEC0] text-xs font-semibold disabled:opacity-40 cursor-pointer"
              >
                {isFa ? 'حذف EXIF' : 'Strip EXIF'}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2 pt-2 border-t border-[#D4AF37]/15">
              <button
                type="button"
                onClick={handleSavePresetToProfile}
                className="min-h-[40px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/30 bg-[#12100E] text-xs text-[#F0DEC0] hover:bg-[#191612] cursor-pointer"
              >
                <Database className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span>{isFa ? 'ذخیره تنظیمات در پروفایل زیبایی' : 'Save Settings to Profile'}</span>
              </button>
              <button
                type="button"
                disabled={!afterBlob}
                onClick={handleSaveToEncryptedVault}
                className="min-h-[40px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/30 bg-[#12100E] text-xs text-[#F0DEC0] hover:bg-[#191612] disabled:opacity-40 cursor-pointer"
              >
                <Lock className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span>{isFa ? 'ذخیره تصویر در آرشیو رمزنگاری‌شده' : 'Save Photo to Encrypted Vault'}</span>
              </button>
              {afterBlob && (
                <button
                  type="button"
                  onClick={handleDownload}
                  className="min-h-[40px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/30 bg-[#12100E] text-xs text-[#F0DEC0] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-[#D4AF37]" />
                  <span>{isFa ? 'دانلود تصویر پردازش‌شده' : 'Download Processed Photo'}</span>
                </button>
              )}

              {beforeBitmap && afterBitmap && (
                <div className="pt-3 border-t border-[#D4AF37]/25 space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-[#FAF3E3]">
                    <span className="font-semibold inline-flex items-center gap-1.5 text-[#D4AF37]">
                      <Award className="h-3.5 w-3.5" />
                      {isFa ? 'کارت رسمی مشاوره کلینیک' : 'Branded Clinic Card'}
                    </span>
                    <span className="text-[10px] text-[#8E816C]">1200x800 PNG</span>
                  </div>
                  <input
                    type="text"
                    value={clinicName}
                    onChange={(e) => setClinicName(e.target.value)}
                    placeholder={isFa ? 'نام کلینیک یا مرکز زیبایی' : 'Clinic / Center Name'}
                    className="w-full min-h-[36px] rounded-lg border border-[#D4AF37]/30 bg-[#09090B] px-3 text-xs text-[#FAF3E3]"
                  />
                  <button
                    type="button"
                    disabled={generatingCard}
                    onClick={handleExportClinicCard}
                    className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F0DEC0] text-[#09090B] text-xs font-bold hover:brightness-110 cursor-pointer disabled:opacity-50"
                  >
                    <Award className="h-4 w-4" />
                    <span>
                      {generatingCard
                        ? isFa
                          ? 'در حال رندر کارت رسمی...'
                          : 'Rendering Card...'
                        : isFa
                          ? 'دانلود کارت رسمی مشاوره کلینیک'
                          : 'Export Branded Consultation Card'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {meta && (
            <div className="rounded-xl border border-[#D4AF37]/20 bg-[#12100E] p-4 space-y-1.5 text-xs">
              <div className="text-[#FAF3E3] font-semibold truncate">{meta.name}</div>
              <div className="text-[#B8A98E]">
                {meta.size} bytes · {meta.type || 'image'}
              </div>
              <div className="flex items-center gap-1.5">
                {meta.hasExif ? (
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                )}
                <span className="text-[#F0DEC0]">
                  {meta.hasExif
                    ? isFa
                      ? 'EXIF در فایل اصلی تشخیص داده شد'
                      : 'EXIF detected in original JPEG'
                    : isFa
                      ? 'متادیتای EXIF در فایل اصلی یافت نشد'
                      : 'No JPEG EXIF marker detected'}
                </span>
              </div>
              <div className="font-mono text-[10px] text-[#8E816C] break-all">
                SHA-256: {meta.sha256}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0D0B09] p-6">
            {beforeBitmap && afterBitmap ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-[#B8A98E]">
                  <span>{isFa ? 'قبل (سمت چپ) / بعد (سمت راست)' : 'Before (Left) / After (Right)'}</span>
                  <span>{Math.round(splitPos * 100)}%</span>
                </div>
                <canvas
                  ref={canvasRef}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    draggingRef.current = true;
                    updatePointerPos(e);
                  }}
                  onPointerMove={(e) => {
                    if (draggingRef.current) updatePointerPos(e);
                  }}
                  onPointerUp={() => {
                    draggingRef.current = false;
                  }}
                  onPointerCancel={() => {
                    draggingRef.current = false;
                  }}
                  className="w-full h-auto max-h-[520px] object-contain rounded-xl border border-[#D4AF37]/30 touch-none cursor-ew-resize bg-[#09090B]"
                />
              </div>
            ) : (
              <div className="py-24 text-center rounded-xl border border-dashed border-[#D4AF37]/25 text-sm text-[#B8A98E]">
                {isFa
                  ? 'یک تصویر محلی انتخاب کنید تا اسلایدر مقایسه قبل/بعد و شبکه نسبت طلایی فعال شود.'
                  : 'Select a local image to activate the Before/After slider and Golden Grid.'}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#12100E] p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#FAF3E3]">
                {isFa ? 'بررسی مسیریابی ClientRouter' : 'Live ClientRouter Inspector'}
              </h2>
              <select
                value={selectedEngine}
                onChange={(e) => setSelectedEngine(e.target.value)}
                className="w-full min-h-[40px] rounded-lg border border-[#D4AF37]/30 bg-[#0D0B09] px-3 text-xs text-[#FAF3E3]"
              >
                {ENGINE_REGISTRY.map((eng) => (
                  <option key={eng.id} value={eng.id}>
                    {eng.id}
                  </option>
                ))}
              </select>
              <label className="flex items-center justify-between text-xs text-[#B8A98E]">
                <span>{isFa ? 'دسترسی به GPU ابری' : 'Cloud GPU available'}</span>
                <input
                  type="checkbox"
                  checked={simulateGpu}
                  onChange={(e) => setSimulateGpu(e.target.checked)}
                  className="accent-[#D4AF37]"
                />
              </label>
              <div className="font-mono text-xs text-[#D4AF37]">
                route → {routeInfo.effectiveMode}
                {routeInfo.cloudBlocked ? ' (cloud blocked by StrictPrivacy)' : ''}
              </div>
            </div>

            <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#12100E] p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#FAF3E3] inline-flex items-center gap-2">
                <Plug className="h-4 w-4 text-[#D4AF37]" />
                <span>{isFa ? 'تست اتصال و نمونه API' : 'API Health Check & Sample'}</span>
              </h2>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={apiBaseUrl}
                  onChange={(e) => setApiBaseUrl(e.target.value)}
                  placeholder="https://api.example.com"
                  className="flex-1 min-w-0 min-h-[38px] rounded-lg border border-[#D4AF37]/30 bg-[#0D0B09] px-3 text-xs text-[#FAF3E3] font-mono"
                />
                <button
                  type="button"
                  onClick={handleCheckApiHealth}
                  className="min-h-[38px] px-3 rounded-lg border border-[#D4AF37]/40 bg-[#191612] text-xs font-semibold text-[#F0DEC0] cursor-pointer whitespace-nowrap"
                >
                  {isFa ? 'بررسی' : 'Ping'}
                </button>
              </div>
              {apiStatus && (
                <div className="text-[11px] font-mono text-[#D4AF37] break-words">{apiStatus}</div>
              )}
              <button
                type="button"
                onClick={handleCopyCurl}
                className="w-full min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D4AF37]/25 bg-[#0D0B09] text-[11px] text-[#B8A98E] hover:text-[#FAF3E3] cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span>{isFa ? 'کپی دستور curl (با $TAVANA_GPU_TOKEN)' : 'Copy curl (with $TAVANA_GPU_TOKEN)'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
        </div>
      )}
    </div>
  );
}
