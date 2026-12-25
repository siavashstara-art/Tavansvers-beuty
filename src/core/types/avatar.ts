export type AvatarCategory = 'female' | 'male';

export type AvatarStylePreset =
  | 'gaming'
  | 'fashion'
  | 'fantasy'
  | 'everyday'
  | 'formal';

export interface AvatarComponentRef {
  componentId: string;
  slot:
    | 'face'
    | 'body'
    | 'skin'
    | 'hair'
    | 'eyebrows'
    | 'eyes'
    | 'nose'
    | 'lips'
    | 'outfit'
    | 'accessory';
  variantId: string;
  publishedToUsers: boolean;
}

export interface InternalAvatarBaseModel {
  modelId: string;
  category: AvatarCategory;
  label: string;
  isFictionalAdult: true;
  privateLibraryId: string;
  compatibleComponents: readonly AvatarComponentRef[];
  publishedToUsers: boolean;
}

export interface AvatarDNA {
  dnaId: string;
  ownerUserId: string;
  baseModelId: string;
  isFictionalAdult: true;
  identityLocked: boolean;
  stylePreset: AvatarStylePreset;
  skinToneId: string;
  hairId: string;
  hairColorId: string;
  facialFeatures: {
    eyesId: string;
    eyebrowsId: string;
    noseId: string;
    lipsId: string;
  };
  bodyProportions: Record<string, number>;
  outfitIds: readonly string[];
  accessoryIds: readonly string[];
  savedLooks: readonly { lookId: string; name: string; stylePreset: AvatarStylePreset }[];
  schemaVersion: number;
}
