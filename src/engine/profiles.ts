import { signal, computed } from '@preact/signals';
import { readDoc, writeDoc, removeDoc, docKeys, encodeDoc, type DocSpec } from './storage/doc';
import { NS } from './storage/kv';
import { writeBatch } from './storage/transaction';
import { unlockedCards } from '../data/cardUnlocks';
import type { VisualState } from './story/tags';

/**
 * 本地玩家档案：无密码，仅用于在同一设备上区分不同玩家的进度。
 * 档案级数据 = 成就、已读节点、经过的节点（卡牌图鉴解锁）、听过的曲目、总游玩时长。
 */
export interface Profile {
  id: string;
  name: string;
  createdAt: number;
  lastPlayedAt: number;
  /** 头像底色 0-7 */
  color: number;
}

interface ProfilesDoc {
  list: Profile[];
  activeId: string | null;
}

export interface ProfileData {
  /** 成就 id → 解锁时间 */
  achievements: Record<string, number>;
  /** 已读节点：场景 id → stitch 名列表 */
  read: Record<string, string[]>;
  /** 经过的节点 id（含迁移前的别名），用于卡牌图鉴 */
  visitedNodes: string[];
  visitedScenes: string[];
  /** 听过的曲目文件名，用于音乐鉴赏解锁 */
  heardTracks: string[];
  /** 看过的结局视频 */
  seenVideos: string[];
  /** 剧情里实际显示过的图，bg: 或 sprite: 加资源路径 */
  seenImages: string[];
  playtime: number;
}

export const MAX_PROFILE_NAME = 24;

const PROFILES: DocSpec<ProfilesDoc> = {
  key: 'profiles',
  version: 1,
  normalize: (d) => ({
    list: Array.isArray(d?.list) ? d.list.filter((p: any) => p && typeof p.id === 'string' && typeof p.name === 'string') : [],
    activeId: typeof d?.activeId === 'string' ? d.activeId : null,
  }),
};

const strArr = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

export function emptyProfileData(): ProfileData {
  return { achievements: {}, read: {}, visitedNodes: [], visitedScenes: [], heardTracks: [], seenVideos: [], seenImages: [], playtime: 0 };
}

const dataSpec = (pid: string): DocSpec<ProfileData> => ({
  key: `p:${pid}:data`,
  version: 1,
  normalize: (d) => {
    const e = emptyProfileData();
    if (!d || typeof d !== 'object') return e;
    const read: Record<string, string[]> = {};
    if (d.read && typeof d.read === 'object') for (const [k, v] of Object.entries(d.read)) read[k] = strArr(v);
    const ach: Record<string, number> = {};
    if (d.achievements && typeof d.achievements === 'object') {
      for (const [k, v] of Object.entries(d.achievements)) if (typeof v === 'number') ach[k] = v;
    }
    return {
      achievements: ach,
      read,
      visitedNodes: strArr(d.visitedNodes),
      visitedScenes: strArr(d.visitedScenes),
      heardTracks: strArr(d.heardTracks),
      seenVideos: strArr(d.seenVideos),
      seenImages: strArr(d.seenImages),
      playtime: typeof d.playtime === 'number' ? d.playtime : 0,
    };
  },
});

export const profiles = signal<Profile[]>([]);
export const activeProfileId = signal<string | null>(null);
export const activeProfile = computed(() => profiles.value.find((p) => p.id === activeProfileId.value) ?? null);

/**
 * 当前档案的进度数据。用 Set 保存以便 O(1) 查询；写盘时节流。
 */
export class ProfileStore {
  readonly id: string;
  private data: ProfileData;
  private readSets = new Map<string, Set<string>>();
  private visitedNodeSet: Set<string>;
  private visitedSceneSet: Set<string>;
  private heard: Set<string>;
  private seenImages: Set<string>;
  /** 调试器跳转期间不把路过的内容写成经历 */
  private suspended = false;
  private dirty = false;
  private timer: ReturnType<typeof setTimeout> | null = null;
  /** 成就/图鉴变化时递增，供界面订阅 */
  readonly revision = signal(0);

  constructor(id: string) {
    this.id = id;
    this.data = readDoc(dataSpec(id)) ?? emptyProfileData();
    const repaired = this.repairBulkUnlock();
    for (const [scene, list] of Object.entries(this.data.read)) this.readSets.set(scene, new Set(list));
    this.visitedNodeSet = new Set(this.data.visitedNodes);
    this.visitedSceneSet = new Set(this.data.visitedScenes);
    this.heard = new Set(this.data.heardTracks);
    this.seenImages = new Set(this.data.seenImages);
    if (repaired) {
      this.dirty = true;
      this.flush();
    }
  }

  /** 调试跳转时开启，避免把未游玩的内容写成解锁 */
  beginLens(): void {
    this.suspended = true;
  }

  endLens(): void {
    this.suspended = false;
  }

  hasAchievement(id: string): boolean {
    return id in this.data.achievements;
  }

  /** 返回 true 表示本次新解锁 */
  unlockAchievement(id: string): boolean {
    if (this.suspended || this.hasAchievement(id)) return false;
    this.data.achievements[id] = Date.now();
    this.touch(true);
    return true;
  }

  achievements(): Readonly<Record<string, number>> {
    return this.data.achievements;
  }

  setAchievements(ids: readonly string[]): void {
    const keep = new Set(ids);
    const times = Object.values(this.data.achievements);
    const bulk = times.length >= 8 && new Set(times).size === 1 ? times[0] : null;
    const crowded = times.length >= 18;
    const next: Record<string, number> = {};
    for (const [id, at] of Object.entries(this.data.achievements)) if (keep.has(id) || (id === 'infinite war' && !crowded && at !== bulk)) next[id] = at;
    if (Object.keys(this.data.achievements).every((id) => next[id] === this.data.achievements[id]) && Object.keys(next).length === Object.keys(this.data.achievements).length) return;
    this.data.achievements = next;
    this.touch(true);
  }

  isRead(sceneId: string, stitch: string): boolean {
    return this.readSets.get(sceneId)?.has(stitch) ?? false;
  }

  markRead(sceneId: string, stitch: string): void {
    if (this.suspended) return;
    let set = this.readSets.get(sceneId);
    if (!set) this.readSets.set(sceneId, (set = new Set()));
    if (set.has(stitch)) return;
    set.add(stitch);
    this.touch(false);
  }

  readCount(): number {
    let n = 0;
    for (const s of this.readSets.values()) n += s.size;
    return n;
  }

  /** 返回 true 表示有新卡牌进入图鉴 */
  visit(sceneId: string, nodeIds: string[]): boolean {
    if (this.suspended) return false;
    const before = this.visitedNodeSet.size + this.visitedSceneSet.size;
    this.visitedSceneSet.add(sceneId);
    for (const id of nodeIds) {
      this.visitedNodeSet.add(id);
      this.visitedNodeSet.add(`${sceneId}.${id}`);
    }
    const changed = this.visitedNodeSet.size + this.visitedSceneSet.size !== before;
    if (changed) this.touch(true);
    return changed;
  }

  visitedNodes(): ReadonlySet<string> {
    return this.visitedNodeSet;
  }

  /** 流程图用实际读过的句子，不用整包写入的节点 */
  experiencedNodes(): Set<string> {
    const out = new Set<string>();
    for (const [scene, set] of this.readSets) {
      for (const id of set) {
        out.add(id);
        out.add(`${scene}.${id}`);
      }
    }
    return out;
  }

  readRecord(): Record<string, string[]> {
    return Object.fromEntries([...this.readSets].map(([scene, set]) => [scene, [...set]]));
  }

  unlockedCards(): Set<string> {
    return unlockedCards(this.visitedNodeSet, this.visitedSceneSet);
  }

  hearTrack(file: string): void {
    if (this.suspended) return;
    const f = file.toLowerCase();
    if (this.heard.has(f)) return;
    this.heard.add(f);
    this.touch(true);
  }

  hasHeard(file: string): boolean {
    return this.heard.has(file.toLowerCase());
  }

  setHeardTracks(files: readonly string[]): void {
    const next = new Set(files.map((file) => file.toLowerCase()).filter(Boolean));
    if (next.size === this.heard.size && [...next].every((file) => this.heard.has(file))) return;
    this.heard = next;
    this.touch(true);
  }

  seeVideo(file: string): void {
    if (this.suspended || this.data.seenVideos.includes(file)) return;
    this.data.seenVideos.push(file);
    this.touch(true);
  }

  hasSeenVideo(file: string): boolean {
    return this.data.seenVideos.includes(file);
  }

  seeImage(key: string): void {
    if (this.suspended || this.seenImages.has(key)) return;
    this.seenImages.add(key);
    this.touch(true);
  }

  hasSeenImage(key: string): boolean {
    return this.seenImages.has(key);
  }

  /** 用读过的句子重算见过的画面，去掉沿路误记的图 */
  setSeenImages(keys: readonly string[]): void {
    const next = new Set(keys);
    if (next.size === this.seenImages.size && [...next].every((key) => this.seenImages.has(key))) return;
    this.seenImages = next;
    this.touch(true);
  }

  seeVisual(visual: VisualState): void {
    if (visual.bg) this.seeImage(`bg:${visual.bg}`);
    for (const file of Object.values(visual.sprites)) {
      if (file && file !== 'none' && file !== 'null') this.seeImage(`sprite:${file}`);
    }
  }

  addPlaytime(ms: number): void {
    this.data.playtime += ms;
    this.touch(false);
  }

  get playtime(): number {
    return this.data.playtime;
  }

  private touch(notify: boolean): void {
    this.dirty = true;
    if (notify) this.revision.value++;
    if (!this.timer) this.timer = setTimeout(() => this.flush(), 800);
  }

  flush(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    if (!this.dirty) return;
    this.dirty = false;
    this.data.read = Object.fromEntries([...this.readSets].map(([k, v]) => [k, [...v]]));
    this.data.visitedNodes = [...this.visitedNodeSet];
    this.data.visitedScenes = [...this.visitedSceneSet];
    this.data.heardTracks = [...this.heard];
    this.data.seenImages = [...this.seenImages];
    writeDoc(dataSpec(this.id), this.data);
  }

  /** 持久化失败后重新标脏，下一次成功保存会把档案再写一遍。 */
  markDirty(): void {
    this.dirty = true;
  }

  /** 旧的一键解锁把成就、曲目和全部节点写成同一批。只收回这一批，留下真正读过的句子。 */
  private repairBulkUnlock(): boolean {
    const times = Object.values(this.data.achievements);
    const readCount = Object.values(this.data.read).reduce((n, list) => n + list.length, 0);
    const bulk = times.length >= 8 && new Set(times).size === 1 && this.data.visitedNodes.length >= readCount + 100;
    if (!bulk) return false;
    const keep = new Set<string>();
    for (const [scene, stitches] of Object.entries(this.data.read)) {
      for (const id of stitches) {
        keep.add(id);
        keep.add(`${scene}.${id}`);
      }
    }
    this.data.achievements = {};
    this.data.heardTracks = [];
    this.data.seenVideos = [];
    this.data.visitedNodes = this.data.visitedNodes.filter((id) => keep.has(id));
    this.data.visitedScenes = this.data.visitedScenes.filter((scene) => (this.data.read[scene]?.length ?? 0) > 0);
    return true;
  }
}

let store: ProfileStore | null = null;

export function initProfiles(): void {
  const doc = readDoc(PROFILES) ?? { list: [], activeId: null };
  profiles.value = doc.list;
  activeProfileId.value = doc.list.some((p) => p.id === doc.activeId) ? doc.activeId : null;
}

function persist(): void {
  writeDoc(PROFILES, { list: profiles.value, activeId: activeProfileId.value });
}

/** 当前档案的进度存储；没有选中档案时返回 null */
export function profileStore(): ProfileStore | null {
  const id = activeProfileId.value;
  if (!id) return null;
  if (!store || store.id !== id) {
    store?.flush();
    store = new ProfileStore(id);
  }
  return store;
}

export function createProfile(name: string): Profile {
  const clean = name.trim().slice(0, MAX_PROFILE_NAME);
  if (!clean) throw new Error('empty-name');
  if (profiles.value.some((p) => p.name.toLowerCase() === clean.toLowerCase())) throw new Error('duplicate-name');
  const now = Date.now();
  const p: Profile = { id: `${now.toString(36)}${Math.random().toString(36).slice(2, 6)}`, name: clean, createdAt: now, lastPlayedAt: now, color: profiles.value.length % 8 };
  profiles.value = [...profiles.value, p];
  activeProfileId.value = p.id;
  persist();
  return p;
}

/** Import into a new profile; publish the profile only after every document was saved. */
export function restoreProfile(name: string, documents: Record<string, string>): Profile {
  profileStore()?.flush();
  const base = name.trim().slice(0, 18) || 'Player';
  let clean = base;
  for (let i = 2; profiles.value.some((p) => p.name.toLowerCase() === clean.toLowerCase()); i++) clean = `${base} (${i})`;
  const now = Date.now();
  const p: Profile = { id: crypto.randomUUID(), name: clean, createdAt: now, lastPlayedAt: now, color: profiles.value.length % 8 };
  const list = [...profiles.value, p];
  const changes = Object.fromEntries(Object.entries(documents).map(([suffix, raw]) => [`${NS}p:${p.id}:${suffix}`, raw]));
  changes[NS + PROFILES.key] = encodeDoc(PROFILES.version, { list, activeId: p.id });
  writeBatch(changes);
  profiles.value = list;
  activeProfileId.value = p.id;
  return p;
}

export function selectProfile(id: string): void {
  if (!profiles.value.some((p) => p.id === id)) return;
  activeProfileId.value = id;
  profiles.value = profiles.value.map((p) => (p.id === id ? { ...p, lastPlayedAt: Date.now() } : p));
  persist();
}

export function renameProfile(id: string, name: string): void {
  const clean = name.trim().slice(0, MAX_PROFILE_NAME);
  if (!clean) throw new Error('empty-name');
  if (profiles.value.some((p) => p.id !== id && p.name.toLowerCase() === clean.toLowerCase())) throw new Error('duplicate-name');
  profiles.value = profiles.value.map((p) => (p.id === id ? { ...p, name: clean } : p));
  persist();
}

/** 删除档案及其全部存档、进度 */
export function deleteProfile(id: string): void {
  for (const k of docKeys(`p:${id}:`)) removeDoc(k);
  if (store?.id === id) store = null;
  profiles.value = profiles.value.filter((p) => p.id !== id);
  if (activeProfileId.value === id) activeProfileId.value = null;
  persist();
}

export function signOut(): void {
  store?.flush();
  activeProfileId.value = null;
  persist();
}
