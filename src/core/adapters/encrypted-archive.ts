/**
 * TAVANAverse Beauty — Local AES-GCM Encrypted Archive (Zero-Server, 100% Private)
 *
 * v2 improvements:
 * - Stores AES-GCM CryptoKey as non-extractable (extractable: false) via IndexedDB
 *   structured clone instead of exporting raw key bytes into plain storage.
 * - Stores ciphertext directly as binary ArrayBuffer/Uint8Array (no JS number-array
 *   expansion that causes ~8× RAM overhead and crashes low-end Android WebViews).
 * - Separates lightweight metadata into a dedicated `meta` store so `list()` never
 *   loads encrypted photo blobs into RAM.
 * - Backward-compatible with legacy v1 records (raw key or number-array ciphertext).
 */
const ARCHIVE_DB = 'tavana_archive';
const ARCHIVE_DB_VERSION = 2;
const ARCHIVE_STORE = 'blobs';
const META_STORE = 'meta';
const KEY_STORE = 'keys';

export interface ArchiveRecordMeta {
  id: string;
  type: string;
  size: number;
  ts: number;
  iv: number[];
}

interface StoredKeyRecord {
  id: string;
  cryptoKey?: CryptoKey;
  key?: ArrayBuffer; // legacy v1 raw key (upgraded transparently on read)
}

interface StoredBlobRecord {
  id: string;
  iv: Uint8Array | number[];
  cipher: ArrayBuffer | Uint8Array | number[];
  type: string;
  size: number;
  ts: number;
}

function openArchiveDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(ARCHIVE_DB, ARCHIVE_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(ARCHIVE_STORE)) {
        db.createObjectStore(ARCHIVE_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(KEY_STORE)) {
        db.createObjectStore(KEY_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(META_STORE)) {
        db.createObjectStore(META_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function toBytes(input: ArrayBuffer | Uint8Array | number[]): Uint8Array<ArrayBuffer> {
  if (input instanceof Uint8Array) {
    return new Uint8Array(input);
  }
  if (input instanceof ArrayBuffer) {
    return new Uint8Array(input);
  }
  return new Uint8Array(input);
}

async function getOrCreateKey(): Promise<CryptoKey> {
  const db = await openArchiveDB();
  const existing = await new Promise<StoredKeyRecord | undefined>((res, rej) => {
    const r = db.transaction(KEY_STORE, 'readonly').objectStore(KEY_STORE).get('master');
    r.onsuccess = () => res(r.result as StoredKeyRecord | undefined);
    r.onerror = () => rej(r.error);
  });

  if (existing?.cryptoKey) {
    return existing.cryptoKey;
  }

  if (existing?.key) {
    // Legacy v1 raw key: re-import as non-extractable CryptoKey and overwrite stored record
    const upgradedKey = await crypto.subtle.importKey(
      'raw',
      existing.key,
      'AES-GCM',
      false,
      ['encrypt', 'decrypt'],
    );
    await new Promise<void>((res, rej) => {
      const tx = db.transaction(KEY_STORE, 'readwrite');
      tx.objectStore(KEY_STORE).put({ id: 'master', cryptoKey: upgradedKey });
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
    return upgradedKey;
  }

  // Generate non-extractable AES-GCM-256 key so raw key bytes cannot be exported
  const key = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
  await new Promise<void>((res, rej) => {
    const tx = db.transaction(KEY_STORE, 'readwrite');
    tx.objectStore(KEY_STORE).put({ id: 'master', cryptoKey: key });
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
  return key;
}

export const EncryptedArchive = {
  async save(id: string, blob: Blob): Promise<boolean> {
    const key = await getOrCreateKey();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cipherBuffer = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      await blob.arrayBuffer(),
    );
    const meta: ArchiveRecordMeta = {
      id,
      type: blob.type,
      size: blob.size,
      ts: Date.now(),
      iv: Array.from(iv),
    };
    const db = await openArchiveDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction([ARCHIVE_STORE, META_STORE], 'readwrite');
      tx.objectStore(ARCHIVE_STORE).put({
        id,
        iv,
        cipher: cipherBuffer,
        type: blob.type,
        size: blob.size,
        ts: meta.ts,
      });
      tx.objectStore(META_STORE).put(meta);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  },

  async load(id: string): Promise<Blob | null> {
    const db = await openArchiveDB();
    const rec = await new Promise<StoredBlobRecord | undefined>((res, rej) => {
      const r = db.transaction(ARCHIVE_STORE, 'readonly').objectStore(ARCHIVE_STORE).get(id);
      r.onsuccess = () => res(r.result as StoredBlobRecord | undefined);
      r.onerror = () => rej(r.error);
    });
    if (!rec) return null;
    const key = await getOrCreateKey();
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: toBytes(rec.iv) },
      key,
      toBytes(rec.cipher),
    );
    return new Blob([plain], { type: rec.type });
  },

  async remove(id: string): Promise<boolean> {
    const db = await openArchiveDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction([ARCHIVE_STORE, META_STORE], 'readwrite');
      tx.objectStore(ARCHIVE_STORE).delete(id);
      tx.objectStore(META_STORE).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  },

  /** Reads lightweight metadata only — never loads encrypted photo blobs into RAM. */
  async list(): Promise<ArchiveRecordMeta[]> {
    const db = await openArchiveDB();
    const metaRows = await new Promise<ArchiveRecordMeta[]>((res, rej) => {
      const r = db.transaction(META_STORE, 'readonly').objectStore(META_STORE).getAll();
      r.onsuccess = () => res((r.result as ArchiveRecordMeta[]) || []);
      r.onerror = () => rej(r.error);
    });

    if (metaRows.length > 0) {
      return metaRows.sort((a, b) => b.ts - a.ts);
    }

    // One-time cursor migration for legacy v1 records created before META_STORE existed
    return new Promise((resolve, reject) => {
      const migrated: ArchiveRecordMeta[] = [];
      const tx = db.transaction([ARCHIVE_STORE, META_STORE], 'readwrite');
      const blobStore = tx.objectStore(ARCHIVE_STORE);
      const metaStore = tx.objectStore(META_STORE);
      const cursorReq = blobStore.openCursor();
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (!cursor) return;
        const rec = cursor.value as StoredBlobRecord;
        const meta: ArchiveRecordMeta = {
          id: rec.id,
          type: rec.type,
          size: rec.size,
          ts: rec.ts,
          iv: Array.from(toBytes(rec.iv)),
        };
        metaStore.put(meta);
        migrated.push(meta);
        cursor.continue();
      };
      tx.oncomplete = () => resolve(migrated.sort((a, b) => b.ts - a.ts));
      tx.onerror = () => reject(tx.error);
    });
  },
};
