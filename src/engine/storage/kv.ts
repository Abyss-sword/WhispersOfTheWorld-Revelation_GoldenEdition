/**
 * 键值存储后端。默认用 localStorage；将来打包成桌面版（Tauri）时换成文件后端即可，
 * 上层只依赖这个接口。
 */
export interface KVBackend {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
  keys(): string[];
  /** 异步后端可在此把缓冲写盘；localStorage 无需 */
  flush?(): Promise<void>;
}

export class QuotaError extends Error {
  constructor(public readonly key: string, cause?: unknown) {
    super(`存储空间不足，无法写入 ${key}`);
    this.cause = cause;
  }
}

export function isQuotaError(e: unknown): boolean {
  if (!(e instanceof DOMException)) return false;
  return e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22 || e.code === 1014;
}

export function localStorageBackend(storage: Storage = window.localStorage): KVBackend {
  return {
    get: (k) => storage.getItem(k),
    set: (k, v) => {
      try {
        storage.setItem(k, v);
      } catch (e) {
        if (isQuotaError(e)) throw new QuotaError(k, e);
        throw e;
      }
    },
    remove: (k) => storage.removeItem(k),
    keys: () => {
      const out: string[] = [];
      for (let i = 0; i < storage.length; i++) {
        const k = storage.key(i);
        if (k !== null) out.push(k);
      }
      return out;
    },
  };
}

export class MemoryBackend implements KVBackend {
  readonly map = new Map<string, string>();
  constructor(private readonly quota = Infinity) {}
  get(k: string) {
    return this.map.get(k) ?? null;
  }
  set(k: string, v: string) {
    const size = [...this.map].reduce((a, [kk, vv]) => a + (kk === k ? 0 : kk.length + vv.length), 0);
    if (size + k.length + v.length > this.quota) throw new QuotaError(k);
    this.map.set(k, v);
  }
  remove(k: string) {
    this.map.delete(k);
  }
  keys() {
    return [...this.map.keys()];
  }
}

let backend: KVBackend | null = null;

export function kv(): KVBackend {
  if (!backend) backend = typeof window !== 'undefined' && window.localStorage ? localStorageBackend() : new MemoryBackend();
  return backend;
}

export function setKVBackend(b: KVBackend): void {
  backend = b;
}

/** 本作所有键的统一前缀，与同源下其他应用/旧版数据隔离 */
export const NS = 'wotw:';
