export type ExecutionMode = 'auto' | 'mobile' | 'gpu';

export interface DualModeConfig {
  mode: ExecutionMode;
  gpuServerUrl: string;
  gpuTimeoutSec: number;
  maxRamMbLocal: number;
  preferCpu: boolean;
}

export interface RuntimeHardwareSnapshot {
  cpuCores: number;
  estimatedRamMb: number;
  source: 'browser-deviceMemory' | 'unknown';
}

export interface DualModeEngineCapabilities {
  name: string;
  supportsLocal: boolean;
  supportsRemote: boolean;
  minRamMbLocal: number;
  requiresGpu: boolean;
  notes?: string;
}

export interface DualModeExecutionResult<T = Record<string, unknown>> {
  engine: string;
  success: boolean;
  modeUsed: 'mobile' | 'gpu';
  payload?: T;
  error?: string;
  elapsedMs: number;
}

export interface DualModeEngine<TInput = unknown, TOutput = Record<string, unknown>> {
  capabilities: () => DualModeEngineCapabilities;
  runLocal: (data: TInput) => Promise<TOutput>;
  runRemote?: (data: TInput) => Promise<TOutput>;
}

export class LocalResourceGuard {
  public readonly maxRamMb: number;
  private activeJobsCount = 0;
  private readonly maxParallel: number;

  constructor(maxRamMb = 2048, maxParallel = 1) {
    this.maxRamMb = maxRamMb;
    this.maxParallel = Math.max(1, maxParallel);
  }

  canRun(freeRamMb: number, minRamMb: number): boolean {
    if (freeRamMb < minRamMb) return false;
    if (minRamMb > this.maxRamMb) return false;
    return true;
  }

  acquire(): boolean {
    if (this.activeJobsCount >= this.maxParallel) return false;
    this.activeJobsCount += 1;
    return true;
  }

  release(): void {
    if (this.activeJobsCount > 0) {
      this.activeJobsCount -= 1;
    }
  }

  activeJobs(): number {
    return this.activeJobsCount;
  }
}

export function detectClientHardwareSnapshot(): RuntimeHardwareSnapshot {
  if (typeof navigator === 'undefined') {
    return { cpuCores: 0, estimatedRamMb: 0, source: 'unknown' };
  }
  const nav = navigator as Navigator & { deviceMemory?: number };
  const memGb = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : 0;
  return {
    cpuCores: nav.hardwareConcurrency || 0,
    estimatedRamMb: memGb > 0 ? Math.round(memGb * 1024) : 0,
    source: memGb > 0 ? 'browser-deviceMemory' : 'unknown',
  };
}

export class DualModeExecutor {
  private readonly config: DualModeConfig;
  private readonly freeRamMb: number;
  private readonly rm: LocalResourceGuard;

  constructor(config: DualModeConfig, freeRamMb: number, rm: LocalResourceGuard) {
    this.config = config;
    this.freeRamMb = freeRamMb;
    this.rm = rm;
  }

  chooseMode(engine: DualModeEngine<unknown, unknown>): 'mobile' | 'gpu' {
    const caps = engine.capabilities();
    const { mode, gpuServerUrl } = this.config;
    const hasGpuServer = gpuServerUrl.trim().length > 0;

    if (mode === 'mobile') return 'mobile';
    if (mode === 'gpu') {
      return caps.supportsRemote && hasGpuServer ? 'gpu' : 'mobile';
    }

    // AUTO: sovereign local execution first unless GPU is required or RAM is insufficient
    if (caps.requiresGpu && caps.supportsRemote && hasGpuServer) return 'gpu';
    if (!caps.supportsLocal && caps.supportsRemote && hasGpuServer) return 'gpu';
    if (caps.supportsLocal && this.rm.canRun(this.freeRamMb, caps.minRamMbLocal)) return 'mobile';
    if (caps.supportsRemote && hasGpuServer) return 'gpu';
    return 'mobile';
  }

  async run<TInput, TOutput>(
    engine: DualModeEngine<TInput, TOutput>,
    data: TInput,
  ): Promise<DualModeExecutionResult<TOutput>> {
    const t0 = Date.now();
    const caps = engine.capabilities();
    const mode = this.chooseMode(engine as DualModeEngine<unknown, unknown>);

    try {
      if (mode === 'mobile') {
        if (!caps.supportsLocal) {
          return {
            engine: caps.name,
            success: false,
            modeUsed: 'mobile',
            error: 'local execution not supported and no GPU server configured',
            elapsedMs: Date.now() - t0,
          };
        }
        if (!this.rm.acquire()) {
          return {
            engine: caps.name,
            success: false,
            modeUsed: 'mobile',
            error: 'resource busy',
            elapsedMs: Date.now() - t0,
          };
        }
        try {
          const payload = await engine.runLocal(data);
          return {
            engine: caps.name,
            success: true,
            modeUsed: 'mobile',
            payload,
            elapsedMs: Date.now() - t0,
          };
        } finally {
          this.rm.release();
        }
      }

      if (!engine.runRemote) {
        return {
          engine: caps.name,
          success: false,
          modeUsed: 'gpu',
          error: 'Remote execution not supported by this engine.',
          elapsedMs: Date.now() - t0,
        };
      }

      const payload = await engine.runRemote(data);
      return {
        engine: caps.name,
        success: true,
        modeUsed: 'gpu',
        payload,
        elapsedMs: Date.now() - t0,
      };
    } catch (err) {
      return {
        engine: caps.name,
        success: false,
        modeUsed: mode,
        error: err instanceof Error ? err.message : String(err),
        elapsedMs: Date.now() - t0,
      };
    }
  }
}
