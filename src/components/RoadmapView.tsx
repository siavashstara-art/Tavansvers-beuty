import type { TranslationDictionary } from '../core/i18n/index.ts';
import { IMPLEMENTATION_ROADMAP } from '../core/registry/roadmap.ts';

interface RoadmapViewProps {
  t: TranslationDictionary;
  localeCode: string;
}

export function RoadmapView({ t, localeCode }: RoadmapViewProps) {
  const pick = (text: { en: string; fa: string; [k: string]: string }) =>
    text[localeCode] ?? text.en;

  return (
    <div className="space-y-8 pb-10">
      <header className="space-y-2">
        <h1 className="font-luxury-display text-3xl sm:text-4xl lg:text-5xl font-bold luxury-gold-gradient">
          {t.roadmapView.title}
        </h1>
        <p className="max-w-3xl text-base sm:text-lg text-[#B8A98E]">
          {t.roadmapView.subtitle}
        </p>
      </header>

      <div className="space-y-6">
        {IMPLEMENTATION_ROADMAP.map((phase) => (
          <article
            key={phase.phase}
            className={`rounded-2xl border p-6 sm:p-8 ${
              phase.isCurrent
                ? 'border-[#D4AF37]/55 bg-[#16130E]'
                : 'border-[#D4AF37]/20 bg-[#12100E]'
            }`}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div className="flex items-baseline gap-3">
                <span className="font-mono tabular-nums text-lg font-semibold text-[#D4AF37]">
                  0{phase.phase}
                </span>
                <h2 className="font-luxury-display text-2xl sm:text-3xl font-bold text-[#F0DEC0]">
                  {t.roadmapView.phaseLabel} {phase.phase} · {pick(phase.title)}
                </h2>
              </div>
              {phase.isCurrent && (
                <span className="text-sm font-semibold text-[#E6C65B]">
                  {t.roadmapView.currentBadge}
                </span>
              )}
            </div>

            <p className="mt-3 max-w-3xl text-base leading-relaxed text-[#E7DFD3]">
              {pick(phase.summary)}
            </p>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-[#D4AF37]/15 pt-5">
              <div>
                <h3 className="text-sm font-semibold text-[#D4AF37]">
                  {t.roadmapView.deliverables}
                </h3>
                <ul className="mt-2.5 space-y-1.5 text-base text-[#C7BA9F] list-disc list-inside">
                  {phase.deliverables.map((item) => (
                    <li key={item.en}>{pick(item)}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#D4AF37]">
                  {t.roadmapView.acceptance}
                </h3>
                <ul className="mt-2.5 space-y-1.5 text-base text-[#C7BA9F] list-disc list-inside">
                  {phase.acceptanceCriteria.map((item) => (
                    <li key={item.en}>{pick(item)}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#B8A98E]">
              <span className="font-semibold text-[#F0DEC0]">{t.roadmapView.dependencies}:</span>
              <span>{phase.dependencies.join(' · ')}</span>
            </div>

            {phase.blockerNote && (
              <p className="mt-4 rounded-xl border border-amber-500/35 bg-amber-950/20 p-4 text-sm text-amber-200">
                <strong className="me-1.5">{t.roadmapView.blocker}:</strong>
                {pick(phase.blockerNote)}
              </p>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
