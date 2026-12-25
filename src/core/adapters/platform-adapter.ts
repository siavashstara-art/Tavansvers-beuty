export type RuntimePlatform = 'web' | 'pwa-standalone' | 'capacitor-android' | 'capacitor-ios';

export interface PlatformCapabilities {
  platform: RuntimePlatform;
  supportsOfflineCache: boolean;
  supportsNativeBridge: boolean;
  supportsSafeAreaInsets: boolean;
}

export function detectRuntimePlatform(): PlatformCapabilities {
  if (typeof window === 'undefined') {
    return {
      platform: 'web',
      supportsOfflineCache: false,
      supportsNativeBridge: false,
      supportsSafeAreaInsets: false,
    };
  }

  const win = window as unknown as {
    Capacitor?: { getPlatform?: () => string; isNativePlatform?: () => boolean };
  };

  if (win.Capacitor?.isNativePlatform?.()) {
    const capPlatform = win.Capacitor.getPlatform?.();
    if (capPlatform === 'android') {
      return {
        platform: 'capacitor-android',
        supportsOfflineCache: true,
        supportsNativeBridge: true,
        supportsSafeAreaInsets: true,
      };
    }
    if (capPlatform === 'ios') {
      return {
        platform: 'capacitor-ios',
        supportsOfflineCache: true,
        supportsNativeBridge: true,
        supportsSafeAreaInsets: true,
      };
    }
  }

  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;

  return {
    platform: isStandalone ? 'pwa-standalone' : 'web',
    supportsOfflineCache: 'serviceWorker' in navigator,
    supportsNativeBridge: false,
    supportsSafeAreaInsets: true,
  };
}
