/**
 * TAVANAverse Beauty — Local AES-GCM Encrypted Archive (Zero-Server, 100% Private)
 */
const ARCHIVE_DB = "tavana_archive";
const ARCHIVE_STORE = "blobs";
const KEY_STORE = "keys";

export interface ArchiveRecordMeta {
  id: string;
  type: string;
  size: number;
  ts: number;
  iv: number[];
}

function openArchiveDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(ARCHIVE_DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(ARCHIVE_STORE))
        db.createObjectStore(ARCHIVE_STORE, { keyPath: "id" });
      if (!db.objectStoreNames.contains(KEY_STORE))
        db.createObjectStore(KEY_STORE, { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function getOrCreateKey(): Promise<CryptoKey> {
  const db = await openArchiveDB();
  const existing = await new Promise<any>((res, rej) => {
    const r = db.transaction(KEY_STORE, "readonly")
              .objectStore(KEY_STORE).get("master");
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  if (existing) {
    return await crypto.subtle.importKey(
      "raw", existing.key, "AES-GCM", false, ["encrypt", "decrypt"]
    );
  }
  const key = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]
  );
  const raw = await crypto.subtle.exportKey("raw", key);
  await new Promise<void>((res, rej) => {
    const tx = db.transaction(KEY_STORE, "readwrite");
    tx.objectStore(KEY_STORE).put({ id: "master", key: raw });
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
  return key;
}

export const EncryptedArchive = {
  async save(id: string, blob: Blob): Promise<boolean> {
    const key = await getOrCreateKey();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cipher = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv }, key, await blob.arrayBuffer()
    );
    const db = await openArchiveDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(ARCHIVE_STORE, "readwrite");
      tx.objectStore(ARCHIVE_STORE).put({
        id, iv: [...iv], cipher: [...new Uint8Array(cipher)],
        type: blob.type, size: blob.size, ts: Date.now()
      });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  },

  async load(id: string): Promise<Blob | null> {
    const db = await openArchiveDB();
    const rec = await new Promise<any>((res, rej) => {
      const r = db.transaction(ARCHIVE_STORE, "readonly")
                .objectStore(ARCHIVE_STORE).get(id);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    if (!rec) return null;
    const key = await getOrCreateKey();
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: new Uint8Array(rec.iv) },
      key, new Uint8Array(rec.cipher)
    );
    return new Blob([plain], { type: rec.type });
  },

  async remove(id: string): Promise<boolean> {
    const db = await openArchiveDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(ARCHIVE_STORE, "readwrite");
      tx.objectStore(ARCHIVE_STORE).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  },

  async list(): Promise<ArchiveRecordMeta[]> {
    const db = await openArchiveDB();
    return new Promise((resolve, reject) => {
      const r = db.transaction(ARCHIVE_STORE, "readonly")
                .objectStore(ARCHIVE_STORE).getAll();
      r.onsuccess = () => resolve((r.result || []).map(({ cipher: _c, ...rest }: any) => rest));
      r.onerror = () => reject(r.error);
    });
  }
};
