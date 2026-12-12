import { signal, batch } from '@preact/signals';
import { StoryEngine, visualAfter, type Beat, type GameResult, type StoryHost } from './story/StoryEngine';
import { EMPTY_VISUAL, displaySpeaker, type VisualState } from './story/tags';
import type { ProfileStore } from './profiles';
import { fnv1a } from './storage/doc';

export const FIRST_SCENE = 'chapter_0_scene_0';
const HISTORY_LIMIT = 120;
const BACKLOG_LIMIT = 300;

export interface BacklogEntry {
  kind: 'line' | 'choice';
  sceneId: string | null;
  id?: string;
  speaker: string | null;
  text: string;
}

/** 可序列化的完整会话状态：既用于存档，也用于回退栈 */
export interface SessionSnapshot {
  endingId?: string | null;
  story: string;
  storyHash: string;
  inventory: Record<string, number>;
  visual: VisualState;
  beat: Beat;
  backlog: BacklogEntry[];
  playtime: number;
}

export interface SessionEvents {
  achievement?(id: string): void;
  cardGained?(id: string, n: number, first: boolean): void;
  cardLost?(id: string, n: number): void;
  autosave?(note: string | null): void;
  libraryUnlocked?(): void;
  /** 到达一句时回调。路线图只把段落起点落盘，这里每句都会通知 */
  checkpoint?(nodeId: string, snap: SessionSnapshot): void;
}

/**
 * 一局游戏的状态机：推进剧情、处理选项与小游戏结果、维护背包、回退栈与回看记录。
 * 与界面无关；界面通过 signals 订阅。
 */
export class GameSession {
  endingId: string | null = null;
  readonly engine: StoryEngine;
  readonly storyHash: string;
  readonly beat = signal<Beat>({ kind: 'end' });
  readonly visual = signal<VisualState>(EMPTY_VISUAL);
  readonly inventory = signal<Record<string, number>>({});
  readonly backlog = signal<BacklogEntry[]>([]);
  /** 当前这句在显示之前是否已读过（供「只快进已读」判断） */
  readonly wasRead = signal(false);
  readonly canRollback = signal(false);
  playtime = 0;
  private history: SessionSnapshot[] = [];

  constructor(
    storyJson: string,
    readonly profile: ProfileStore,
    private readonly events: SessionEvents = {},
  ) {
    this.storyHash = fnv1a(storyJson);
    const host: StoryHost = {
      hasCard: (id) => (this.inventory.value[id] ?? 0) > 0,
      cardCount: (id) => this.inventory.value[id] ?? 0,
      addCard: (id, n) => this.addCard(id, n),
      removeCard: (id, n) => this.removeCard(id, n),
      hasAchievement: (id) => this.profile.hasAchievement(id),
      unlockAchievement: (id) => {
        if (/^ending_[1-8]$/.test(id)) this.endingId = id;
        if (this.profile.unlockAchievement(id)) this.events.achievement?.(id);
      },
    };
    this.engine = new StoryEngine(storyJson, host);
  }

  // ───── 背包 ─────

  addCard(id: string, n = 1): void {
    if (n <= 0) return;
    const cur = this.inventory.value[id] ?? 0;
    this.inventory.value = { ...this.inventory.value, [id]: cur + n };
    this.events.cardGained?.(id, n, cur === 0);
  }

  removeCard(id: string, n = 1): void {
    const cur = this.inventory.value[id] ?? 0;
    if (cur <= 0) return;
    const next = { ...this.inventory.value };
    if (n >= cur) delete next[id];
    else next[id] = cur - n;
    this.inventory.value = next;
    this.events.cardLost?.(id, Math.min(n, cur));
  }

  // ───── 推进 ─────

  /** 从头开始（或从指定场景/节点开始，调试用） */
  start(path: string = FIRST_SCENE): Beat {
    this.endingId = null;
    this.history = [];
    batch(() => {
      this.visual.value = EMPTY_VISUAL;
      this.backlog.value = [];
      this.canRollback.value = false;
    });
    this.engine.goTo(path);
    if (path.includes('.')) {
      const scene = path.split('.')[0];
      this.visual.value = { ...EMPTY_VISUAL, sprites: { ...EMPTY_VISUAL.sprites }, sceneId: scene, sceneTitle: this.engine.sceneTags(scene).sceneTitle ?? null };
    }
    return this.produce();
  }

  /** 推进到下一拍（台词无选项时、视频播放完时） */
  advance(): Beat {
    const b = this.beat.value;
    if (b.kind === 'line' && b.choices.length) throw new Error('当前需要先做选择');
    if (b.kind === 'game') throw new Error('小游戏需用 finishBattle 推进');
    if (b.kind === 'end' || b.kind === 'exit') return b;
    this.pushHistory();
    return this.produce();
  }

  choose(index: number): Beat {
    const b = this.beat.value;
    if (b.kind !== 'line') throw new Error('当前没有选项');
    const choice = b.choices.find((c) => c.index === index);
    if (!choice) throw new Error(`无效选项 ${index}`);
    this.pushHistory();
    this.appendBacklog({ kind: 'choice', sceneId: this.visual.value.sceneId, id: b.meta.id, speaker: null, text: choice.text });
    this.engine.choose(index);
    return this.produce();
  }

  finishBattle(result: GameResult): Beat {
    if (this.beat.value.kind !== 'game') throw new Error('当前不是小游戏');
    this.pushHistory();
    this.engine.setGameResult(result);
    return this.produce();
  }

  /** 跳到任意节点（调试面板） */
  jump(path: string): Beat {
    const inv = this.inventory.value;
    this.profile.beginLens();
    try {
      const beat = this.start(path);
      this.inventory.value = inv;
      return beat;
    } finally {
      this.profile.endLens();
    }
  }

  private produce(): Beat {
    const b = this.engine.next();
    const visual = visualAfter(this.visual.value, b);
    let wasRead = false;
    if (b.kind !== 'end' && b.meta.id && visual.sceneId) {
      wasRead = this.profile.isRead(visual.sceneId, b.meta.id);
      this.profile.markRead(visual.sceneId, b.meta.id);
      const ids = b.meta.alias ? [b.meta.id, b.meta.alias] : [b.meta.id];
      if (this.profile.visit(visual.sceneId, ids)) this.events.libraryUnlocked?.();
      this.profile.seeVisual(visual);
    }
    batch(() => {
      this.visual.value = visual;
      this.wasRead.value = wasRead;
      this.beat.value = b;
      this.canRollback.value = this.history.some(rollbackable);
    });
    if (b.kind === 'line') {
      this.appendBacklog({ kind: 'line', sceneId: visual.sceneId, id: b.meta.id, speaker: displaySpeaker(visual.speaker), text: b.text });
    }
    if (b.kind !== 'end' && b.meta.autosave) {
      this.events.autosave?.(b.meta.autosave === true ? null : b.meta.autosave);
    }
    if (b.kind !== 'end' && b.meta.id && visual.sceneId) this.events.checkpoint?.(`${visual.sceneId}.${b.meta.id}`, this.snapshot());
    return b;
  }

  private appendBacklog(e: BacklogEntry): void {
    const list = this.backlog.value;
    this.backlog.value = list.length >= BACKLOG_LIMIT ? [...list.slice(list.length - BACKLOG_LIMIT + 1), e] : [...list, e];
  }

  // ───── 回退 ─────

  private pushHistory(): void {
    this.history.push(this.snapshot());
    if (this.history.length > HISTORY_LIMIT) this.history.shift();
  }

  /** 回到上一句台词（跳过小游戏、视频）；成就与已读记录不回滚 */
  rollback(): boolean {
    while (this.history.length) {
      const snap = this.history.pop()!;
      if (!rollbackable(snap)) continue;
      this.applySnapshot(snap);
      this.canRollback.value = this.history.some(rollbackable);
      return true;
    }
    this.canRollback.value = false;
    return false;
  }

  // ───── 存档 ─────

  snapshot(): SessionSnapshot {
    return {
      endingId: this.endingId,
      story: this.engine.saveState(),
      storyHash: this.storyHash,
      inventory: this.inventory.value,
      visual: this.visual.value,
      beat: this.beat.value,
      backlog: this.backlog.value,
      playtime: this.playtime,
    };
  }

  /** 读档。剧本改过（hash 不同）时，退化为跳到存档所在节点重新执行，背包以存档为准 */
  load(snap: SessionSnapshot): Beat {
    this.endingId = snap.endingId ?? null;
    this.history = [];
    if (snap.storyHash === this.storyHash && knownBeat(snap.beat)) {
      this.applySnapshot(snap);
      this.canRollback.value = false;
      return this.beat.value;
    }
    const scene = snap.visual.sceneId;
    const id = snap.beat.kind !== 'end' ? snap.beat.meta.id : undefined;
    const path = scene && id && this.engine.stitchesOf(scene).includes(id) ? `${scene}.${id}` : scene ?? FIRST_SCENE;
    this.inventory.value = snap.inventory;
    this.playtime = snap.playtime;
    this.engine.goTo(path);
    batch(() => {
      this.visual.value = snap.visual;
      this.backlog.value = snap.backlog;
    });
    const b = this.produce();
    this.inventory.value = snap.inventory;
    this.canRollback.value = false;
    return b;
  }

  private applySnapshot(s: SessionSnapshot): void {
    this.endingId = s.endingId ?? null;
    this.engine.loadState(s.story);
    this.playtime = s.playtime;
    batch(() => {
      this.inventory.value = s.inventory;
      this.visual.value = s.visual;
      this.beat.value = s.beat;
      this.backlog.value = s.backlog;
      this.wasRead.value = true;
    });
    this.profile.seeVisual(s.visual);
  }

  tick(ms: number): void {
    this.playtime += ms;
    this.profile.addPlaytime(ms);
  }
}

function rollbackable(s: SessionSnapshot): boolean {
  return s.beat.kind === 'line';
}

function knownBeat(beat: Beat): boolean {
  return beat.kind === 'line' || beat.kind === 'video' || beat.kind === 'game' || beat.kind === 'exit' || beat.kind === 'end';
}
