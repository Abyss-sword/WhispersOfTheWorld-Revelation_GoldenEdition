import { signal } from '@preact/signals';
import { GameSession, type SessionSnapshot } from '../engine/session';
import { profileStore, activeProfileId } from '../engine/profiles';
import { writeSave, readSave, listSaves, latestSave, nextAutoSlot, deleteSave as removeSave, QUICK_SLOT, type SaveMeta } from '../engine/saves';
import { QuotaError, kv } from '../engine/storage/kv';
import { writeRoutePoint, readRoutePoint, writeRouteReturn, readRouteReturn } from '../engine/route-checkpoints';
import { settings } from '../engine/settings';
import { bindBattleInventory } from '../engine/battles';
import { displaySpeaker } from '../engine/story/tags';
import { ACHIEVEMENT_BY_ID } from '../data/achievements';
import { CARD_TEMPLATES } from '../minigames/card_game/data/CardData';
import { audio } from '../engine/audio';
import { bgUrl, spriteUrl, preloadImage } from '../engine/assets';
import { captureThumbnail } from './thumbnail';
import { toast } from './toast';
import { t, lang } from './i18n';
import { navigate } from './router';

const routeHeads = import('../story/route-heads').then((module) => module.ROUTE_HEADS);

/** 当前进行中的一局；null 表示不在游戏中 */
export const session = signal<GameSession | null>(null);
/** 存档列表变化时递增，存档界面据此刷新 */
export const savesRevision = signal(0);
export const storyLoading = signal(false);

const SAVED_BACKLOG = 120;

let storyPromise: Promise<string> | null = null;
let sceneAssets: Record<string, { bg: string[]; sprite: string[] }> = {};

/** 剧本 JSON 约 0.5 MB，按需加载，标题画面不必等它 */
export function loadStory(): Promise<string> {
  storyPromise ??= import('../story/ink/main.ink').then((m) => {
    sceneAssets = m.assets;
    return m.default as string;
  });
  return storyPromise;
}

/** 进入新场景时空闲预取该场景的背景与立绘 */
export function preloadScene(sceneId: string | null): void {
  const a = sceneId ? sceneAssets[sceneId] : undefined;
  if (!a) return;
  const idle = (window as any).requestIdleCallback ?? ((f: () => void) => setTimeout(f, 300));
  idle(() => {
    for (const bg of a.bg) preloadImage(bgUrl(bg));
    for (const sp of a.sprite) preloadImage(spriteUrl(sp));
  });
}

export const cardName = (id: string) => CARD_TEMPLATES[id]?.name ?? id;
export function achievementName(id: string): string {
  const a = ACHIEVEMENT_BY_ID.get(id);
  if (!a) return id;
  return lang() === 'en' && a.enName ? a.enName : a.name;
}

/**
 * 同一句剧情里一次获得多张新卡（如初始卡组）时合并成一条提示；
 * 图鉴解锁通常与得卡同时发生，只有单独发生时才提示
 */
let newCards: string[] = [];
let libraryChanged = false;
let flushQueued = false;
function queueCardToast(): void {
  if (flushQueued) return;
  flushQueued = true;
  queueMicrotask(() => {
    const names = newCards.map(cardName);
    const library = libraryChanged;
    newCards = [];
    libraryChanged = false;
    flushQueued = false;
    if (names.length) {
      toast(names.length === 1 ? t('toast.cardNew', { name: names[0] }) : t('toast.cardsNew', { names: names.join(lang() === 'zh' ? '、' : ', ') }), 'card', 4200);
    } else if (library) {
      toast(t('toast.library'), 'card');
    }
  });
}
function announceNewCard(id: string): void {
  newCards.push(id);
  queueCardToast();
}
function announceLibrary(): void {
  libraryChanged = true;
  queueCardToast();
}

function createSession(json: string): GameSession {
  const profile = profileStore();
  if (!profile) throw new Error('no-profile');
  const s = new GameSession(json, profile, {
    achievement: (id) => {
      toast(t('toast.achievement', { name: achievementName(id) }), 'achievement', 4500);
      audio.playSfx('card_play', 'ui');
    },
    cardGained: (id, n, first) => (first ? announceNewCard(id) : toast(t('toast.cardGained', { name: cardName(id), n }), 'card')),
    cardLost: (id, n) => toast(t('toast.cardLost', { name: cardName(id), n }), 'info'),
    autosave: (note) => queueMicrotask(() => { if (session.value === s) void autosave(note); }),
    libraryUnlocked: announceLibrary,
    checkpoint: (nodeId, snap) => {
      const pid = activeProfileId.value;
      if (!pid) return;
      const saved = { ...snap, backlog: snap.backlog.slice(-20) };
      void routeHeads.then((heads) => {
        if (activeProfileId.value !== pid || !heads.has(nodeId)) return;
        try {
          writeRoutePoint(pid, nodeId, saved);
        } catch (e) {
          if (!(e instanceof QuotaError)) console.warn(e);
        }
      });
    },
  });
  bindBattleInventory(() => s.inventory.value);
  return s;
}

async function begin(run: (s: GameSession) => void): Promise<GameSession | null> {
  storyLoading.value = true;
  try {
    const json = await loadStory();
    const s = createSession(json);
    run(s);
    session.value = s;
    navigate('game', { replace: true });
    return s;
  } finally {
    storyLoading.value = false;
  }
}

export function newGame(path?: string): Promise<GameSession | null> {
  return begin((s) => s.start(path));
}

export async function loadSlot(slot: string): Promise<boolean> {
  const pid = activeProfileId.value;
  const snap = pid ? readSave(pid, slot) : null;
  if (!snap) return false;
  await begin((s) => {
    s.load(snap);
    if (snap.storyHash !== s.storyHash) toast(t('toast.storyChanged'), 'warn', 5000);
  });
  return true;
}

export function latest(): SaveMeta | null {
  const pid = activeProfileId.value;
  return pid ? latestSave(listSaves(pid)) : null;
}

export function continueGame(): Promise<boolean> {
  const m = latest();
  return m ? loadSlot(m.slot) : Promise.resolve(false);
}

/** Preserve a separate return point before replacing the current run. */
export function recallRoute(nodeId: string): Promise<GameSession | null> {
  const pid = activeProfileId.value;
  const saved = pid ? readRoutePoint(pid, nodeId) : null;
  if (!pid || (!saved && !settings.value.debug)) return Promise.resolve(null);
  const current = session.value;
  const last = latest();
  const returnSnap = current ? snapshotForSave(current) : last ? readSave(pid, last.slot) : null;
  return begin((s) => {
    if (returnSnap) writeRouteReturn(pid, returnSnap);
    if (saved) s.load(saved.snap);
    else s.start(nodeId);
  });
}

export function restoreRouteReturn(): Promise<GameSession | null> {
  const pid = activeProfileId.value;
  const point = pid ? readRouteReturn(pid) : null;
  return point ? begin((s) => s.load(point.snap)) : Promise.resolve(null);
}

function metaFor(s: GameSession, slot: string, note?: string | null): SaveMeta {
  const b = s.beat.value;
  const v = s.visual.value;
  return {
    slot,
    savedAt: Date.now(),
    sceneId: v.sceneId,
    sceneTitle: v.sceneTitle,
    speaker: displaySpeaker(v.speaker),
    text: b.kind === 'line' || b.kind === 'video' || b.kind === 'game' ? b.text.slice(0, 80) : '',
    playtime: s.playtime,
    note: note ?? undefined,
    storyHash: s.storyHash,
  };
}

function snapshotForSave(s: GameSession): SessionSnapshot {
  const snap = s.snapshot();
  return { ...snap, backlog: snap.backlog.slice(-SAVED_BACKLOG) };
}

/** 写存档；成功返回 true。存储已满时提示玩家 */
export async function saveTo(slot: string | null, note?: string | null, { silent = false } = {}): Promise<boolean> {
  const s = session.value;
  const pid = activeProfileId.value;
  if (!s || !pid) return false;
  const snap = snapshotForSave(s);
  const meta = metaFor(s, slot ?? '', note);
  meta.thumb = await captureThumbnail(s.visual.value, s.beat.value).catch(() => undefined);
  if (session.value !== s || activeProfileId.value !== pid) return false;
  meta.slot = slot ?? nextAutoSlot(listSaves(pid));
  try {
    writeSave(pid, meta, snap);
    s.profile.flush();
    await kv().flush?.();
  } catch (e) {
    s.profile.markDirty();
    if (e instanceof QuotaError) {
      toast(t('toast.quota'), 'error');
      return false;
    }
    throw e;
  }
  savesRevision.value++;
  if (!silent) toast(slot === QUICK_SLOT ? t('toast.quickSaved') : t('toast.saved'), 'success');
  return true;
}

export function quickSave(): Promise<boolean> {
  return saveTo(QUICK_SLOT);
}

export async function quickLoad(): Promise<boolean> {
  const ok = await loadSlot(QUICK_SLOT);
  if (!ok) toast(t('toast.noQuickSave'), 'warn');
  return ok;
}

export async function autosave(note: string | null): Promise<boolean> {
  const ok = await saveTo(null, note, { silent: true });
  if (ok) toast(t('toast.autoSaved'), 'info', 1800);
  return ok;
}

export function deleteSave(slot: string): void {
  const pid = activeProfileId.value;
  if (!pid) return;
  removeSave(pid, slot);
  savesRevision.value++;
}

/** 出错时尽力保存到自动存档位，不抛异常 */
export function emergencySave(): boolean {
  try {
    const s = session.value;
    const pid = activeProfileId.value;
    if (!s || !pid) return false;
    writeSave(pid, metaFor(s, nextAutoSlot(listSaves(pid)), 'Emergency'), snapshotForSave(s));
    s.profile.flush();
    return true;
  } catch {
    return false;
  }
}

export function endSession(): void {
  session.value?.profile.flush();
  session.value = null;
}
