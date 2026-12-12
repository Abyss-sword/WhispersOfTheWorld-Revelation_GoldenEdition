import { readDoc, writeDoc, removeDoc, docSize, encodeDoc, type DocSpec } from './storage/doc';
import { NS } from './storage/kv';
import { writeBatch } from './storage/transaction';
import type { SessionSnapshot } from './session';

export const MANUAL_SLOTS = 30;
export const AUTO_SLOTS = 10;
export const SLOTS_PER_PAGE = 6;
export const QUICK_SLOT = 'q';

export type SlotKind = 'manual' | 'auto' | 'quick';

export const manualSlot = (i: number) => `m${i}`;
export const autoSlot = (i: number) => `a${i}`;

export function slotKind(slot: string): SlotKind {
  return slot === QUICK_SLOT ? 'quick' : slot.startsWith('a') ? 'auto' : 'manual';
}

export interface SaveMeta {
  slot: string;
  savedAt: number;
  sceneId: string | null;
  sceneTitle: string | null;
  speaker: string | null;
  text: string;
  playtime: number;
  /** 截图（JPEG data URL） */
  thumb?: string;
  /** 自动存档的说明（关键节点描述） */
  note?: string;
  storyHash: string;
}

type SaveIndex = Record<string, SaveMeta>;

const indexSpec = (pid: string): DocSpec<SaveIndex> => ({
  key: `p:${pid}:saves`,
  version: 1,
  normalize: (d) => (d && typeof d === 'object' ? d : {}),
});

const slotSpec = (pid: string, slot: string): DocSpec<SessionSnapshot> => ({
  key: `p:${pid}:save:${slot}`,
  version: 1,
});

export function listSaves(pid: string): SaveIndex {
  return readDoc(indexSpec(pid)) ?? {};
}

/** 写入存档；配额不足时抛出 QuotaError（调用方提示玩家） */
export function writeSave(pid: string, meta: SaveMeta, snapshot: SessionSnapshot): void {
  const slot = slotSpec(pid, meta.slot);
  const indexDoc = indexSpec(pid);
  const index = listSaves(pid);
  index[meta.slot] = meta;
  writeBatch({
    [NS + slot.key]: encodeDoc(slot.version, snapshot),
    [NS + indexDoc.key]: encodeDoc(indexDoc.version, index),
  });
}

export function readSave(pid: string, slot: string): SessionSnapshot | null {
  return readDoc(slotSpec(pid, slot));
}

export function deleteSave(pid: string, slot: string): void {
  removeDoc(slotSpec(pid, slot).key);
  const index = listSaves(pid);
  delete index[slot];
  writeDoc(indexSpec(pid), index);
}

export function renameSave(pid: string, slot: string, note: string): void {
  const index = listSaves(pid);
  if (!index[slot]) return;
  index[slot] = { ...index[slot], note: note.trim().slice(0, 40) || undefined };
  writeDoc(indexSpec(pid), index);
}

/** 下一个自动存档位：先找空位，否则覆盖最旧的 */
export function nextAutoSlot(index: SaveIndex): string {
  let oldest: SaveMeta | null = null;
  for (let i = 1; i <= AUTO_SLOTS; i++) {
    const m = index[autoSlot(i)];
    if (!m) return autoSlot(i);
    if (!oldest || m.savedAt < oldest.savedAt) oldest = m;
  }
  return oldest!.slot;
}

export function latestSave(index: SaveIndex): SaveMeta | null {
  let best: SaveMeta | null = null;
  for (const m of Object.values(index)) if (!best || m.savedAt > best.savedAt) best = m;
  return best;
}

export function savesBytes(pid: string): number {
  const index = listSaves(pid);
  return docSize(indexSpec(pid).key) + Object.keys(index).reduce((a, s) => a + docSize(slotSpec(pid, s).key), 0);
}

// ───── 导出 / 导入（跨浏览器、跨端口搬运存档） ─────

export interface SaveBundle {
  format: 'wotw-saves';
  version: 1;
  exportedAt: number;
  saves: { meta: SaveMeta; snapshot: SessionSnapshot }[];
}

export function exportSaves(pid: string): SaveBundle {
  const index = listSaves(pid);
  const saves = Object.values(index)
    .map((meta) => ({ meta, snapshot: readSave(pid, meta.slot) }))
    .filter((x): x is { meta: SaveMeta; snapshot: SessionSnapshot } => x.snapshot !== null);
  return { format: 'wotw-saves', version: 1, exportedAt: Date.now(), saves };
}

/** 导入会覆盖同名存档位；返回导入数量 */
export function importSaves(pid: string, bundle: unknown): number {
  const b = bundle as SaveBundle;
  if (!b || b.format !== 'wotw-saves' || !Array.isArray(b.saves)) throw new Error('invalid-bundle');
  let n = 0;
  for (const s of b.saves) {
    if (!s?.meta?.slot || !s.snapshot || typeof s.snapshot.story !== 'string') continue;
    writeSave(pid, s.meta, s.snapshot);
    n++;
  }
  return n;
}
