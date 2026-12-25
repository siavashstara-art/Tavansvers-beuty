import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { TranslationDictionary } from '../core/i18n/index.ts';
import { FEATURE_REGISTRY } from '../core/registry/features.ts';
import { ALLOWED_FEATURE_STATUSES, type FeatureStatus } from '../core/types/status.ts';

interface FeatureRegistryViewProps {
  t: TranslationDictionary;
  localeCode: string;
}

export function FeatureRegistryView({ t, localeCode }: FeatureRegistryViewProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<FeatureStatus | 'all'>('all');
  const [phaseFilter, setPhaseFilter] = useState<string>('all');

  const pick = (text: { en: string; fa: string; [k: string]: string }) =>
    text[localeCode] ?? text.en;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FEATURE_REGISTRY.filter((feature) => {
      if (statusFilter !== 'all' && feature.status !== statusFilter) return false;
      if (phaseFilter !== 'all' && String(feature.phase) !== phaseFilter) return false;
      if (!q) return true;
      return (
        feature.id.toLowerCase().includes(q) ||
        feature.title.en.toLowerCase().includes(q) ||
        feature.title.fa.toLowerCase().includes(q) ||
        feature.description.en.toLowerCase().includes(q) ||
        feature.description.fa.toLowerCase().includes(q)
      );
    });
  }, [phaseFilter, query, statusFilter]);

  return (
    <div className="space-y-8 pb-10">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-luxury-display text-3xl sm:text-4xl lg:text-5xl font-bold luxury-gold-gradient">
            {t.featuresView.title}
          </h1>
          <p className="mt-2 max-w-3xl text-base sm:text-lg text-[#B8A98E]">
            {t.featuresView.subtitle}
          </p>
        </div>
        <div className="font-mono tabular-nums text-base font-medium text-[#F0DEC0] whitespace-nowrap">
          {filtered.length} {t.featuresView.countSuffix}
        </div>
      </header>

      <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#12100E] p-5 space-y-4">
        <div className="flex flex-col md:flex-row gap-4 md:items-center md:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-[#D4AF37]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.actions.searchPlaceholder}
              className="min-h-[44px] w-full rounded-xl border border-[#D4AF37]/25 bg-[#09090B] ps-10 pe-4 text-base text-[#FAF3E3] placeholder:text-[#8E816C] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <select
            value={phaseFilter}
            onChange={(e) => setPhaseFilter(e.target.value)}
            aria-label={t.featuresView.phaseFilter}
            className="min-h-[44px] rounded-xl border border-[#D4AF37]/25 bg-[#09090B] px-4 text-base text-[#FAF3E3] focus:border-[#D4AF37] focus:outline-none"
          >
            <option value="all">{t.featuresView.phaseFilter}: {t.actions.all}</option>
            {[1, 2, 3, 4, 5, 6, 7].map((p) => (
              <option key={p} value={String(p)}>
                {t.featuresView.phaseFilter} {p}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`min-h-[40px] rounded-lg border px-3.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
              statusFilter === 'all'
                ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#FAF3E3]'
                : 'border-[#D4AF37]/15 text-[#B8A98E] hover:border-[#D4AF37]/40 hover:text-[#FAF3E3]'
            }`}
          >
            {t.actions.all}
          </button>
          {ALLOWED_FEATURE_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`min-h-[40px] rounded-lg border px-3.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === st
                  ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#FAF3E3]'
                  : 'border-[#D4AF37]/15 text-[#B8A98E] hover:border-[#D4AF37]/40 hover:text-[#FAF3E3]'
              }`}
            >
              {t.statuses[st]}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#12100E] p-12 text-center">
          <p className="text-lg text-[#B8A98E]">{t.featuresView.empty}</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setStatusFilter('all');
              setPhaseFilter('all');
            }}
            className="luxury-gold-btn mt-5 min-h-[44px] rounded-lg px-5 py-2.5 text-sm font-semibold cursor-pointer"
          >
            {t.actions.clearFilters}
          </button>
        </div>
      ) : (
        <div className="divide-y divide-[#D4AF37]/15 rounded-2xl border border-[#D4AF37]/20 bg-[#12100E] overflow-hidden">
          {filtered.map((feature) => (
            <article key={feature.id} className="p-6 transition-colors hover:bg-[#191612]/70">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5 text-sm text-[#B8A98E]">
                  <span className="font-mono text-[#D4AF37]">{feature.id}</span>
                  <span aria-hidden="true">·</span>
                  <span>{t.featuresView.categories[feature.category]}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {t.featuresView.phaseFilter} {feature.phase}
                  </span>
                </div>
                <span
                  className={`text-sm font-semibold whitespace-nowrap ${
                    feature.status === 'BLOCKED'
                      ? 'text-amber-300'
                      : feature.status === 'TESTED' || feature.status === 'IMPLEMENTED'
                        ? 'text-[#E6C65B]'
                        : 'text-[#B8A98E]'
                  }`}
                >
                  {t.statuses[feature.status]}
                </span>
              </div>

              <h2 className="font-luxury-display mt-2.5 text-2xl font-bold text-[#FAF3E3]">
                {pick(feature.title)}
              </h2>
              <p className="mt-2 text-base leading-relaxed text-[#C7BA9F]">
                {pick(feature.description)}
              </p>

              {feature.evidence && (
                <p className="mt-3 text-sm text-[#F0DEC0]/85">
                  <span className="font-semibold text-[#D4AF37]">{t.featuresView.evidenceLabel}:</span>{' '}
                  {feature.evidence}
                </p>
              )}
              {feature.blocker && (
                <p className="mt-2 text-sm text-amber-200/90">
                  <span className="font-semibold">{t.featuresView.blockerLabel}:</span>{' '}
                  {feature.blocker}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
