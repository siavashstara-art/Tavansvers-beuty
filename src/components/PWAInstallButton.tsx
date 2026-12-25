import { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';
import type { TranslationDictionary } from '../core/i18n/index.ts';

interface PWAInstallButtonProps {
  t: TranslationDictionary;
}

export function PWAInstallButton({ t }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="luxury-gold-btn min-h-[44px] inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-transform active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>{t.actions.installApp}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-lg border border-[#D4AF37]/40 bg-[#12100E] px-4 py-2 text-sm font-medium text-[#F0DEC0] hover:border-[#D4AF37] hover:bg-[#191612] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-4 w-4 shrink-0 text-[#D4AF37]" />
          <span>{t.actions.installOnIOS}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl border border-[#D4AF37]/30 bg-[#12100E] p-6 text-[#FAF3E3]">
              <h3 className="font-luxury-display text-2xl font-bold text-[#F0DEC0]">
                {t.iosGuide.title}
              </h3>
              <ol className="mt-4 space-y-2.5 text-base text-[#B8A98E] list-decimal list-inside">
                <li>{t.iosGuide.step1}</li>
                <li>{t.iosGuide.step2}</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="luxury-gold-btn mt-6 min-h-[44px] w-full rounded-lg text-sm font-semibold cursor-pointer"
              >
                {t.actions.close}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
