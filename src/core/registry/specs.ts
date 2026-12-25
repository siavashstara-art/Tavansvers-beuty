import type { LocalizedText } from '../types/status.ts';
import type { MorphRegionId } from '../types/morph.ts';
import type { PrivacyCheckpoint } from '../types/privacy.ts';
import type { WorkspaceDefinition } from '../types/workspace.ts';

export interface MorphRuleSpec {
  code: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I' | 'J';
  text: LocalizedText;
}

export const MORPH_RULES: readonly MorphRuleSpec[] = [
  {
    code: 'A',
    text: {
      en: 'Preserve the selected region’s original shape when proportional scaling is requested.',
      fa: 'حفظ فرم اصلی ناحیه انتخاب‌شده هنگام درخواست تغییر مقیاس نسبی.',
    },
  },
  {
    code: 'B',
    text: {
      en: 'Allow enlargement and reduction without automatically changing unrelated body regions.',
      fa: 'امکان بزرگ‌نمایی و کوچک‌نمایی بدون تغییر خودکار سایر نواحی بدن.',
    },
  },
  {
    code: 'C',
    text: {
      en: 'Keep the overall image framing and global scale completely stable.',
      fa: 'ثابت نگه داشتن کادر و مقیاس کلی تصویر در تمام تغییرات.',
    },
  },
  {
    code: 'D',
    text: {
      en: 'Provide independent controls for multiple selected regions.',
      fa: 'ارائه کنترل‌های مستقل برای چند ناحیه انتخاب‌شده به صورت همزمان.',
    },
  },
  {
    code: 'E',
    text: {
      en: 'Allow simultaneous region modifications with separate numerical values.',
      fa: 'امکان اعمال همزمان تغییرات با مقادیر عددی مجزا برای هر ناحیه.',
    },
  },
  {
    code: 'F',
    text: {
      en: 'Provide undo, redo, reset, before/after comparison, and version saving.',
      fa: 'پشتیبانی از بازگشت، تکرار، بازنشانی، مقایسه قبل/بعد و ذخیره نسخه.',
    },
  },
  {
    code: 'G',
    text: {
      en: 'Separate proportional scaling strictly from shape modification.',
      fa: 'تفکیک کامل مقیاس‌دهی نسبی از تغییر شکل و فرم ناحیه.',
    },
  },
  {
    code: 'H',
    text: {
      en: 'Never treat a simple image zoom or crop as a body transformation.',
      fa: 'هرگز زوم یا برش ساده تصویر به‌عنوان تحول اندام محسوب نمی‌شود.',
    },
  },
  {
    code: 'I',
    text: {
      en: 'Use geometric reconstruction and image inpainting for natural transitions.',
      fa: 'استفاده از بازسازی هندسی و اینپینتینگ برای گذارهای کاملاً طبیعی.',
    },
  },
  {
    code: 'J',
    text: {
      en: 'Do not claim accurate physical measurements from ordinary uncalibrated photographs.',
      fa: 'عدم ادعای اندازه‌گیری دقیق فیزیکی از روی عکس‌های عادی کالیبره‌نشده.',
    },
  },
];

export const MORPH_EXAMPLE_REGIONS: readonly { id: MorphRegionId; label: LocalizedText }[] = [
  { id: 'buttocks', label: { en: 'Buttock region', fa: 'ناحیه باسن' } },
  { id: 'chest', label: { en: 'Chest region', fa: 'ناحیه سینه' } },
  { id: 'waist', label: { en: 'Waist', fa: 'کمر' } },
  { id: 'abdomen', label: { en: 'Abdomen', fa: 'شکم' } },
  { id: 'thighs', label: { en: 'Thighs', fa: 'ران‌ها' } },
  { id: 'arms', label: { en: 'Arms', fa: 'بازوها' } },
  { id: 'nose', label: { en: 'Nose', fa: 'بینی' } },
  { id: 'lips', label: { en: 'Lips', fa: 'لب‌ها' } },
  { id: 'eyes', label: { en: 'Eyes', fa: 'چشم‌ها' } },
  { id: 'chin-jaw', label: { en: 'Chin & jaw', fa: 'چانه و فک' } },
];

export const CLOTHING_CATEGORIES: readonly { id: string; label: LocalizedText }[] = [
  { id: 'casual', label: { en: 'Casual', fa: 'روزمره و کژوال' } },
  { id: 'formal', label: { en: 'Formal', fa: 'مجلسی و رسمی' } },
  { id: 'sportswear', label: { en: 'Sportswear', fa: 'ورزشی' } },
  { id: 'bridal-groom', label: { en: 'Bridal & groom clothing', fa: 'لباس عروس و داماد' } },
  { id: 'traditional-cultural', label: { en: 'Traditional & cultural clothing', fa: 'سنتی و فرهنگی' } },
  { id: 'modest-islamic', label: { en: 'Modest & Islamic clothing', fa: 'پوشیده و اسلامی' } },
  { id: 'swimwear', label: { en: 'Swimwear', fa: 'لباس شنا' } },
  { id: 'underwear-styling', label: { en: 'Underwear & fashion styling', fa: 'لباس زیر و استایل مد' } },
  { id: 'boutique-designer', label: { en: 'Boutique & designer collections', fa: 'کلکسیون بوتیک و طراحان' } },
];

export const ACCESSORY_CATEGORIES: readonly { id: string; label: LocalizedText }[] = [
  { id: 'crowns-tiaras', label: { en: 'Crowns & tiaras', fa: 'تاج و دیهیم' } },
  { id: 'veils-headbands', label: { en: 'Veils & headbands', fa: 'تور عروس و هدبند' } },
  { id: 'jewelry', label: { en: 'Jewelry', fa: 'جواهرات و زیورآلات' } },
  { id: 'shoes-heels', label: { en: 'Shoes & heels', fa: 'کفش و پاشنه‌بلند' } },
  { id: 'bags', label: { en: 'Bags', fa: 'کیف' } },
  { id: 'piercings', label: { en: 'Piercings', fa: 'پیرسینگ' } },
  { id: 'tattoos-body-art', label: { en: 'Tattoos & temporary body designs', fa: 'تتو و طراحی موقت بدن' } },
  { id: 'masks-coverings', label: { en: 'Masks & face coverings', fa: 'ماسک و پوشش چهره' } },
  { id: 'other-accessories', label: { en: 'Other fashion accessories', fa: 'سایر اکسسوری‌های مد' } },
];

export const PRIVACY_CHECKPOINTS: readonly {
  id: PrivacyCheckpoint;
  title: LocalizedText;
  description: LocalizedText;
}[] = [
  {
    id: 'before-editing',
    title: { en: '1. Before Editing', fa: '۱. قبل از ویرایش' },
    description: {
      en: 'Confirm processing consent and scan for faces, identifying marks, and sensitive background details.',
      fa: 'تایید رضایت‌نامه پردازش و اسکن چهره‌ها، نشانه‌های هویتی و جزئیات حساس پس‌زمینه.',
    },
  },
  {
    id: 'during-editing',
    title: { en: '2. During Editing', fa: '۲. حین ویرایش' },
    description: {
      en: 'Maintain active blur, pixelation, masking, selective concealment, and newly appearing face tracking.',
      fa: 'حفظ بلور، پیکسلی‌سازی، ماسک، مخفی‌سازی انتخابی و ردیابی چهره‌های جدید در ویدیو.',
    },
  },
  {
    id: 'in-preview',
    title: { en: '3. In Preview', fa: '۳. در پیش‌نمایش' },
    description: {
      en: 'Review anonymized preview side-by-side and apply manual frame corrections before finalizing.',
      fa: 'بررسی پیش‌نمایش ناشناس‌شده و اعمال اصلاحات دستی فریم‌ها قبل از نهایی‌سازی.',
    },
  },
  {
    id: 'before-export',
    title: { en: '4. Before Export', fa: '۴. قبل از خروجی نهایی' },
    description: {
      en: 'Strip metadata, isolate anonymized export from originals, and verify separate publishing consent.',
      fa: 'حذف کامل متادیتا، تفکیک فایل خروجی از فایل اصلی و بررسی رضایت‌نامه جداگانه انتشار.',
    },
  },
];

export const PROFESSIONAL_WORKSPACES: readonly WorkspaceDefinition[] = [
  {
    id: 'beauty-salon',
    title: { en: 'Beauty Salons', fa: 'سالن‌های زیبایی' },
    summary: {
      en: 'Client makeup previews, before/after comparison, reusable looks, and consent-backed portfolios.',
      fa: 'پیش‌نمایش میکاپ مشتری، مقایسه قبل/بعد، استایل‌های قابل استفاده مجدد و پورتفولیو با رضایت مشتری.',
    },
    capabilities: [
      { en: 'Projects & client permissions', fa: 'پروژه‌ها و مجوزهای مشتری' },
      { en: 'Reusable makeup presets', fa: 'پریست‌های قابل تکرار میکاپ' },
    ],
    requiresVisualSimulationDisclaimer: false,
  },
  {
    id: 'hair-salon',
    title: { en: 'Hair Salons', fa: 'آرایشگاه‌های مو' },
    summary: {
      en: 'Cut, color, highlight, and volume preview consultations organized per client visit.',
      fa: 'مشاوره پیش‌نمایش کوتاهی، رنگ، هایلایت و حجم مو برای هر مراجعه مشتری.',
    },
    capabilities: [
      { en: 'Color & style comparison', fa: 'مقایسه رنگ و مدل مو' },
      { en: 'Private client galleries', fa: 'گالری‌های خصوصی مشتری' },
    ],
    requiresVisualSimulationDisclaimer: false,
  },
  {
    id: 'fashion-boutique',
    title: { en: 'Fashion Boutiques', fa: 'بوتیک‌های مد' },
    summary: {
      en: 'Virtual try-on catalogs, outfit swaps, and advertising content production.',
      fa: 'کاتالوگ پرو مجازی، تعویض لباس و تولید محتوای تبلیغاتی.',
    },
    capabilities: [
      { en: '9 clothing & 9 accessory libraries', fa: 'کتابخانه ۹ پوشاک و ۹ اکسسوری' },
      { en: 'Campaign export controls', fa: 'کنترل خروجی کمپین‌های تبلیغاتی' },
    ],
    requiresVisualSimulationDisclaimer: false,
  },
  {
    id: 'bridal-studio',
    title: { en: 'Bridal Studios', fa: 'آتلیه‌ها و مزون‌های عروس' },
    summary: {
      en: 'Bridal/groom dress try-on paired with crowns, veils, jewelry, and cohesive bridal makeup.',
      fa: 'پرو لباس عروس و داماد همراه با تاج، تور، جواهرات و هماهنگی میکاپ عروس.',
    },
    capabilities: [
      { en: 'Full bridal lookboards', fa: 'لوک‌برد کامل عروس و داماد' },
      { en: 'Strict privacy export', fa: 'خروجی با حفاظت سخت‌گیرانه حریم خصوصی' },
    ],
    requiresVisualSimulationDisclaimer: false,
  },
  {
    id: 'photographer',
    title: { en: 'Photographers', fa: 'عکاسان' },
    summary: {
      en: 'High-precision non-destructive retouching, skin texture integrity, version stacks, and client review.',
      fa: 'روتوش غیرمخرب دقیق، حفظ بافت طبیعی پوست، تاریخچه نسخه‌ها و تایید مشتری.',
    },
    capabilities: [
      { en: 'Metadata stripping option', fa: 'حذف اختیاری و امن متادیتا' },
      { en: 'Before/after delivery', fa: 'تحویل مقایسه‌ای قبل و بعد' },
    ],
    requiresVisualSimulationDisclaimer: false,
  },
  {
    id: 'content-creator',
    title: { en: 'Content Creators', fa: 'تولیدکنندگان محتوا' },
    summary: {
      en: 'Avatar identities, stylized looks, temporal video transformations, and anonymized social exports.',
      fa: 'هویت آواتاری، استایل‌های متنوع، تحول ویدیو با ثبات زمانی و خروجی ایمن شبکه‌های اجتماعی.',
    },
    capabilities: [
      { en: 'Multi-look Avatar DNA', fa: 'ساخت چندین استایل با Avatar DNA' },
      { en: 'Video privacy masking', fa: 'ماسک حریم خصوصی ویدیویی' },
    ],
    requiresVisualSimulationDisclaimer: false,
  },
  {
    id: 'beauty-clinic',
    title: { en: 'Beauty Clinics', fa: 'کلینیک‌های زیبایی' },
    summary: {
      en: 'Licensed professional consultation workflow with strict patient privacy and consent separation.',
      fa: 'گردش کار مشاوره متخصصان مجاز با حفظ کامل حریم خصوصی و تفکیک رضایت‌نامه‌ها.',
    },
    capabilities: [
      { en: 'Mandatory simulation watermark', fa: 'برچسب اجباری شبیه‌سازی بصری' },
      { en: 'Separate processing & publishing rights', fa: 'تفکیک مجوز پردازش از انتشار' },
    ],
    requiresVisualSimulationDisclaimer: true,
    disclaimerText: {
      en: 'Visual simulation only — not a guaranteed medical or surgical outcome.',
      fa: 'فقط شبیه‌سازی بصری است — به هیچ عنوان نتیجه تضمینی پزشکی یا جراحی محسوب نمی‌شود.',
    },
  },
];

export const PERMANENT_DOC_FILES: readonly string[] = [
  'README.md',
  'PROJECT_MASTER_SPEC.md',
  'ARCHITECTURE.md',
  'ENGINE_REGISTRY.md',
  'FEATURE_REGISTRY.md',
  'API_DESIGN.md',
  'DATABASE_DESIGN.md',
  'SECURITY_AND_PRIVACY.md',
  'VIDEO_PROCESSING_DESIGN.md',
  'AVATAR_SYSTEM_DESIGN.md',
  'IMPLEMENTATION_ROADMAP.md',
  'TESTING_STRATEGY.md',
  'CHANGELOG.md',
  'CONTRIBUTING.md',
];
