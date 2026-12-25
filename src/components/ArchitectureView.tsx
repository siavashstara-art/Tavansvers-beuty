import type { TranslationDictionary } from '../core/i18n/index.ts';
import { PERMANENT_DOC_FILES } from '../core/registry/specs.ts';

interface ArchitectureViewProps {
  t: TranslationDictionary;
}

const LAYERS = [
  {
    name: 'Presentation Layer',
    path: 'src/components/ · src/hooks/ · src/App.tsx',
    role: 'React 19, Tailwind CSS v4, RTL/LTR mirroring, mobile thumb-zone nav & desktop studio shell.',
  },
  {
    name: 'Core Domain & Registry Layer',
    path: 'src/core/types/ · src/core/registry/ · src/core/i18n/',
    role: 'Framework-agnostic TypeScript contracts for 19 engines, features, Avatar DNA, morph rules A–J, and privacy.',
  },
  {
    name: 'Independent Engine Modules',
    path: 'src/core/modules/<engine-id>/',
    role: '19 separate module contracts throwing ENGINE_NOT_IMPLEMENTED until real implementation is connected.',
  },
  {
    name: 'Provider-Agnostic Adapter Boundary',
    path: 'src/core/adapters/',
    role: 'Swappable AI provider pool, isolated private/export storage paths, and Web/PWA/Capacitor platform detection.',
  },
];

export function ArchitectureView({ t }: ArchitectureViewProps) {
  return (
    <div className="space-y-8 pb-10">
      <header className="space-y-2">
        <h1 className="font-luxury-display text-3xl sm:text-4xl lg:text-5xl font-bold luxury-gold-gradient">
          {t.architectureView.title}
        </h1>
        <p className="max-w-3xl text-base sm:text-lg text-[#B8A98E]">
          {t.architectureView.subtitle}
        </p>
      </header>

      <section className="rounded-2xl border border-[#D4AF37]/20 bg-[#12100E] p-7">
        <h2 className="font-luxury-display text-2xl sm:text-3xl font-bold text-[#F0DEC0]">
          {t.architectureView.layersTitle}
        </h2>
        <div className="mt-6 divide-y divide-[#D4AF37]/15">
          {LAYERS.map((layer, index) => (
            <div key={layer.name} className="py-5 flex flex-col lg:flex-row lg:items-baseline justify-between gap-3">
              <div className="max-w-2xl">
                <h3 className="text-xl font-semibold text-[#FAF3E3]">
                  <span className="font-mono text-sm text-[#D4AF37] me-3">
                    0{index + 1}
                  </span>
                  {layer.name}
                </h3>
                <p className="mt-1.5 text-base text-[#C7BA9F]">{layer.role}</p>
              </div>
              <code className="font-mono text-sm text-[#F0DEC0] shrink-0">{layer.path}</code>
            </div>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#12100E] p-7">
          <h2 className="font-luxury-display text-2xl sm:text-3xl font-bold text-[#F0DEC0]">
            {t.architectureView.androidTitle}
          </h2>
          <ol className="mt-5 space-y-3.5 text-base text-[#E7DFD3] list-decimal list-inside leading-relaxed">
            {t.architectureView.androidSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>

        <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#12100E] p-7 flex flex-col justify-between">
          <div>
            <h2 className="font-luxury-display text-2xl sm:text-3xl font-bold text-[#F0DEC0]">
              {t.architectureView.adaptersTitle}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#E7DFD3]">
              {t.architectureView.adaptersNote}
            </p>
          </div>
          <div className="mt-6 pt-5 border-t border-[#D4AF37]/15 font-mono text-sm text-[#B8A98E] space-y-1.5">
            <div>src/core/adapters/ai-provider.ts</div>
            <div>src/core/adapters/storage-adapter.ts</div>
            <div>src/core/adapters/platform-adapter.ts</div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-[#D4AF37]/25 bg-[#12100E] p-7">
        <h2 className="font-luxury-display text-2xl sm:text-3xl font-bold text-[#F0DEC0]">
          Dual-Mode Core v0.1 · Local (Mobile/CPU) &amp; Self-Hosted GPU
        </h2>
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 font-mono text-sm">
          {[
            ['core/config.py', 'auto / mobile / gpu'],
            ['core/hardware.py', 'CPU / RAM / GPU probe'],
            ['core/contracts.py', 'BaseEngine & EngineResult'],
            ['core/resource_manager.py', 'RAM guard & job lock'],
            ['core/executor.py', 'Sovereign routing'],
          ].map(([file, desc]) => (
            <div key={file} className="border-t border-[#D4AF37]/25 pt-3">
              <div className="text-[#FAF3E3] break-all">{file}</div>
              <div className="text-xs text-[#B8A98E] mt-1">{desc}</div>
            </div>
          ))}
        </div>
        <p className="mt-5 text-sm text-[#C7BA9F]">
          TypeScript mirror: <code className="font-mono text-[#F0DEC0]">src/core/runtime/dual-mode.ts</code>
        </p>
      </section>

      <section className="rounded-2xl border border-[#D4AF37]/20 bg-[#12100E] p-7">
        <h2 className="font-luxury-display text-2xl sm:text-3xl font-bold text-[#F0DEC0]">
          {t.architectureView.docsTitle}
        </h2>
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3">
          {PERMANENT_DOC_FILES.map((file, idx) => (
            <div
              key={file}
              className="flex items-center gap-3 border-t border-[#D4AF37]/15 pt-3 font-mono text-sm text-[#FAF3E3]"
            >
              <span className="tabular-nums text-[#D4AF37]">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <span className="truncate">{file}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
