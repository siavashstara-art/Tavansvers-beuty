import type { LocalizedText } from './status.ts';

export type ProfessionalWorkspaceType =
  | 'beauty-salon'
  | 'hair-salon'
  | 'fashion-boutique'
  | 'bridal-studio'
  | 'photographer'
  | 'content-creator'
  | 'beauty-clinic';

export interface WorkspaceDefinition {
  id: ProfessionalWorkspaceType;
  title: LocalizedText;
  summary: LocalizedText;
  capabilities: readonly LocalizedText[];
  requiresVisualSimulationDisclaimer: boolean;
  disclaimerText?: LocalizedText;
}
