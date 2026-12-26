import { useState } from 'react';
import { useLocale } from './hooks/useLocale.ts';
import { AppShell } from './components/AppShell.tsx';
import { OverviewView, type AppSectionId } from './components/OverviewView.tsx';
import { EngineRegistryView } from './components/EngineRegistryView.tsx';
import { FeatureRegistryView } from './components/FeatureRegistryView.tsx';
import { DomainsView } from './components/DomainsView.tsx';
import { RoadmapView } from './components/RoadmapView.tsx';
import { ArchitectureView } from './components/ArchitectureView.tsx';
import { BeautyProfilesView } from './components/BeautyProfilesView.tsx';
import { EncryptedArchiveView } from './components/EncryptedArchiveView.tsx';
import { ClientStudioView } from './components/ClientStudioView.tsx';

export default function App() {
  const { localeCode, direction, t, togglePrimaryLocale } = useLocale();
  const [activeSection, setActiveSection] = useState<AppSectionId>('overview');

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
      {activeSection === 'overview' && (
        <OverviewView t={t} direction={direction} onNavigate={handleNavigate} />
      )}
      {activeSection === 'studio' && (
        <ClientStudioView t={t} localeCode={localeCode} />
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
    </AppShell>
  );
}
