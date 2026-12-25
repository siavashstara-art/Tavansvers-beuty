import { useState } from 'react';
import type { TranslationDictionary } from '../core/i18n/index.ts';
import {
  ACCESSORY_CATEGORIES,
  CLOTHING_CATEGORIES,
  MORPH_EXAMPLE_REGIONS,
  MORPH_RULES,
  PRIVACY_CHECKPOINTS,
  PROFESSIONAL_WORKSPACES,
} from '../core/registry/specs.ts';

type DomainTab = 'avatars' | 'morph' | 'fashion' | 'privacy' | 'workspaces';

interface DomainsViewProps {
  t: TranslationDictionary;
  localeCode: string;
}

export function DomainsView({ t, localeCode }: DomainsViewProps) {
  const [activeTab, setActiveTab] = useState<DomainTab>('avatars');
  const pick = (text: { en: string; fa: string; [k: string]: string }) =>
    text[localeCode] ?? text.en;

  return (
    <div className="space-y-8 pb-10">
      <header className="space-y-2">
        <h1 className="font-luxury-display text-3xl sm:text-4xl lg:text-5xl font-bold luxury-gold-gradient">
          {t.domainsView.title}
        </h1>
        <p className="max-w-3xl text-base sm:text-lg text-[#B8A98E]">
          {t.domainsView.subtitle}
        </p>
      </header>

      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-[#D4AF37]/20 bg-[#12100E] p-1.5">
        {(
          [
            ['avatars', t.domainsView.tabs.avatars],
            ['morph', t.domainsView.tabs.morph],
            ['fashion', t.domainsView.tabs.fashion],
            ['privacy', t.domainsView.tabs.privacy],
            ['workspaces', t.domainsView.tabs.workspaces],
          ] as const
        ).map(([tabId, label]) => (
          <button
            key={tabId}
            type="button"
            onClick={() => setActiveTab(tabId)}
            className={`min-h-[44px] rounded-xl px-4 py-2 text-sm sm:text-base font-medium transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === tabId
                ? 'luxury-gold-btn font-bold'
                : 'text-[#B8A98E] hover:text-[#FAF3E3] hover:bg-[#191612]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'avatars' && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#12100E] p-7">
            <h2 className="font-luxury-display text-3xl font-bold text-[#F0DEC0]">
              {t.domainsView.internalAvatarTitle}
            </h2>
            <p className="mt-2 text-base text-[#D4AF37]">{t.domainsView.internalAvatarRole}</p>
            <ul className="mt-6 space-y-3 text-base text-[#E7DFD3] list-disc list-inside">
              <li>{localeCode === 'fa' ? 'مدل‌های پایه زن و مرد (شروع با ۵ تا ۶ مدل در هر دسته)' : 'Female & male base models (5–6 starter models each)'}</li>
              <li>{localeCode === 'fa' ? 'مدیریت چهره، اندام، پوست، مو و استایلینگ' : 'Face, body, skin, hair, and styling variants'}</li>
              <li>{localeCode === 'fa' ? 'ترکیب اجزای سازگار و تولید پروفایل‌های قابل استفاده مجدد' : 'Compatibility matrix & reusable profile generation'}</li>
              <li>{localeCode === 'fa' ? 'کتابخانه خصوصی داخلی و کنترل انتشار به کاربران' : 'Private internal libraries & user release gating'}</li>
            </ul>
          </div>

          <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#12100E] p-7">
            <h2 className="font-luxury-display text-3xl font-bold text-[#F0DEC0]">
              {t.domainsView.dreamAvatarTitle}
            </h2>
            <p className="mt-2 text-base text-[#D4AF37]">{t.domainsView.dreamAvatarRole}</p>
            <ul className="mt-6 space-y-3 text-base text-[#E7DFD3] list-disc list-inside">
              <li>{localeCode === 'fa' ? 'انتخاب از بین آواتارهای پایه منتشرشده' : 'Choose from published fictional adult base avatars'}</li>
              <li>{localeCode === 'fa' ? 'شخصی‌سازی مو، رنگ پوست، چشم، ابرو، بینی، لب و اندام' : 'Customize hair, skin tone, eyes, brows, nose, lips & body'}</li>
              <li>{localeCode === 'fa' ? 'استایل‌های گیمینگ، فشن، فانتزی، روزمره و مجلسی' : 'Presets: gaming, fashion, fantasy, everyday & formal'}</li>
              <li>{localeCode === 'fa' ? 'ساخت چندین استایل از یک هویت واحد Avatar DNA' : 'Generate multiple looks from the same Avatar DNA'}</li>
            </ul>
            <p className="mt-6 pt-4 border-t border-[#D4AF37]/15 text-sm text-[#B8A98E]">
              {t.domainsView.publishedOnlyNote}
            </p>
          </div>
        </section>
      )}

      {activeTab === 'morph' && (
        <section className="space-y-6">
          <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#12100E] p-7">
            <h2 className="font-luxury-display text-2xl sm:text-3xl font-bold text-[#F0DEC0]">
              {t.domainsView.morphTitle}
            </h2>
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              {MORPH_RULES.map((rule) => (
                <div
                  key={rule.code}
                  className="flex items-start gap-4 border-t border-[#D4AF37]/15 pt-4"
                >
                  <span className="font-mono text-lg font-semibold text-[#D4AF37] shrink-0">
                    {rule.code}.
                  </span>
                  <p className="text-base leading-relaxed text-[#E7DFD3]">{pick(rule.text)}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#12100E] p-7">
            <h3 className="font-luxury-display text-2xl font-bold text-[#F0DEC0]">
              {t.domainsView.morphRegionsLabel}
            </h3>
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {MORPH_EXAMPLE_REGIONS.map((region) => (
                <div key={region.id} className="border-t border-[#D4AF37]/20 pt-3">
                  <div className="text-base font-medium text-[#FAF3E3]">{pick(region.label)}</div>
                  <div className="font-mono text-xs text-[#B8A98E] mt-1">{region.id}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {activeTab === 'fashion' && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#12100E] p-7">
            <h2 className="font-luxury-display text-2xl sm:text-3xl font-bold text-[#F0DEC0]">
              {t.domainsView.clothingTitle}
            </h2>
            <ol className="mt-5 divide-y divide-[#D4AF37]/15">
              {CLOTHING_CATEGORIES.map((item, idx) => (
                <li key={item.id} className="py-3.5 flex items-center justify-between gap-4">
                  <span className="text-base font-medium text-[#FAF3E3]">
                    <span className="font-mono text-sm text-[#D4AF37] me-3">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    {pick(item.label)}
                  </span>
                  <span className="font-mono text-xs text-[#B8A98E]">{item.id}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#12100E] p-7">
            <h2 className="font-luxury-display text-2xl sm:text-3xl font-bold text-[#F0DEC0]">
              {t.domainsView.accessoriesTitle}
            </h2>
            <ol className="mt-5 divide-y divide-[#D4AF37]/15">
              {ACCESSORY_CATEGORIES.map((item, idx) => (
                <li key={item.id} className="py-3.5 flex items-center justify-between gap-4">
                  <span className="text-base font-medium text-[#FAF3E3]">
                    <span className="font-mono text-sm text-[#D4AF37] me-3">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    {pick(item.label)}
                  </span>
                  <span className="font-mono text-xs text-[#B8A98E]">{item.id}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {activeTab === 'privacy' && (
        <section className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {PRIVACY_CHECKPOINTS.map((cp) => (
              <div key={cp.id} className="rounded-2xl border border-[#D4AF37]/20 bg-[#12100E] p-6">
                <h2 className="font-luxury-display text-2xl font-bold text-[#F0DEC0]">
                  {pick(cp.title)}
                </h2>
                <p className="mt-3 text-base leading-relaxed text-[#E7DFD3]">
                  {pick(cp.description)}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#12100E] p-6 space-y-2">
            <p className="text-base font-medium text-[#FAF3E3]">{t.domainsView.consentNote}</p>
            <p className="text-base text-[#B8A98E]">{t.domainsView.storageNote}</p>
          </div>
        </section>
      )}

      {activeTab === 'workspaces' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {PROFESSIONAL_WORKSPACES.map((ws) => (
            <article key={ws.id} className="rounded-2xl border border-[#D4AF37]/20 bg-[#12100E] p-6">
              <h2 className="font-luxury-display text-2xl font-bold text-[#F0DEC0]">
                {pick(ws.title)}
              </h2>
              <p className="mt-2.5 text-base leading-relaxed text-[#C7BA9F]">
                {pick(ws.summary)}
              </p>
              <ul className="mt-4 space-y-1.5 text-sm text-[#E7DFD3] list-disc list-inside">
                {ws.capabilities.map((cap) => (
                  <li key={cap.en}>{pick(cap)}</li>
                ))}
              </ul>
              {ws.requiresVisualSimulationDisclaimer && ws.disclaimerText && (
                <p className="mt-5 rounded-xl border border-amber-500/35 bg-amber-950/25 p-4 text-sm text-amber-200">
                  <strong className="block mb-1">{t.domainsView.clinicDisclaimerTitle}</strong>
                  {pick(ws.disclaimerText)}
                </p>
              )}
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
