import { kv, NS } from './kv';

/**
 * 带版本号与校验和的文档存储。
 * 落盘格式：{ v: 版本, sum: FNV-1a(JSON(data)), data }
 * - 校验和不符（被手改/写坏）→ 视为损坏，返回 null 并上报
 * - 版本落后 → 依次执行迁移函数
 */
interface Envelope {
  v: number;
  sum: string;
  data: unknown;
}

export function fnv1a(str: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export interface DocSpec<T> {
  /** 不含命名空间前缀的键 */
  key: string;
  version: number;
  /** migrations[n] 把 v=n 的数据升级到 v=n+1 */
  migrations?: Record<number, (data: any) => any>;
  /** 读出后的结构校验/补全；抛错视为损坏 */
  normalize?: (data: any) => T;
}

export type CorruptionReporter = (key: string, reason: string) => void;
let reportCorruption: CorruptionReporter = (key, reason) => console.warn(`[storage] ${key} 已损坏: ${reason}`);
export function onCorruption(fn: CorruptionReporter): void {
  reportCorruption = fn;
}

export function readDoc<T>(spec: DocSpec<T>): T | null {
  const raw = kv().get(NS + spec.key);
  if (raw === null) return null;
  try {
    const env = JSON.parse(raw) as Envelope;
    if (typeof env !== 'object' || env === null || typeof env.v !== 'number' || !('data' in env)) throw new Error('格式不符');
    const body = JSON.stringify(env.data);
    if (fnv1a(body) !== env.sum) throw new Error('校验和不符');
    let data = env.data;
    let v = env.v;
    if (v > spec.version) throw new Error(`版本 ${v} 高于当前程序支持的 ${spec.version}`);
    while (v < spec.version) {
      const m = spec.migrations?.[v];
      if (!m) throw new Error(`缺少 v${v}→v${v + 1} 的迁移`);
      data = m(data);
      v++;
    }
    return spec.normalize ? spec.normalize(data) : (data as T);
  } catch (e) {
    reportCorruption(spec.key, (e as Error).message);
    return null;
  }
}

export function writeDoc<T>(spec: DocSpec<T>, data: T): void {
  kv().set(NS + spec.key, encodeDoc(spec.version, data));
}

export function encodeDoc(version: number, data: unknown): string {
  const body = JSON.stringify(data);
  return `{"v":${version},"sum":"${fnv1a(body)}","data":${body}}`;
}

export function removeDoc(key: string): void {
  kv().remove(NS + key);
}

export function docKeys(prefix: string): string[] {
  const full = NS + prefix;
  return kv()
    .keys()
    .filter((k) => k.startsWith(full))
    .map((k) => k.slice(NS.length));
}

/** 文档占用的字节数（UTF-16 近似），用于存储空间展示 */
export function docSize(key: string): number {
  return (kv().get(NS + key)?.length ?? 0) * 2;
}
