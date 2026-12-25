import type { FeatureRecord } from '../types/feature.ts';

export const FEATURE_REGISTRY: readonly FeatureRecord[] = [
  // Platform Foundation
  {
    id: 'plat-i18n-fa-en',
    category: 'platform-foundation',
    title: { en: 'Bilingual RTL/LTR Interface (fa & en)', fa: 'رابط دوزبانه راست‌به‌چپ و چپ‌به‌راست' },
    description: {
      en: 'Extensible locale registry launching with Persian (fa, RTL) and English (en, LTR) with seamless direction mirroring.',
      fa: 'رجیستری زبان توسعه‌پذیر با پشتیبانی اولیه از فارسی و انگلیسی و آینه‌سازی کامل جهت.',
    },
    status: 'TESTED',
    phase: 1,
    relatedEngines: [],
    evidence: 'Verified by tests/phase1.test.ts key-parity and dynamic locale registration checks.',
  },
  {
    id: 'plat-android-pwa-shell',
    category: 'platform-foundation',
    title: { en: 'Android-Ready PWA Shell & Capacitor Config', fa: 'پوسته PWA آماده اندروید و پیکربندی Capacitor' },
    description: {
      en: 'vite-plugin-pwa manifest, Workbox caching, 4 binary PNG icons, safe-area layout, ≥44px mobile touch nav, and capacitor.config.ts.',
      fa: 'مانیفست PWA، کش Workbox، ۴ آیکون PNG استاندارد، ناوبری لمسی موبایل و فایل capacitor.config.ts.',
    },
    status: 'TESTED',
    phase: 1,
    relatedEngines: [],
    evidence: 'Icons validated by PNG signature test; capacitor.config.ts present; production build succeeds.',
  },
  {
    id: 'plat-luxury-theme',
    category: 'platform-foundation',
    title: { en: 'Obsidian Black, Gold & Champagne Theme', fa: 'تم فوق‌لوکس سیاه، طلایی و شامپاینی' },
    description: {
      en: 'High-contrast luxury visual system with Cormorant Garamond & Vazirmatn large expressive typography.',
      fa: 'سیستم بصری لوکس با کنتراست بالا و تایپوگرافی درشت و زیبای انگلیسی و فارسی.',
    },
    status: 'IMPLEMENTED',
    phase: 1,
    relatedEngines: [],
    evidence: 'Applied across index.html, src/index.css, PWA icons, and React shell components.',
  },
  {
    id: 'plat-provider-adapter',
    category: 'platform-foundation',
    title: { en: 'Provider-Agnostic AI Adapter Boundary', fa: 'مرز آداپتور مستقل از تامین‌کننده AI' },
    description: {
      en: 'Swappable AIProviderAdapter interface enforcing zero hard-coded vendor dependency and zero mock AI outputs.',
      fa: 'رابط قابل تعویض تامین‌کننده هوش مصنوعی بدون قفل‌شدن به یک سرویس و بدون خروجی جعلی.',
    },
    status: 'TESTED',
    phase: 1,
    relatedEngines: ['ai-generation', 'voice-character'],
    evidence: 'Verified by tests/phase1.test.ts ensuring unconnected slots throw PROVIDER_NOT_CONNECTED.',
  },

  // Core Engines
  {
    id: 'eng-19-registry',
    category: 'core-engines',
    title: { en: '19 Independent Engine Module Contracts', fa: 'قرارداد ماژولار ۱۹ موتور مستقل' },
    description: {
      en: 'All 19 SCRIPT 01 engines registered as separate architectural modules under src/core/modules/ with non-mock execution guards.',
      fa: 'تمام ۱۹ موتور مشخصات اصلی به‌صورت ماژول‌های مستقل با محافظ عدم اجرای جعلی ثبت شده‌اند.',
    },
    status: 'TESTED',
    phase: 1,
    relatedEngines: [
      'face-transformation',
      'body-transformation',
      'beauty-makeup',
      'hair-hairstyle',
      'skin-transformation',
      'fashion-virtual-tryon',
      'accessories-styling',
      'avatar-production',
      'user-avatar-customization',
      'photo-transformation',
      'video-transformation',
      'motion-tracking',
      'continuous-morph',
      'privacy-protection',
      'clinic-simulation',
      'ai-generation',
      'voice-character',
      'api-sdk',
      'media-library',
    ],
    evidence: 'Verified by tests/phase1.test.ts checking unique IDs, paths, and ENGINE_NOT_IMPLEMENTED guards.',
  },

  // Internal Avatar Production
  {
    id: 'avatar-int-base-models',
    category: 'internal-avatar-production',
    title: { en: 'Female & Male Base Avatar Library (5–6 Starter Models Each)', fa: 'کتابخانه ۵ تا ۶ مدل پایه زن و مرد' },
    description: {
      en: 'Internal studio schema supporting female and male base models, private libraries, and compatibility graphs.',
      fa: 'ساختار استودیوی داخلی برای تعریف مدل‌های پایه زن و مرد، کتابخانه خصوصی و ماتریس سازگاری.',
    },
    status: 'SCAFFOLDED',
    phase: 4,
    relatedEngines: ['avatar-production'],
    evidence: 'Typed via InternalAvatarBaseModel in src/core/types/avatar.ts; admin studio UI planned for Phase 4.',
  },
  {
    id: 'avatar-int-release-gate',
    category: 'internal-avatar-production',
    title: { en: 'Admin Release Gating to User Catalog', fa: 'کنترل انتشار مدل‌ها به کاربران' },
    description: {
      en: 'Separation between internal production libraries and user-facing entertainment avatars via publishedToUsers flag.',
      fa: 'جداسازی کامل کتابخانه تولید داخلی از آواتار رویایی من با پرچم publishedToUsers.',
    },
    status: 'SCAFFOLDED',
    phase: 4,
    relatedEngines: ['avatar-production', 'user-avatar-customization'],
    evidence: 'Contract enforced in src/core/types/avatar.ts.',
  },

  // My Dream Avatar
  {
    id: 'avatar-dream-builder',
    category: 'dream-avatar',
    title: { en: 'My Dream Avatar Entertainment Builder', fa: 'آواتار رویایی من (سازنده سرگرمی)' },
    description: {
      en: 'User-facing customization for hair, skin tone, eyes, eyebrows, nose, lips, body, outfits, and accessories.',
      fa: 'شخصی‌سازی مو، پوست، چشم، ابرو، بینی، لب، اندام، لباس و اکسسوری برای کاربران.',
    },
    status: 'PLANNED',
    phase: 4,
    relatedEngines: ['user-avatar-customization', 'accessories-styling', 'fashion-virtual-tryon'],
  },
  {
    id: 'avatar-dream-dna',
    category: 'dream-avatar',
    title: { en: 'Persistent Avatar Profile / Avatar DNA', fa: 'پروفایل ماندگار و ساختار Avatar DNA' },
    description: {
      en: 'Versioned identity-preserving profile supporting gaming, fashion, fantasy, everyday, and formal look presets.',
      fa: 'پروفایل نسخه‌دار برای حفظ هویت آواتار و ساخت چندین استایل از یک هویت واحد.',
    },
    status: 'SCAFFOLDED',
    phase: 4,
    relatedEngines: ['user-avatar-customization'],
    evidence: 'Typed via AvatarDNA in src/core/types/avatar.ts.',
  },

  // Continuous Morph & Proportion Engine
  {
    id: 'morph-rules-a-j',
    category: 'continuous-morph',
    title: { en: 'Continuous Morph Rules A–J & Independent Regions', fa: 'قواعد A–J تغییر تناسب پیوسته و نواحی مستقل' },
    description: {
      en: 'Independent enlargement/reduction across buttocks, chest, waist, abdomen, thighs, arms, nose, lips, eyes, and chin/jaw without unrelated drift or zoom.',
      fa: 'بزرگ‌نمایی و کوچک‌نمایی مستقل نواحی بدون تغییر سایر بخش‌ها، بدون زوم ساده و با حفظ قاب تصویر.',
    },
    status: 'TESTED',
    phase: 1,
    relatedEngines: ['continuous-morph'],
    evidence: 'Pure state contract updateMorphRegionIndependently tested in tests/phase1.test.ts; UI sliders & geometric solver scheduled for Phase 3.',
  },
  {
    id: 'morph-geometric-inpainting',
    category: 'continuous-morph',
    title: { en: 'Geometric Reconstruction, Inpainting & Sliders UI', fa: 'بازسازی هندسی، اینپینتینگ و اسلایدرهای پیوسته' },
    description: {
      en: 'Real image deformation engine, natural transition inpainting, numerical sliders, undo/redo stack, and before/after compare.',
      fa: 'موتور واقعی تغییر فرم تصویر، بازسازی طبیعی گذارها، اسلایدر عددی و مقایسه قبل و بعد.',
    },
    status: 'PLANNED',
    phase: 3,
    relatedEngines: ['continuous-morph', 'photo-transformation', 'body-transformation'],
  },

  // Photo & Video Pipeline
  {
    id: 'vid-temporal-consistency',
    category: 'photo-video-pipeline',
    title: { en: 'Motion Tracking & Temporal Video Consistency', fa: 'ردیابی حرکت و ثبات زمانی ویدیو' },
    description: {
      en: 'Frame-by-frame tracking, identity stability, occlusion handling, manual corrections, and failed-frame detection.',
      fa: 'ردیابی فریم‌به‌فریم، ثبات هویت، مدیریت هم‌پوشانی، اصلاح دستی و تشخیص فریم‌های معیوب.',
    },
    status: 'PLANNED',
    phase: 5,
    relatedEngines: ['video-transformation', 'motion-tracking'],
  },
  {
    id: 'photo-version-compare',
    category: 'photo-video-pipeline',
    title: { en: 'Photo Undo/Redo, Reset, Version Saving & Compare', fa: 'بازگشت/تکرار، بازنشانی، نسخه‌بندی و مقایسه عکس' },
    description: {
      en: 'Non-destructive still-image transformation workspace with snapshot history and split comparison.',
      fa: 'فضای ویرایش غیرمخرب عکس با تاریخچه نسخه و مقایسه قبل و بعد.',
    },
    status: 'PLANNED',
    phase: 3,
    relatedEngines: ['photo-transformation', 'media-library'],
  },

  // Fashion & Accessories
  {
    id: 'fashion-clothing-9',
    category: 'fashion-accessories',
    title: { en: 'Clothing Library (9 Extensible Categories)', fa: 'کتابخانه پوشاک (۹ دسته توسعه‌پذیر)' },
    description: {
      en: 'Casual, formal, sportswear, bridal/groom, traditional/cultural, modest/Islamic, swimwear, underwear/fashion styling, boutique/designer.',
      fa: 'روزمره، مجلسی، ورزشی، عروس و داماد، سنتی، پوشیده و اسلامی، شنا، لباس‌زیر و استایل، کلکسیون بوتیک.',
    },
    status: 'SCAFFOLDED',
    phase: 6,
    relatedEngines: ['fashion-virtual-tryon'],
    evidence: 'All 9 categories recorded in src/core/registry/specs.ts and displayed in Product Specs view.',
  },
  {
    id: 'fashion-accessories-9',
    category: 'fashion-accessories',
    title: { en: 'Accessories Library (9 Extensible Categories)', fa: 'کتابخانه اکسسوری (۹ دسته توسعه‌پذیر)' },
    description: {
      en: 'Crowns/tiaras, veils/headbands, jewelry, shoes/heels, bags, piercings, tattoos/body designs, masks/face coverings, and other accessories.',
      fa: 'تاج، تور و هدبند، جواهرات، کفش، کیف، پیرسینگ، تتو و طرح بدن، ماسک و سایر اکسسوری‌ها.',
    },
    status: 'SCAFFOLDED',
    phase: 4,
    relatedEngines: ['accessories-styling'],
    evidence: 'All 9 categories recorded in src/core/registry/specs.ts and displayed in Product Specs view.',
  },

  // Privacy & Identity Protection
  {
    id: 'priv-storage-isolation',
    category: 'privacy-protection',
    title: { en: 'Private Original vs Anonymized Export Isolation', fa: 'ایزوله‌سازی فایل اصلی خصوصی و خروجی ناشناس‌شده' },
    description: {
      en: 'Strict path separation across private-originals, working-projects, and anonymized-exports requiring stripped metadata on export.',
      fa: 'تفکیک سخت‌گیرانه مسیر فایل اصلی از خروجی نهایی و اجبار به حذف متادیتا قبل از ذخیره خروجی.',
    },
    status: 'TESTED',
    phase: 1,
    relatedEngines: ['privacy-protection', 'media-library'],
    evidence: 'Enforced and verified via tests/phase1.test.ts calling assertStorageZoneIsolation().',
  },
  {
    id: 'priv-runtime-blur-video',
    category: 'privacy-protection',
    title: { en: 'Face Blur, Pixelate, Masking, New-Face Video Detection', fa: 'بلور، پیکسلی، ماسک چهره و تشخیص چهره جدید در ویدیو' },
    description: {
      en: 'Runtime concealment tools across all 4 checkpoints (before edit, during edit, preview, export) including background/mark review.',
      fa: 'ابزارهای مخفی‌سازی چهره در ۴ مرحله اجباری به همراه بررسی نشانه‌های هویتی و پس‌زمینه.',
    },
    status: 'PLANNED',
    phase: 2,
    relatedEngines: ['privacy-protection', 'video-transformation'],
    blocker: 'Requires Phase 2 media pipeline and owner choice of backend/storage infrastructure.',
  },

  // Professional Workspaces
  {
    id: 'pro-7-workspaces',
    category: 'professional-workspaces',
    title: { en: '7 Professional Workspaces & Clinic Disclaimer', fa: '۷ فضای کاری حرفه‌ای و هشدار اجباری کلینیک' },
    description: {
      en: 'Beauty salons, hair salons, fashion boutiques, bridal studios, photographers, content creators, and licensed beauty clinics.',
      fa: 'سالن زیبایی، آرایشگاه مو، بوتیک مد، آتلیه عروس، عکاسان، تولیدکنندگان محتوا و کلینیک‌های زیبایی.',
    },
    status: 'SCAFFOLDED',
    phase: 6,
    relatedEngines: ['clinic-simulation', 'fashion-virtual-tryon', 'beauty-makeup', 'hair-hairstyle'],
    evidence: 'All 7 workspace definitions and mandatory non-medical disclaimer encoded in src/core/registry/specs.ts.',
  },

  // Security & Governance
  {
    id: 'sec-rbac-consent-audit',
    category: 'security-governance',
    title: { en: 'Auth, RBAC, Separate Consents, Audit Logs & Quotas', fa: 'احراز هویت، RBAC، رضایت‌نامه جداگانه و لاگ ممیزی' },
    description: {
      en: 'Separate processing/publishing/voice consents, fictional-adult distinction, ownership, deletion controls, and API rate limits.',
      fa: 'تفکیک رضایت پردازش/انتشار/صدا، تفکیک شخصیت خیالی بزرگسال، مالکیت فایل و محدودیت مصرف API.',
    },
    status: 'BLOCKED',
    phase: 2,
    relatedEngines: ['privacy-protection', 'media-library', 'api-sdk'],
    blocker: 'Awaiting owner selection & authorization for backend database/auth provider before Phase 2 starts.',
  },

  // Documentation & Testing
  {
    id: 'doc-14-files',
    category: 'documentation-testing',
    title: { en: '14 Permanent Specification & Architecture Docs', fa: '۱۴ سند دائمی مشخصات و معماری' },
    description: {
      en: 'README, MASTER_SPEC, ARCHITECTURE, ENGINE_REGISTRY, FEATURE_REGISTRY, API, DATABASE, SECURITY, VIDEO, AVATAR, ROADMAP, TESTING, CHANGELOG, CONTRIBUTING.',
      fa: 'مجموعه کامل ۱۴ سند رسمی پروژه جهت تداوم توسعه بدون از دست رفتن تصمیمات معماری.',
    },
    status: 'TESTED',
    phase: 1,
    relatedEngines: [],
    evidence: 'All 14 files verified present and non-empty by tests/phase1.test.ts.',
  },
];
