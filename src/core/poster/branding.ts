/**
 * Local salon branding persistence for Poster Maker (100% offline, zero server).
 * Saves salon name, phone, and a small optional logo data URL so owners enter
 * their brand details once and reuse them on every poster.
 */

const BRANDING_KEY = 'tavana_salon_branding_v1';
const MAX_LOGO_DATA_URL_LENGTH = 350_000; // ~260 KB binary guard for localStorage

export interface SavedSalonBranding {
  salonName: string;
  phoneText: string;
  logoDataUrl: string | null;
}

export function loadSalonBranding(): SavedSalonBranding {
  if (typeof localStorage === 'undefined') {
    return { salonName: '', phoneText: '', logoDataUrl: null };
  }
  try {
    const raw = localStorage.getItem(BRANDING_KEY);
    if (!raw) return { salonName: '', phoneText: '', logoDataUrl: null };
    const parsed = JSON.parse(raw) as Partial<SavedSalonBranding>;
    const logo =
      typeof parsed.logoDataUrl === 'string' &&
      parsed.logoDataUrl.startsWith('data:image/') &&
      parsed.logoDataUrl.length <= MAX_LOGO_DATA_URL_LENGTH
        ? parsed.logoDataUrl
        : null;
    return {
      salonName: typeof parsed.salonName === 'string' ? parsed.salonName : '',
      phoneText: typeof parsed.phoneText === 'string' ? parsed.phoneText : '',
      logoDataUrl: logo,
    };
  } catch {
    return { salonName: '', phoneText: '', logoDataUrl: null };
  }
}

export function saveSalonBranding(branding: SavedSalonBranding): boolean {
  if (typeof localStorage === 'undefined') return false;
  try {
    const safeLogo =
      branding.logoDataUrl &&
      branding.logoDataUrl.startsWith('data:image/') &&
      branding.logoDataUrl.length <= MAX_LOGO_DATA_URL_LENGTH
        ? branding.logoDataUrl
        : null;
    localStorage.setItem(
      BRANDING_KEY,
      JSON.stringify({
        salonName: branding.salonName.trim(),
        phoneText: branding.phoneText.trim(),
        logoDataUrl: safeLogo,
      }),
    );
    return true;
  } catch {
    return false;
  }
}

export function clearSalonBranding(): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(BRANDING_KEY);
  } catch {
    // ignore storage errors
  }
}
