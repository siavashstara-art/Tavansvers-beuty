export type AIProviderCapability =
  | 'image-generation'
  | 'image-inpainting'
  | 'video-generation'
  | 'virtual-tryon'
  | 'face-landmark'
  | 'body-segmentation'
  | 'motion-tracking'
  | 'voice-styling';

export interface AIProviderAdapter {
  readonly id: string;
  readonly displayName: string;
  readonly capabilities: readonly AIProviderCapability[];
  readonly isConnected: boolean;
  readonly isDemoMode: false;
  invoke: (capability: AIProviderCapability, payload: unknown) => Promise<never>;
}

export class ProviderNotConnectedError extends Error {
  public readonly code = 'PROVIDER_NOT_CONNECTED';
  public readonly providerId: string;
  public readonly capability: AIProviderCapability;

  constructor(providerId: string, capability: AIProviderCapability) {
    super(
      `AI provider "${providerId}" is not connected for capability "${capability}". Phase 1 contains no live API calls or mock AI outputs.`,
    );
    this.name = 'ProviderNotConnectedError';
    this.providerId = providerId;
    this.capability = capability;
  }
}

export class AIProviderRegistry {
  private readonly providers = new Map<string, AIProviderAdapter>();

  register(adapter: AIProviderAdapter): void {
    if (this.providers.has(adapter.id)) {
      throw new Error(`DUPLICATE_AI_PROVIDER: "${adapter.id}" is already registered.`);
    }
    this.providers.set(adapter.id, adapter);
  }

  get(id: string): AIProviderAdapter | undefined {
    return this.providers.get(id);
  }

  list(): readonly AIProviderAdapter[] {
    return Array.from(this.providers.values());
  }

  findByCapability(capability: AIProviderCapability): readonly AIProviderAdapter[] {
    return this.list().filter((p) => p.capabilities.includes(capability));
  }

  async invoke(id: string, capability: AIProviderCapability, payload: unknown): Promise<never> {
    const adapter = this.providers.get(id);
    if (!adapter) {
      throw new Error(`AI_PROVIDER_NOT_FOUND: "${id}" is not registered.`);
    }
    if (!adapter.capabilities.includes(capability)) {
      throw new Error(`AI_CAPABILITY_UNSUPPORTED: "${id}" does not declare "${capability}".`);
    }
    if (!adapter.isConnected) {
      throw new ProviderNotConnectedError(id, capability);
    }
    return adapter.invoke(capability, payload);
  }
}

/**
 * Built-in unconnected adapter descriptor representing the provider-agnostic slot.
 * Zero vendor keys or mock responses exist here.
 */
export function createUnconnectedProviderSlot(
  id: string,
  displayName: string,
  capabilities: readonly AIProviderCapability[],
): AIProviderAdapter {
  return {
    id,
    displayName,
    capabilities,
    isConnected: false,
    isDemoMode: false,
    async invoke(capability: AIProviderCapability): Promise<never> {
      throw new ProviderNotConnectedError(id, capability);
    },
  };
}
