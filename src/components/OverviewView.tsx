import { useMemo, useState } from 'react';
import { ArrowRight, ArrowLeft } from 'lucide-react';
import type { TranslationDictionary } from '../core/i18n/index.ts';
import type { TextDirection } from '../core/i18n/index.ts';
import {
  ENGINE_REGISTRY,
  FEATURE_REGISTRY,
  IMPLEMENTATION_ROADMAP,
  PERMANENT_DOC_FILES,
} from '../core/registry/index.ts';
import { ALLOWED_FEATURE_STATUSES } from '../core/types/status.ts';
import { detectRuntimePlatform } from '../core/adapters/platform-adapter.ts';

export type AppSectionId =
  | 'overview'
  | 'engines'
  | 'features'
  | 'domains'
  | 'roadmap'
  | 'architecture'
  | 'profiles'
  | 'vault'
  | 'studio';

interface OverviewViewProps {
  t: TranslationDictionary;
  direction: TextDirection;
  onNavigate: (section: AppSectionId) => void;
}

const HERO_IMAGE_SRC = '/src/assets/images/hero_obsidian_gold_1798197278783.jpg';

export function OverviewView({ t, direction, onNavigate }: OverviewViewProps) {
  const [heroError, setHeroError] = useState(false);
  const platformInfo = useMemo(() => detectRuntimePlatform(), []);
  const ForwardArrow = direction === 'rtl' ? ArrowLeft : ArrowRight;

  const statusCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const status of ALLOWED_FEATURE_STATUSES) {
      counts.set(status, 0);
    }
    for (const f of FEATURE_REGISTRY) {
      counts.set(f.status, (counts.get(f.status) ?? 0) + 1);
    }
    return ALLOWED_FEATURE_STATUSES.map((status) => ({
      status,
      label: t.statuses[status],
      count: counts.get(status) ?? 0,
    })).filter((entry) => entry.count > 0);
  }, [t]);

  const platformLabel =
    platformInfo.platform === 'pwa-standalone'
      ? t.overview.platformPwa
      : platformInfo.platform === 'capacitor-android'
        ? t.overview.platformAndroid
        : platformInfo.platform === 'capacitor-ios'
          ? t.overview.platformIos
          : t.overview.platformWeb;

  return (
    <div className="space-y-12 pb-10">
      {/* Ultra-Luxury Editorial Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-[#D4AF37]/25 bg-[#12100E]">
        {!heroError ? (
          <img
            src={HERO_IMAGE_SRC}
            alt={t.brandName}
            referrerPolicy="no-referrer"
            onError={() => setHeroError(true)}
            className="absolute inset-0 h-full w-full object-cover object-center opacity-55"
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(212,175,55,0.22),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(240,222,192,0.12),transparent_60%)]"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/75 to-[#09090B]/35"
        />

        <div className="relative z-10 px-6 py-12 sm:px-10 sm:py-16 lg:px-14 lg:py-20 max-w-4xl">
          <p className="text-sm font-medium tracking-wide text-[#F0DEC0]/90">
            {t.overview.kicker}
          </p>
          <h1 className="font-luxury-display mt-4 text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.15] luxury-gold-gradient">
            {t.overview.heroTitle}
          </h1>
          <p className="mt-6 max-w-2xl text-base sm:text-lg leading-relaxed text-[#F5EFE6]/90">
            {t.overview.heroLead}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('engines')}
              className="luxury-gold-btn min-h-[48px] inline-flex items-center gap-2.5 rounded-xl px-6 py-3 text-base font-bold transition-transform active:scale-[0.98] whitespace-nowrap cursor-pointer"
            >
              <span>{t.actions.exploreEngines}</span>
              <ForwardArrow className="h-5 w-5 shrink-0" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('roadmap')}
              className="min-h-[48px] inline-flex items-center gap-2 rounded-xl border border-[#D4AF37]/45 bg-[#09090B]/65 px-6 py-3 text-base font-semibold text-[#F0DEC0] backdrop-blur-sm hover:border-[#D4AF37] hover:bg-[#191612] transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>{t.actions.viewRoadmap}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Large Key Architectural Counters (Full-width single row) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {[
          { value: ENGINE_REGISTRY.length, label: t.overview.stats.engines, target: 'engines' as const },
          { value: FEATURE_REGISTRY.length, label: t.overview.stats.features, target: 'features' as const },
          { value: PERMANENT_DOC_FILES.length, label: t.overview.stats.docs, target: 'architecture' as const },
          { value: IMPLEMENTATION_ROADMAP.length, label: t.overview.stats.phases, target: 'roadmap' as const },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => onNavigate(item.target)}
            className="group flex flex-col items-start justify-between rounded-2xl border border-[#D4AF37]/20 bg-[#12100E] p-6 text-start transition-colors hover:border-[#D4AF37]/55 hover:bg-[#191612] cursor-pointer"
          >
            <span className="font-mono tabular-nums text-4xl sm:text-5xl font-semibold text-[#F0DEC0] group-hover:text-[#E6C65B] transition-colors">
              {item.value}
            </span>
            <span className="mt-3 text-base font-medium text-[#B8A98E]">
              {item.label}
            </span>
          </button>
        ))}
      </section>

      {/* Honesty Boundary & Multi-Platform Readiness */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#12100E] p-7 sm:p-8 flex flex-col justify-between">
          <div>
            <h2 className="font-luxury-display text-2xl sm:text-3xl font-bold text-[#F0DEC0]">
              {t.overview.honestyTitle}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#E7DFD3]">
              {t.overview.honestyBody}
            </p>
          </div>
          <div className="mt-6 pt-5 border-t border-[#D4AF37]/15">
            <p className="text-sm font-semibold text-[#D4AF37]">
              {t.overview.nextStepTitle}
            </p>
            <p className="mt-2 text-base text-[#B8A98E] leading-relaxed">
              {t.overview.nextStepBody}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#12100E] p-7 sm:p-8 flex flex-col justify-between">
          <div>
            <h2 className="font-luxury-display text-2xl sm:text-3xl font-bold text-[#F0DEC0]">
              {t.overview.platformTitle}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#E7DFD3]">
              {t.overview.capacitorNote}
            </p>
          </div>
          <div className="mt-6 pt-5 border-t border-[#D4AF37]/15 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-base">
              <span className="text-[#B8A98E]">Runtime</span>
              <span className="font-medium text-[#FAF3E3]">{platformLabel}</span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-base">
              <span className="text-[#B8A98E]">Android ID</span>
              <span className="font-mono text-sm text-[#F0DEC0]">com.tavanaverse.beauty</span>
            </div>
          </div>
        </div>
      </section>

      {/* Live Feature Registry Status Breakdown */}
      <section className="rounded-2xl border border-[#D4AF37]/20 bg-[#12100E] p-7 sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2 className="font-luxury-display text-2xl sm:text-3xl font-bold text-[#F0DEC0]">
            {t.overview.statusSummaryTitle}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('features')}
            className="text-sm font-semibold text-[#D4AF37] hover:text-[#FAF3E3] transition-colors cursor-pointer"
          >
            {t.nav.features}
          </button>
        </div>

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6">
          {statusCounts.map((entry) => (
            <div key={entry.status} className="border-t border-[#D4AF37]/25 pt-4">
              <div className="font-mono tabular-nums text-3xl font-semibold text-[#FAF3E3]">
                {entry.count}
              </div>
              <div className="mt-1.5 text-sm font-medium text-[#B8A98E]">
                {entry.label}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
