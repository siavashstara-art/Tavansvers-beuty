export type FeatureStatus =
  | 'PLANNED'
  | 'SCAFFOLDED'
  | 'IMPLEMENTED'
  | 'TESTED'
  | 'CONNECTED'
  | 'PRODUCTION_READY'
  | 'BLOCKED';

export type ImplementationPhase = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export const ALLOWED_FEATURE_STATUSES: readonly FeatureStatus[] = [
  'PLANNED',
  'SCAFFOLDED',
  'IMPLEMENTED',
  'TESTED',
  'CONNECTED',
  'PRODUCTION_READY',
  'BLOCKED',
];

export type LocalizedText = {
  en: string;
  fa: string;
  [localeCode: string]: string;
};
