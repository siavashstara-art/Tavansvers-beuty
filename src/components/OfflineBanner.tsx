import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts';
import type { TranslationDictionary } from '../core/i18n/index.ts';

interface OfflineBannerProps {
  t: TranslationDictionary;
}

export function OfflineBanner({ t }: OfflineBannerProps) {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      className="fixed bottom-20 lg:bottom-6 start-4 z-50 inline-flex items-center gap-2.5 rounded-lg border border-[#D4AF37]/50 bg-[#191612]/95 px-4 py-2.5 text-sm font-medium text-[#F0DEC0] backdrop-blur-md"
    >
      <WifiOff className="h-4 w-4 shrink-0 text-[#D4AF37]" />
      <span>{t.offline.banner}</span>
    </div>
  );
}
