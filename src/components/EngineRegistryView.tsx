import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { TranslationDictionary } from '../core/i18n/index.ts';
import { ENGINE_REGISTRY } from '../core/registry/engines.ts';
import type { EngineDescriptor, EngineDomain } from '../core/types/engine.ts';

interface EngineRegistryViewProps {
  t: TranslationDictionary;
  localeCode: string;
}

const DOMAIN_OPTIONS: readonly EngineDomain[] = [
  'visual-transform',
  'fashion-styling',
  'avatar',
  'media-pipeline',
  'privacy-security',
  'professional',
  'ai-platform',
];

export function EngineRegistryView({ t, localeCode }: EngineRegistryViewProps) {
  const [query, setQuery] = useState('');
  const [domainFilter, setDomainFilter] = useState<string>('all');
  const [mediaFilter, setMediaFilter] = useState<'all' | 'photo' | 'video' | 'both'>('all');
  const [selectedEngine, setSelectedEngine] = useState<EngineDescriptor | null>(null);

  const pick = (text: { en: string; fa: string; [k: string]: string }) =>
    text[localeCode] ?? text.en;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ENGINE_REGISTRY.filter((engine) => {
      if (domainFilter !== 'all' && engine.domain !== domainFilter) return false;
      if (mediaFilter === 'photo' && !engine.supportsPhoto) return false;
      if (mediaFilter === 'video' && !engine.supportsVideo) return false;
      if (mediaFilter === 'both' && (!engine.supportsPhoto || !engine.supportsVideo)) return false;
      if (!q) return true;
      return (
        engine.id.toLowerCase().includes(q) ||
        engine.name.en.toLowerCase().includes(q) ||
        engine.name.fa.toLowerCase().includes(q) ||
        engine.summary.en.toLowerCase().includes(q) ||
        engine.summary.fa.toLowerCase().includes(q)
      );
    });
  }, [domainFilter, mediaFilter, query]);

  return (
    <div className="space-y-8 pb-10">
      <header className="space-y-2">
        <h1 className="font-luxury-display text-3xl sm:text-4xl lg:text-5xl font-bold luxury-gold-gradient">
          {t.enginesView.title}
        </h1>
        <p className="max-w-3xl text-base sm:text-lg text-[#B8A98E]">
          {t.enginesView.subtitle}
        </p>
      </header>

      {/* Search & Segmented Filters */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#D4AF37]/20 bg-[#12100E] p-5">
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

          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#09090B] p-1 border border-[#D4AF37]/15">
            {(
              [
                ['all', t.actions.all],
                ['photo', t.enginesView.photoOnly],
                ['video', t.enginesView.videoOnly],
                ['both', t.enginesView.bothMedia],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setMediaFilter(key)}
                className={`min-h-[40px] rounded-lg px-3.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  mediaFilter === key
                    ? 'luxury-gold-btn font-semibold'
                    : 'text-[#B8A98E] hover:text-[#FAF3E3]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setDomainFilter('all')}
            className={`min-h-[40px] rounded-lg border px-3.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
              domainFilter === 'all'
                ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#FAF3E3]'
                : 'border-[#D4AF37]/15 text-[#B8A98E] hover:border-[#D4AF37]/40 hover:text-[#FAF3E3]'
            }`}
          >
            {t.actions.all}
          </button>
          {DOMAIN_OPTIONS.map((domain) => (
            <button
              key={domain}
              type="button"
              onClick={() => setDomainFilter(domain)}
              className={`min-h-[40px] rounded-lg border px-3.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                domainFilter === domain
                  ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#FAF3E3]'
                  : 'border-[#D4AF37]/15 text-[#B8A98E] hover:border-[#D4AF37]/40 hover:text-[#FAF3E3]'
              }`}
            >
              {t.enginesView.domains[domain]}
            </button>
          ))}
        </div>
      </div>

      {/* Engine Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#12100E] p-12 text-center">
          <p className="text-lg text-[#B8A98E]">{t.enginesView.empty}</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setDomainFilter('all');
              setMediaFilter('all');
            }}
            className="luxury-gold-btn mt-5 min-h-[44px] rounded-lg px-5 py-2.5 text-sm font-semibold cursor-pointer"
          >
            {t.actions.clearFilters}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((engine) => (
            <button
              key={engine.id}
              type="button"
              onClick={() => setSelectedEngine(engine)}
              className="group flex flex-col justify-between rounded-2xl border border-[#D4AF37]/20 bg-[#12100E] p-6 text-start transition-colors hover:border-[#D4AF37]/55 hover:bg-[#191612] cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between gap-3 text-sm text-[#B8A98E]">
                  <span className="font-mono tabular-nums text-[#D4AF37]">
                    {String(engine.order).padStart(2, '0')}
                  </span>
                  <span>
                    {t.enginesView.phasePrefix} {engine.targetPhase} · {t.statuses[engine.status]}
                  </span>
                </div>
                <h2 className="font-luxury-display mt-3 text-2xl font-bold text-[#FAF3E3] group-hover:text-[#F0DEC0] transition-colors">
                  {pick(engine.name)}
                </h2>
                <p className="mt-2.5 text-base leading-relaxed text-[#C7BA9F]">
                  {pick(engine.summary)}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-[#D4AF37]/15 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[#B8A98E]">
                <span>{t.enginesView.domains[engine.domain]}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {engine.supportsPhoto && engine.supportsVideo
                    ? t.enginesView.bothMedia
                    : engine.supportsPhoto
                      ? t.enginesView.photoOnly
                      : t.enginesView.videoOnly}
                </span>
                {engine.internalAdminOnly && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#D4AF37]">{t.enginesView.adminOnly}</span>
                  </>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Detail Inspector Modal */}
      {selectedEngine && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setSelectedEngine(null)}
        >
          <div
            className="w-full max-w-xl rounded-2xl border border-[#D4AF37]/35 bg-[#12100E] p-6 sm:p-8 text-[#FAF3E3] max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-sm text-[#D4AF37]">
                  {String(selectedEngine.order).padStart(2, '0')} · {selectedEngine.id}
                </p>
                <h2 className="font-luxury-display mt-2 text-3xl font-bold text-[#F0DEC0]">
                  {pick(selectedEngine.name)}
                </h2>
              </div>
              <button
                type="button"
                aria-label={t.actions.close}
                onClick={() => setSelectedEngine(null)}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-[#D4AF37]/25 text-[#F0DEC0] hover:border-[#D4AF37] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-4 text-base leading-relaxed text-[#E7DFD3]">
              {pick(selectedEngine.summary)}
            </p>

            <dl className="mt-6 space-y-3 border-t border-[#D4AF37]/15 pt-5 text-base">
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-[#B8A98E]">{t.enginesView.modulePath}</dt>
                <dd className="font-mono text-sm text-[#F0DEC0] break-all">
                  {selectedEngine.modulePath}
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-[#B8A98E]">{t.featuresView.statusFilter}</dt>
                <dd className="font-semibold text-[#D4AF37]">{t.statuses[selectedEngine.status]}</dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-[#B8A98E]">{t.enginesView.dependencies}</dt>
                <dd className="font-mono text-sm text-[#FAF3E3] text-end">
                  {selectedEngine.dependencies.length > 0
                    ? selectedEngine.dependencies.join(', ')
                    : t.enginesView.none}
                </dd>
              </div>
            </dl>

            <p className="mt-6 rounded-xl border border-[#D4AF37]/25 bg-[#09090B] p-4 text-sm text-[#F0DEC0]">
              {t.enginesView.runtimeNotice}
            </p>

            {selectedEngine.disclaimerRequired && (
              <p className="mt-3 rounded-xl border border-amber-500/35 bg-amber-950/20 p-4 text-sm text-amber-200">
                {selectedEngine.disclaimerRequired}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
