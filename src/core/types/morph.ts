export type MorphRegionId =
  | 'buttocks'
  | 'chest'
  | 'waist'
  | 'abdomen'
  | 'thighs'
  | 'arms'
  | 'nose'
  | 'lips'
  | 'eyes'
  | 'chin-jaw';

export type MorphOperationMode = 'proportional-scale' | 'shape-modify';

export interface MorphRegionControl {
  regionId: MorphRegionId;
  /** Relative scale factor: 1.0 = neutral, < 1.0 = reduction, > 1.0 = enlargement */
  proportionalScale: number;
  /** Separate shape delta vector; independent of proportionalScale (Rule G) */
  shapeDelta: number;
  mode: MorphOperationMode;
  preserveOriginalShape: boolean;
  locked: boolean;
}

export interface MorphDocument {
  documentId: string;
  mediaAssetId: string;
  /** Rule C: overall framing and global zoom remain stable */
  lockGlobalFraming: true;
  /** Rule J: never claim physical measurements from uncalibrated photographs */
  claimsPhysicalMeasurements: false;
  regions: Partial<Record<MorphRegionId, MorphRegionControl>>;
  versionNumber: number;
  canUndo: boolean;
  canRedo: boolean;
}

export function createNeutralMorphControl(regionId: MorphRegionId): MorphRegionControl {
  return {
    regionId,
    proportionalScale: 1.0,
    shapeDelta: 0.0,
    mode: 'proportional-scale',
    preserveOriginalShape: true,
    locked: false,
  };
}

export function updateMorphRegionIndependently(
  doc: MorphDocument,
  regionId: MorphRegionId,
  patch: Partial<Pick<MorphRegionControl, 'proportionalScale' | 'shapeDelta' | 'mode' | 'preserveOriginalShape' | 'locked'>>,
): MorphDocument {
  if (!doc.lockGlobalFraming) {
    throw new Error('MORPH_FRAMING_MUST_REMAIN_LOCKED');
  }
  if (doc.claimsPhysicalMeasurements) {
    throw new Error('PHYSICAL_MEASUREMENT_CLAIMS_NOT_ALLOWED');
  }

  const current = doc.regions[regionId] ?? createNeutralMorphControl(regionId);
  if (current.locked) {
    return doc;
  }

  const nextScale =
    patch.proportionalScale !== undefined
      ? Math.max(0.5, Math.min(1.5, Number(patch.proportionalScale.toFixed(3))))
      : current.proportionalScale;

  const nextShape =
    patch.shapeDelta !== undefined
      ? Math.max(-1.0, Math.min(1.0, Number(patch.shapeDelta.toFixed(3))))
      : current.shapeDelta;

  return {
    ...doc,
    regions: {
      ...doc.regions,
      [regionId]: {
        ...current,
        ...patch,
        proportionalScale: nextScale,
        shapeDelta: nextShape,
      },
    },
    versionNumber: doc.versionNumber + 1,
    canUndo: true,
  };
}
