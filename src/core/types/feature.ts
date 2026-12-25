import type { FeatureStatus, ImplementationPhase, LocalizedText } from './status.ts';
import type { EngineId } from './engine.ts';

export type FeatureCategory =
  | 'platform-foundation'
  | 'core-engines'
  | 'internal-avatar-production'
  | 'dream-avatar'
  | 'continuous-morph'
  | 'photo-video-pipeline'
  | 'fashion-accessories'
  | 'privacy-protection'
  | 'professional-workspaces'
  | 'security-governance'
  | 'documentation-testing';

export interface FeatureRecord {
  id: string;
  category: FeatureCategory;
  title: LocalizedText;
  description: LocalizedText;
  status: FeatureStatus;
  phase: ImplementationPhase;
  relatedEngines: readonly EngineId[];
  evidence?: string;
  blocker?: string;
}

export interface RoadmapPhase {
  phase: ImplementationPhase;
  title: LocalizedText;
  summary: LocalizedText;
  dependencies: readonly string[];
  deliverables: readonly LocalizedText[];
  acceptanceCriteria: readonly LocalizedText[];
  isCurrent: boolean;
  blockerNote?: LocalizedText;
}
