import { ENGINE_MAP } from '../registry/engines.ts';
import {
  EngineNotImplementedError,
  type EngineId,
  type EngineModuleContract,
} from '../types/engine.ts';

export function createScaffoldedEngineModule(engineId: EngineId): EngineModuleContract {
  const descriptor = ENGINE_MAP.get(engineId);
  if (!descriptor) {
    throw new Error(`UNKNOWN_ENGINE_ID: "${engineId}" is not registered in ENGINE_REGISTRY.`);
  }

  return {
    descriptor,
    isRuntimeConnected: false,
    async execute(): Promise<never> {
      throw new EngineNotImplementedError(engineId);
    },
  };
}
