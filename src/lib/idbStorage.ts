"use client";

const DB_NAME = "bored_arcade_db";
const DB_VERSION = 1;
const STORE_NAME = "kv_cache";

interface StoredRecord<T> {
  key: string;
  version: number;
  updatedAt: number;
  value: T;
}

const MEMORY_FALLBACK = new Map<string, StoredRecord<unknown>>();
let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "key" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  return dbPromise;
}

/**
 * Versioned IndexedDB get with corrupted-entry recovery and graceful in-memory fallback.
 */
export async function idbGet<T>(key: string, version = 1): Promise<T | null> {
  const mem = MEMORY_FALLBACK.get(key);
  if (mem && mem.version === version) {
    return mem.value as T;
  }

  const db = await openDb();
  if (!db) return null;

  return new Promise<T | null>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        const record = req.result as StoredRecord<T> | undefined;
        if (!record || record.version !== version) {
          resolve(null);
          return;
        }
        MEMORY_FALLBACK.set(key, record);
        resolve(record.value);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

/**
 * Versioned IndexedDB put with quota handling and graceful memory fallback.
 */
export async function idbSet<T>(key: string, value: T, version = 1): Promise<boolean> {
  const record: StoredRecord<T> = {
    key,
    version,
    updatedAt: Date.now(),
    value,
  };
  MEMORY_FALLBACK.set(key, record);

  const db = await openDb();
  if (!db) return false;

  return new Promise<boolean>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(record);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function idbDel(key: string): Promise<void> {
  MEMORY_FALLBACK.delete(key);
  const db = await openDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}
