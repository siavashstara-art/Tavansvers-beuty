import type { StorageZone } from '../types/privacy.ts';

export interface StorageObjectRef {
  zone: StorageZone;
  objectPath: string;
  metadataStripped: boolean;
  ownerUserId: string;
}

const ZONE_PREFIX: Record<StorageZone, string> = {
  'private-originals': 'private-originals/',
  'working-projects': 'working-projects/',
  'anonymized-exports': 'anonymized-exports/',
};

/**
 * Enforces hard architectural separation between original private media,
 * working project versions, and anonymized export files.
 */
export function buildIsolatedStoragePath(
  zone: StorageZone,
  ownerUserId: string,
  assetFileName: string,
): string {
  const safeOwner = ownerUserId.replace(/[^a-zA-Z0-9_-]/g, '');
  const safeFile = assetFileName.replace(/[^a-zA-Z0-9._-]/g, '_');

  if (!safeOwner) {
    throw new Error('INVALID_OWNER_ID');
  }
  if (!safeFile || safeFile.includes('..')) {
    throw new Error('INVALID_ASSET_FILENAME');
  }

  return `${ZONE_PREFIX[zone]}${safeOwner}/${safeFile}`;
}

export function assertStorageZoneIsolation(ref: StorageObjectRef): void {
  const expectedPrefix = ZONE_PREFIX[ref.zone];
  if (!ref.objectPath.startsWith(expectedPrefix)) {
    throw new Error(
      `STORAGE_ZONE_VIOLATION: Object "${ref.objectPath}" must reside under "${expectedPrefix}".`,
    );
  }
  if (ref.zone === 'anonymized-exports' && !ref.metadataStripped) {
    throw new Error(
      'METADATA_REMOVAL_REQUIRED: Anonymized exports must have metadata stripped before storage.',
    );
  }
  if (
    ref.zone === 'private-originals' &&
    ref.objectPath.includes('anonymized-exports/')
  ) {
    throw new Error('STORAGE_ZONE_VIOLATION: Private originals cannot mix with anonymized exports.');
  }
}
