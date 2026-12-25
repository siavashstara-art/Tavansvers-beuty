import type { RoadmapPhase } from '../types/feature.ts';

export const IMPLEMENTATION_ROADMAP: readonly RoadmapPhase[] = [
  {
    phase: 1,
    title: { en: 'Foundation & Architecture', fa: 'زیرساخت و معماری پایه' },
    summary: {
      en: 'Repository structure, 14 permanent docs, 19 engine contracts, feature registry, fa/en localization, Android/PWA shell, and automated tests.',
      fa: 'ساختار مخزن، ۱۴ سند دائمی، قرارداد ۱۹ موتور، رجیستری قابلیت‌ها، دوزبانه‌سازی فارسی/انگلیسی، پوسته PWA/اندروید و تست‌های خودکار.',
    },
    dependencies: ['None'],
    deliverables: [
      { en: '14 permanent markdown specification documents', fa: '۱۴ سند دائمی مشخصات فنی' },
      { en: '19 modular engine contracts & registry', fa: 'قرارداد و رجیستری ۱۹ موتور مستقل' },
      { en: 'Bilingual RTL/LTR luxury application shell', fa: 'پوسته فوق‌لوکس دوزبانه راست‌به‌چپ و چپ‌به‌راست' },
      { en: 'PWA manifest, PNG icons & capacitor.config.ts', fa: 'مانیفست PWA، آیکون‌های PNG و تنظیمات Capacitor' },
      { en: 'Automated Node test suite with real exit codes', fa: 'تست‌های خودکار واقعی با کد خروج معتبر' },
    ],
    acceptanceCriteria: [
      { en: 'All 19 engines registered honestly as SCAFFOLDED', fa: 'ثبت صادقانه تمام ۱۹ موتور با وضعیت ساختاریافته' },
      { en: 'Zero fake AI outputs or CONNECTED claims', fa: 'عدم وجود خروجی جعلی AI یا ادعای اتصال کاذب' },
      { en: 'npm test, npm run lint, and npm run build pass with exit 0', fa: 'اجرای موفق تست، بررسی تایپ و بیلد با کد خروج ۰' },
    ],
    isCurrent: true,
  },
  {
    phase: 2,
    title: { en: 'Auth, Media & Privacy Foundations', fa: 'احراز هویت، رسانه و حریم خصوصی' },
    summary: {
      en: 'Authentication, user profiles, isolated media upload & storage, project management, RBAC, and separate processing/publishing consents.',
      fa: 'احراز هویت، پروفایل، آپلود ایزوله رسانه، مدیریت پروژه، دسترسی مبتنی بر نقش و رضایت‌نامه‌های جداگانه.',
    },
    dependencies: ['Phase 1 complete', 'Owner choice of DB/auth/storage provider'],
    deliverables: [
      { en: 'User authentication & RBAC roles', fa: 'ورود کاربر و نقش‌های دسترسی' },
      { en: 'Isolated private-originals & export buckets', fa: 'تفکیک واقعی فضای ذخیره خصوصی و خروجی' },
      { en: 'Consent capture & revocation workflow', fa: 'ثبت و لغو مجوزهای پردازش و انتشار' },
      { en: 'Privacy checkpoints & audit log foundation', fa: 'نقاط کنترل حریم خصوصی و ثبت لاگ ممیزی' },
    ],
    acceptanceCriteria: [
      { en: 'Unauthorized media reads rejected cleanly', fa: 'مسدودسازی دسترسی غیرمجاز به فایل‌های خصوصی' },
      { en: 'Publish flag blocked without publishConsent', fa: 'جلوگیری از انتشار بدون رضایت‌نامه جداگانه' },
    ],
    isCurrent: false,
    blockerNote: {
      en: 'Requires explicit owner authorization to select and provision database/storage services.',
      fa: 'نیازمند انتخاب و تایید صریح مالک برای سرویس دیتابیس و ذخیره‌سازی.',
    },
  },
  {
    phase: 3,
    title: { en: 'Photo Transformation & Continuous Morph', fa: 'تحول عکس و تغییر تناسب پیوسته' },
    summary: {
      en: 'Region selection, independent scaling/reduction sliders, proportional vs shape separation, undo/redo, reset, compare, and versions.',
      fa: 'انتخاب ناحیه، اسلایدر بزرگ‌نمایی/کوچک‌نمایی مستقل، تفکیک مقیاس از فرم، بازگشت/تکرار و مقایسه قبل و بعد.',
    },
    dependencies: ['Phase 2'],
    deliverables: [
      { en: 'Interactive region selection & sliders UI', fa: 'رابط انتخاب ناحیه و اسلایدرهای پیوسته' },
      { en: 'Geometric reconstruction & transition blending', fa: 'بازسازی هندسی و گذارهای طبیعی' },
      { en: 'Undo, redo, reset, versions & before/after compare', fa: 'تاریخچه تغییرات، بازنشانی و مقایسه قبل و بعد' },
    ],
    acceptanceCriteria: [
      { en: 'Unrelated regions remain unchanged during single-region morph', fa: 'ثابت ماندن نواحی غیرمرتبط هنگام تغییر یک ناحیه' },
      { en: 'No global zoom/crop substituted for body morphing', fa: 'عدم استفاده از زوم ساده به‌جای تحول اندام' },
    ],
    isCurrent: false,
  },
  {
    phase: 4,
    title: { en: 'Avatar Production & My Dream Avatar', fa: 'تولید آواتار و آواتار رویایی من' },
    summary: {
      en: 'Internal admin production studio (5–6 base avatars per category) separated from user-facing My Dream Avatar builder with Avatar DNA.',
      fa: 'استودیوی داخلی ادمین (۵ تا ۶ مدل پایه در هر دسته) جدا از سازنده سرگرمی آواتار رویایی من.',
    },
    dependencies: ['Phase 2', 'Phase 3'],
    deliverables: [
      { en: 'Internal admin avatar studio & release toggles', fa: 'استودیوی داخلی و کنترل انتشار به کاربران' },
      { en: 'My Dream Avatar customization studio', fa: 'استودیوی شخصی‌سازی آواتار رویایی من' },
      { en: 'Persistent Avatar DNA & style presets', fa: 'ذخیره‌سازی Avatar DNA و استایل‌های آماده' },
      { en: 'Accessories library integration', fa: 'یکپارچه‌سازی کتابخانه اکسسوری' },
    ],
    acceptanceCriteria: [
      { en: 'Unpublished internal models never leak to user catalog', fa: 'عدم نمایش مدل‌های منتشرنشده در بخش کاربران' },
      { en: 'Multiple looks generated from identical Avatar DNA identity', fa: 'ساخت چندین استایل از یک هویت ثابت آواتار' },
    ],
    isCurrent: false,
  },
  {
    phase: 5,
    title: { en: 'Video Processing Foundation', fa: 'زیرساخت پردازش ویدیو' },
    summary: {
      en: 'Frame-by-frame pipeline, motion tracking, temporal consistency, occlusion handling, persistent face blur, and failed-frame detection.',
      fa: 'پایپلاین فریم‌به‌فریم، ردیابی حرکت، ثبات زمانی، مدیریت هم‌پوشانی، بلور پایدار و تشخیص فریم معیوب.',
    },
    dependencies: ['Phase 2', 'Phase 3'],
    deliverables: [
      { en: 'Motion tracking & temporal smoothing worker', fa: 'سرویس ردیابی حرکت و هموارسازی زمانی' },
      { en: 'Persistent privacy blur & new-face detector', fa: 'بلور پایدار چهره و تشخیص چهره‌های جدید' },
      { en: 'Manual correction timeline & failed-frame alerts', fa: 'تایم‌لاین اصلاح دستی و هشدار فریم معیوب' },
    ],
    acceptanceCriteria: [
      { en: 'No single-frame unrelated filter processing', fa: 'عدم پردازش ویدیو به صورت فیلترهای مستقل تک‌فریم' },
      { en: 'Privacy blur remains locked across moving occlusions', fa: 'پایداری ماسک حریم خصوصی در حرکت و هم‌پوشانی' },
    ],
    isCurrent: false,
  },
  {
    phase: 6,
    title: { en: 'Workspaces, Try-On, Clinic & API/SDK', fa: 'فضاهای حرفه‌ای، پرو مجازی، کلینیک و API/SDK' },
    summary: {
      en: '7 professional workflows, virtual try-on across 9 clothing categories, labeled clinic simulations, and versioned API/SDK foundation.',
      fa: '۷ فضای کاری حرفه‌ای، پرو مجازی ۹ دسته پوشاک، شبیه‌سازی کلینیک با برچسب غیرپزشکی و پایه API/SDK.',
    },
    dependencies: ['Phase 3', 'Phase 4', 'Phase 5'],
    deliverables: [
      { en: '7 distinct professional workspace flows', fa: '۷ گردش کار متمایز حرفه‌ای' },
      { en: 'Virtual try-on & campaign export pipeline', fa: 'پرو مجازی و خروجی تبلیغاتی' },
      { en: 'Clinic visual-only disclaimer enforcement', fa: 'اعمال اجباری برچسب شبیه‌سازی غیرپزشکی' },
      { en: 'Authorized /api/v1 gateway & TypeScript SDK', fa: 'درگاه امن /api/v1 و SDK تایپ‌شده' },
    ],
    acceptanceCriteria: [
      { en: 'Workspace tenants remain strictly isolated', fa: 'ایزوله‌سازی کامل داده‌های فضاهای کاری مختلف' },
      { en: 'API quotas and key scopes enforced server-side', fa: 'اعمال محدودیت مصرف و دسترسی کلید API در سرور' },
    ],
    isCurrent: false,
  },
  {
    phase: 7,
    title: { en: 'AI Providers, Audits & Android/PWA Release', fa: 'اتصال AI، ممیزی و انتشار اندروید/PWA' },
    summary: {
      en: 'Production AI provider integrations, voice character styling, performance & security audits, and native Capacitor Android/iOS build.',
      fa: 'اتصال سرویس‌های واقعی هوش مصنوعی، استایل صدا، ممیزی امنیت و ساخت خروجی بومی اندروید/iOS با Capacitor.',
    },
    dependencies: ['Phases 2–6', 'Owner authorization for paid AI APIs & store signing'],
    deliverables: [
      { en: 'Production AI adapters & voice integration', fa: 'آداپتورهای واقعی AI و یکپارچه‌سازی صدا' },
      { en: 'Security & performance audit reports', fa: 'گزارش‌های ممیزی امنیتی و کارایی' },
      { en: 'Signed Android APK/AAB via Capacitor', fa: 'خروجی امضاشده اندروید APK/AAB با Capacitor' },
    ],
    acceptanceCriteria: [
      { en: 'Zero critical security findings open', fa: 'صفر آسیب‌پذیری بحرانی باز' },
      { en: 'Verified installable Android release artifact', fa: 'خروجی تاییدشده قابل نصب روی اندروید' },
    ],
    isCurrent: false,
    blockerNote: {
      en: 'Paid AI APIs and app-store signing require explicit owner approval.',
      fa: 'فعال‌سازی APIهای پولی و امضای انتشار نیازمند تایید صریح مالک است.',
    },
  },
];
