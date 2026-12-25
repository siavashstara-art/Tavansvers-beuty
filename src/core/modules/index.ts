import type { EngineId, EngineModuleContract } from '../types/engine.ts';
import { faceTransformationEngine } from './face-transformation/index.ts';
import { bodyTransformationEngine } from './body-transformation/index.ts';
import { beautyMakeupEngine } from './beauty-makeup/index.ts';
import { hairHairstyleEngine } from './hair-hairstyle/index.ts';
import { skinTransformationEngine } from './skin-transformation/index.ts';
import { fashionVirtualTryOnEngine } from './fashion-virtual-tryon/index.ts';
import { accessoriesStylingEngine } from './accessories-styling/index.ts';
import { avatarProductionEngine } from './avatar-production/index.ts';
import { userAvatarCustomizationEngine } from './user-avatar-customization/index.ts';
import { photoTransformationEngine } from './photo-transformation/index.ts';
import { videoTransformationEngine } from './video-transformation/index.ts';
import { motionTrackingEngine } from './motion-tracking/index.ts';
import { continuousMorphEngine } from './continuous-morph/index.ts';
import { privacyProtectionEngine } from './privacy-protection/index.ts';
import { clinicSimulationEngine } from './clinic-simulation/index.ts';
import { aiGenerationEngine } from './ai-generation/index.ts';
import { voiceCharacterEngine } from './voice-character/index.ts';
import { apiSdkEngine } from './api-sdk/index.ts';
import { mediaLibraryEngine } from './media-library/index.ts';

export const ENGINE_MODULES: Readonly<Record<EngineId, EngineModuleContract>> = {
  'face-transformation': faceTransformationEngine,
  'body-transformation': bodyTransformationEngine,
  'beauty-makeup': beautyMakeupEngine,
  'hair-hairstyle': hairHairstyleEngine,
  'skin-transformation': skinTransformationEngine,
  'fashion-virtual-tryon': fashionVirtualTryOnEngine,
  'accessories-styling': accessoriesStylingEngine,
  'avatar-production': avatarProductionEngine,
  'user-avatar-customization': userAvatarCustomizationEngine,
  'photo-transformation': photoTransformationEngine,
  'video-transformation': videoTransformationEngine,
  'motion-tracking': motionTrackingEngine,
  'continuous-morph': continuousMorphEngine,
  'privacy-protection': privacyProtectionEngine,
  'clinic-simulation': clinicSimulationEngine,
  'ai-generation': aiGenerationEngine,
  'voice-character': voiceCharacterEngine,
  'api-sdk': apiSdkEngine,
  'media-library': mediaLibraryEngine,
};
