export type PrivacyCheckpoint =
  | 'before-editing'
  | 'during-editing'
  | 'in-preview'
  | 'before-export';

export type ConsentScope = 'processing' | 'publishing' | 'voice';

export type ConcealmentMethod = 'face-blur' | 'face-pixelate' | 'face-mask' | 'selective-region';

export type StorageZone = 'private-originals' | 'working-projects' | 'anonymized-exports';

export interface ConsentRecord {
  consentId: string;
  userId: string;
  mediaAssetId: string;
  scope: ConsentScope;
  granted: boolean;
  grantedAt?: string;
  revokedAt?: string;
}

export interface PrivacyCheckState {
  checkpoint: PrivacyCheckpoint;
  processingConsentGranted: boolean;
  publishConsentGranted: boolean;
  metadataStripped: boolean;
  newlyAppearingFacesReviewed: boolean;
  identifyingMarksReviewed: boolean;
  backgroundDetailsReviewed: boolean;
}
