import type { FeatureStatus, ImplementationPhase, LocalizedText } from './status.ts';

export type EngineId =
  | 'face-transformation'
  | 'body-transformation'
  | 'beauty-makeup'
  | 'hair-hairstyle'
  | 'skin-transformation'
  | 'fashion-virtual-tryon'
  | 'accessories-styling'
  | 'avatar-production'
  | 'user-avatar-customization'
  | 'photo-transformation'
  | 'video-transformation'
  | 'motion-tracking'
  | 'continuous-morph'
  | 'privacy-protection'
  | 'clinic-simulation'
  | 'ai-generation'
  | 'voice-character'
  | 'api-sdk'
  | 'media-library';

export type EngineSovereigntyMode =
  | 'sovereign-native'
  | 'self-hosted-model'
  | 'optional-external-adapter';

export type EngineDomain =
  | 'visual-transform'
  | 'fashion-styling'
  | 'avatar'
  | 'media-pipeline'
  | 'privacy-security'
  | 'professional'
  | 'ai-platform';

export interface EngineDescriptor {
  id: EngineId;
  order: number;
  name: LocalizedText;
  summary: LocalizedText;
  domain: EngineDomain;
  modulePath: string;
  supportsPhoto: boolean;
  supportsVideo: boolean;
  requiresConsent: boolean;
  requiresPrivacyGate: boolean;
  internalAdminOnly: boolean;
  targetPhase: ImplementationPhase;
  status: FeatureStatus;
  dependencies: readonly EngineId[];
  disclaimerRequired?: string;
}

export class EngineNotImplementedError extends Error {
  public readonly code = 'ENGINE_NOT_IMPLEMENTED';
  public readonly engineId: EngineId;

  constructor(engineId: EngineId, message?: string) {
    super(
      message ??
        `Engine "${engineId}" is scaffolded as a Phase 1 contract only and is not implemented for runtime execution.`,
    );
    this.name = 'EngineNotImplementedError';
    this.engineId = engineId;
  }
}

export interface EngineModuleContract {
  readonly descriptor: EngineDescriptor;
  readonly isRuntimeConnected: false;
  execute: (input?: unknown) => Promise<never>;
}
