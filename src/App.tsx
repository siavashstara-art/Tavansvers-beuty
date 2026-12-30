import { lazy, Suspense, useState } from 'react';
import { useLocale } from './hooks/useLocale.ts';
import { AppShell } from './components/AppShell.tsx';
import type { AppSectionId } from './components/OverviewView.tsx';
import { ClientStudioView } from './components/ClientStudioView.tsx';

const OverviewView = lazy(() =>
  import('./components/OverviewView.tsx').then((m) => ({ default: m.OverviewView })),
);
const EngineRegistryView = lazy(() =>
  import('./components/EngineRegistryView.tsx').then((m) => ({ default: m.EngineRegistryView })),
);
const FeatureRegistryView = lazy(() =>
  import('./components/FeatureRegistryView.tsx').then((m) => ({ default: m.FeatureRegistryView })),
);
const DomainsView = lazy(() =>
  import('./components/DomainsView.tsx').then((m) => ({ default: m.DomainsView })),
);
const RoadmapView = lazy(() =>
  import('./components/RoadmapView.tsx').then((m) => ({ default: m.RoadmapView })),
);
const ArchitectureView = lazy(() =>
  import('./components/ArchitectureView.tsx').then((m) => ({ default: m.ArchitectureView })),
);
const BeautyProfilesView = lazy(() =>
  import('./components/BeautyProfilesView.tsx').then((m) => ({ default: m.BeautyProfilesView })),
);
const EncryptedArchiveView = lazy(() =>
  import('./components/EncryptedArchiveView.tsx').then((m) => ({ default: m.EncryptedArchiveView })),
);

export default function App() {
  const { localeCode, direction, t, togglePrimaryLocale } = useLocale();
  const [activeSection, setActiveSection] = useState<AppSectionId>('studio');

  const handleNavigate = (section: AppSectionId) => {
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <AppShell
      t={t}
      activeSection={activeSection}
      onSelectSection={handleNavigate}
      onToggleLanguage={togglePrimaryLocale}
    >
      <Suspense
        fallback={
          <div className="py-20 text-center text-xs text-[#B8A98E]">
            {localeCode === 'fa' ? 'در حال بارگذاری...' : 'Loading...'}
          </div>
        }
      >
        {activeSection === 'studio' && (
          <ClientStudioView t={t} localeCode={localeCode} />
        )}
        {activeSection === 'overview' && (
          <OverviewView t={t} direction={direction} onNavigate={handleNavigate} />
        )}
        {activeSection === 'profiles' && (
          <BeautyProfilesView t={t} localeCode={localeCode} />
        )}
        {activeSection === 'vault' && (
          <EncryptedArchiveView t={t} localeCode={localeCode} />
        )}
        {activeSection === 'engines' && (
          <EngineRegistryView t={t} localeCode={localeCode} />
        )}
        {activeSection === 'features' && (
          <FeatureRegistryView t={t} localeCode={localeCode} />
        )}
        {activeSection === 'domains' && (
          <DomainsView t={t} localeCode={localeCode} />
        )}
        {activeSection === 'roadmap' && (
          <RoadmapView t={t} localeCode={localeCode} />
        )}
        {activeSection === 'architecture' && <ArchitectureView t={t} />}
      </Suspense>
    </AppShell>
  );
}
