import { signal } from '@preact/signals';
import type { SessionSnapshot } from './session';
import { readDoc, writeDoc, type DocSpec } from './storage/doc';

/**
 * 路线图检查点：玩家每次到达一个段落起点时记下当时的完整进度。
 * 从路线图跳转时读回来，卡牌和剧情状态与上次经过时一致。
 */
export interface RoutePoint {
  at: number;
  snap: SessionSnapshot;
}

export const routeRevision = signal(0);

function validSnap(s: unknown): s is SessionSnapshot {
  if (!s || typeof s !== 'object') return false;
  const v = s as SessionSnapshot;
  return typeof v.story === 'string' && typeof v.storyHash === 'string' && !!v.inventory && !!v.visual && !!v.beat && Array.isArray(v.backlog);
}

const spec = (pid: string): DocSpec<Record<string, RoutePoint>> => ({
  key: `p:${pid}:route`,
  version: 1,
  normalize: (d) => {
    const out: Record<string, RoutePoint> = {};
    if (!d || typeof d !== 'object') return out;
    for (const [k, v] of Object.entries(d as Record<string, { at?: unknown; snap?: unknown }>)) {
      if (!v || typeof v.at !== 'number' || !validSnap(v.snap)) continue;
      out[k] = { at: v.at, snap: v.snap };
    }
    return out;
  },
});

export function readRoutePoint(pid: string, nodeId: string): RoutePoint | null {
  return readDoc(spec(pid))?.[nodeId] ?? null;
}

const returnSpec = (pid: string): DocSpec<RoutePoint> => ({
  key: `p:${pid}:route-return`, version: 1,
  normalize: (d) => {
    if (!d || !Number.isFinite(d.at) || !validSnap(d.snap)) throw new Error('invalid-return-point');
    return d;
  },
});

export function readRouteReturn(pid: string): RoutePoint | null {
  return readDoc(returnSpec(pid));
}

export function writeRouteReturn(pid: string, snap: SessionSnapshot): void {
  writeDoc(returnSpec(pid), { at: Date.now(), snap });
  routeRevision.value++;
}

export function writeRoutePoint(pid: string, nodeId: string, snap: SessionSnapshot): void {
  const all = readDoc(spec(pid)) ?? {};
  all[nodeId] = { at: Date.now(), snap };
  writeDoc(spec(pid), all);
  routeRevision.value++;
}
