import type { ReactNode } from 'react';
import {
  Compass,
  Cpu,
  ListChecks,
  BookOpen,
  Milestone,
  Layers,
  Globe,
  Database,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import type { TranslationDictionary } from '../core/i18n/index.ts';
import type { AppSectionId } from './OverviewView.tsx';
import { PWAInstallButton } from './PWAInstallButton.tsx';
import { OfflineBanner } from './OfflineBanner.tsx';

interface AppShellProps {
  t: TranslationDictionary;
  activeSection: AppSectionId;
  onSelectSection: (section: AppSectionId) => void;
  onToggleLanguage: () => void;
  children: ReactNode;
}

export function AppShell({
  t,
  activeSection,
  onSelectSection,
  onToggleLanguage,
  children,
}: AppShellProps) {
  const navItems: { id: AppSectionId; label: string; icon: typeof Compass }[] = [
    { id: 'overview', label: t.nav.overview, icon: Compass },
    { id: 'studio', label: t.nav.studio, icon: Sliders },
    { id: 'profiles', label: t.nav.profiles, icon: Database },
    { id: 'vault', label: t.nav.vault, icon: ShieldCheck },
    { id: 'engines', label: t.nav.engines, icon: Cpu },
    { id: 'features', label: t.nav.features, icon: ListChecks },
    { id: 'domains', label: t.nav.domains, icon: BookOpen },
    { id: 'roadmap', label: t.nav.roadmap, icon: Milestone },
    { id: 'architecture', label: t.nav.architecture, icon: Layers },
  ];

  // Mobile thumb-zone bottom bar: 5 primary destinations (Android/PWA ergonomic cap)
  const mobileBottomItems = [
    navItems[0], // overview
    navItems[1], // studio
    navItems[2], // profiles
    navItems[3], // vault
    navItems[4], // engines
  ];

  return (
    <div className="min-h-screen bg-[#09090B] text-[#FAF3E3] flex flex-col lg:flex-row">
      {/* Desktop Luxury Sidebar (RTL/LTR aware via border-e) */}
      <aside className="hidden lg:flex lg:w-[272px] lg:shrink-0 lg:flex-col lg:border-e border-[#D4AF37]/20 bg-[#0D0B09] sticky top-0 h-screen">
        <div className="px-7 py-8 border-b border-[#D4AF37]/15">
          <button
            type="button"
            onClick={() => onSelectSection('overview')}
            className="text-start cursor-pointer"
          >
            <div className="font-luxury-display text-2xl font-bold luxury-gold-gradient whitespace-nowrap">
              {t.brandName}
            </div>
            <div className="mt-1.5 text-xs text-[#B8A98E] leading-snug">
              {t.brandSubtitle}
            </div>
          </button>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto" aria-label="Primary Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`min-h-[46px] w-full flex items-center gap-3.5 rounded-xl px-4 text-base font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#D4AF37]/15 text-[#FAF3E3] border border-[#D4AF37]/40'
                    : 'text-[#B8A98E] border border-transparent hover:bg-[#191612] hover:text-[#F0DEC0]'
                }`}
              >
                <Icon
                  className={`h-5 w-5 shrink-0 ${
                    active ? 'text-[#D4AF37]' : 'text-[#8E816C]'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-5 border-t border-[#D4AF37]/15 space-y-3">
          <PWAInstallButton t={t} />
          <button
            type="button"
            onClick={onToggleLanguage}
            className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/30 bg-[#12100E] px-4 text-sm font-semibold text-[#F0DEC0] hover:border-[#D4AF37] hover:bg-[#191612] transition-colors cursor-pointer"
          >
            <Globe className="h-4 w-4 text-[#D4AF37]" />
            <span>{t.actions.switchLanguage}</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Compact Mobile Top Bar (strictly 56px + safe area to honor <=15% sticky cap) */}
        <header className="lg:hidden sticky top-0 z-30 pt-safe bg-[#09090B]/92 backdrop-blur-md border-b border-[#D4AF37]/20">
          <div className="h-14 px-4 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => onSelectSection('overview')}
              className="font-luxury-display text-xl font-bold luxury-gold-gradient whitespace-nowrap truncate cursor-pointer"
            >
              {t.brandName}
            </button>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onToggleLanguage}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/35 bg-[#12100E] px-3 text-xs font-semibold text-[#F0DEC0] whitespace-nowrap cursor-pointer"
              >
                <Globe className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span>{t.actions.switchLanguage}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Scrollable Content Viewport */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 sm:pt-8 lg:pt-10 pb-24 lg:pb-12">
          {children}

          <footer className="mt-12 pt-6 border-t border-[#D4AF37]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-[#B8A98E]">
            <span>{t.footer.copyright}</span>
            <span>{t.footer.phaseTag}</span>
          </footer>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (Android/PWA Thumb Zone) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#D4AF37]/25 bg-[#09090B]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {mobileBottomItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`min-h-[44px] h-full flex flex-col items-center justify-center gap-1 px-1 transition-colors cursor-pointer ${
                  active ? 'text-[#D4AF37]' : 'text-[#9F917A]'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="text-[11px] font-medium truncate max-w-full">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <OfflineBanner t={t} />
    </div>
  );
}
