/**
 * Android / iOS Capacitor wrapper readiness configuration.
 *
 * Status: Phase 1 architectural configuration only.
 * Capacitor native dependencies (@capacitor/core, @capacitor/cli,
 * @capacitor/android, @capacitor/ios) are intentionally deferred to Phase 7
 * release preparation and are NOT installed yet.
 *
 * Packaging workflow (Phase 7):
 *   1. npm install @capacitor/core @capacitor/cli @capacitor/android
 *   2. npm run build
 *   3. npx cap add android
 *   4. npx cap sync android
 *   5. npx cap open android
 */

export interface CapacitorConfigShape {
  appId: string;
  appName: string;
  webDir: string;
  bundledWebRuntime: boolean;
  server: {
    androidScheme: 'https' | 'http';
    cleartext: boolean;
  };
  android: {
    allowMixedContent: boolean;
    captureInput: boolean;
    webContentsDebuggingEnabled: boolean;
  };
  plugins: {
    SplashScreen: {
      launchShowDuration: number;
      backgroundColor: string;
      showSpinner: boolean;
    };
    StatusBar: {
      style: 'DARK' | 'LIGHT';
      backgroundColor: string;
    };
  };
}

const config: CapacitorConfigShape = {
  appId: 'com.tavanaverse.beauty',
  appName: 'TAVANAverse Beauty',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: {
    androidScheme: 'https',
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      backgroundColor: '#0B0A08',
      showSpinner: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0B0A08',
    },
  },
};

export default config;
