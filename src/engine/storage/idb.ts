import { kv, localStorageBackend, setKVBackend, type KVBackend, QuotaError, isQuotaError } from './kv';

const DB_NAME = 'wotw';
const STORE = 'kv';

/** 同步读写走内存，变更再写入 IndexedDB。界面不需要等待每次存档。 */
export function cachingBackend(
  cache: Map<string, string>,
  persist: (key: string, value: string | null, previous: string | null) => void,
): KVBackend {
  return {
    get: (key) => cache.get(key) ?? null,
    set: (key, value) => {
      const previous = cache.has(key) ? cache.get(key)! : null;
      cache.set(key, value);
      persist(key, value, previous);
    },
    remove: (key) => {
      const previous = cache.has(key) ? cache.get(key)! : null;
      cache.delete(key);
      persist(key, null, previous);
    },
    keys: () => [...cache.keys()],
  };
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function readAll(db: IDBDatabase): Promise<Map<string, string>> {
  return new Promise((resolve, reject) => {
    const out = new Map<string, string>();
    const req = db.transaction(STORE, 'readonly').objectStore(STORE).openCursor();
    req.onsuccess = () => {
      const cursor = req.result;
      if (!cursor) {
        resolve(out);
        return;
      }
      if (typeof cursor.key === 'string' && typeof cursor.value === 'string') out.set(cursor.key, cursor.value);
      cursor.continue();
    };
    req.onerror = () => reject(req.error);
  });
}

function writeAll(db: IDBDatabase, entries: Iterable<[string, string | null]>): Promise<void> {
  const rows = [...entries];
  if (!rows.length) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    for (const [key, value] of rows) {
      if (value === null) store.delete(key);
      else store.put(value, key);
    }
    const fail = () => reject(asQuota(tx.error, rows[0][0]));
    tx.oncomplete = () => resolve();
    tx.onerror = fail;
    tx.onabort = fail;
  });
}

function asQuota(error: unknown, key: string): Error {
  if (error instanceof QuotaError) return error;
  if (isQuotaError(error)) return new QuotaError(key, error);
  return error instanceof Error ? error : new Error(String(error));
}

export type CachedWrite = [value: string | null, previous: string | null];

/** 整批写入失败时把内存退回这一批之前的值。 */
export function restoreCached(cache: Map<string, string>, batch: Iterable<[string, CachedWrite]>): void {
  for (const [key, [, previous]] of batch) {
    if (previous == null) cache.delete(key);
    else cache.set(key, previous);
  }
}

/** 把 localStorage 里本作的键复制进空的 IndexedDB。库里已有数据时不再覆盖。 */
export function localEntries(storage: Storage): [string, string][] {
  const out: [string, string][] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (!key?.startsWith('wotw:')) continue;
    const value = storage.getItem(key);
    if (value !== null) out.push([key, value]);
  }
  return out;
}

export async function installPersistentStore(storage: Storage = window.localStorage): Promise<void> {
  if (typeof indexedDB === 'undefined') {
    setKVBackend(localStorageBackend(storage));
    return;
  }
  const db = await openDb();
  const cache = await readAll(db);
  if (cache.size === 0) {
    for (const [key, value] of localEntries(storage)) cache.set(key, value);
    await writeAll(db, cache);
  }
  for (const [key] of localEntries(storage)) storage.removeItem(key);

  const pending = new Map<string, CachedWrite>();
  let chain = Promise.resolve();
  let timer = 0;
  const remember = (key: string, value: string | null, previous: string | null) => {
    const row = pending.get(key);
    pending.set(key, [value, row ? row[1] : previous]);
  };
  const flush = () => {
    clearTimeout(timer);
    timer = 0;
    const batch = [...pending];
    pending.clear();
    if (!batch.length) return chain;
    const run = chain.then(() => writeAll(db, batch.map(([key, row]) => [key, row[0]]))).catch((error: unknown) => {
      restoreCached(cache, batch);
      console.warn(error);
      throw error;
    });
    chain = run.catch(() => undefined);
    return run;
  };
  const later = () => void flush().catch(() => undefined);
  setKVBackend(cachingBackend(cache, (key, value, previous) => {
    remember(key, value, previous);
    clearTimeout(timer);
    timer = setTimeout(later, 40) as unknown as number;
  }));
  kv().flush = flush;
  window.addEventListener('pagehide', later);
}
