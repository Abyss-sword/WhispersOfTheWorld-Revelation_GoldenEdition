import { Story } from 'inkjs';
import { parseTags, reduceVisual, type LineMeta, type VisualState } from './tags';

/** 剧本与游戏世界交互的接口（背包、成就），由会话层实现 */
export interface StoryHost {
  hasCard(id: string): boolean;
  cardCount(id: string): number;
  addCard(id: string, n: number): void;
  removeCard(id: string, n: number): void;
  hasAchievement(id: string): boolean;
  unlockAchievement(id: string): void;
}

export interface ChoiceView {
  index: number;
  text: string;
}

export type Beat =
  | { kind: 'line'; text: string; meta: LineMeta; choices: ChoiceView[] }
  | { kind: 'video'; text: string; meta: LineMeta; file: string }
  | { kind: 'game'; text: string; meta: LineMeta; battle: string }
  | { kind: 'exit'; meta: LineMeta }
  | { kind: 'end' };

/** 小游戏结束时写回剧本的数据，供 Ink 里的结束分支判断 */
export interface GameResult {
  score: number;
  turn: number;
  totalTurns: number;
  player: { hp: number; maxHp: number };
  opponent: { hp: number; maxHp: number };
}

export const GAME_VARS = {
  score: 'game_score',
  turn: 'game_turn',
  totalTurns: 'game_total_turns',
  playerHp: 'game_player_hp',
  playerMaxHp: 'game_player_max_hp',
  opponentHp: 'game_opponent_hp',
  opponentMaxHp: 'game_opponent_max_hp',
} as const;

export class StoryError extends Error {}

/**
 * 节拍对画面状态的影响：台词行完整归约；视频和小游戏的标签只作用于它们自己的覆盖层，
 * 但若恰好是场景第一行，仍要执行进入场景的重置。
 */
export function visualAfter(prev: VisualState, beat: Beat): VisualState {
  if (beat.kind === 'end' || beat.kind === 'exit') return prev;
  if (beat.kind === 'line') return reduceVisual(prev, beat.meta);
  if (beat.meta.sceneId === undefined) return prev;
  return reduceVisual(prev, { sceneId: beat.meta.sceneId, sceneTitle: beat.meta.sceneTitle, sprites: {}, extra: {} });
}

/**
 * inkjs 的薄封装：每次推进得到一个「节拍」（一行台词 / 视频 / 小游戏 / 结束）。
 * 不持有任何画面状态；画面由调用方用 reduceVisual 归约 meta 得到。
 */
export class StoryEngine {
  readonly story: Story;
  private readonly errors: string[] = [];

  constructor(json: string | object, host: StoryHost) {
    this.story = new Story(json as string);
    this.story.onError = (msg, type) => {
      // type: 0 = Author, 1 = Warning, 2 = Error
      if (type === 2) this.errors.push(msg);
      else console.warn('[ink]', msg);
    };
    const s = this.story;
    s.BindExternalFunction('has_card', (id: string) => host.hasCard(id), true);
    s.BindExternalFunction('card_count', (id: string) => host.cardCount(id), true);
    s.BindExternalFunction('has_achievement', (id: string) => host.hasAchievement(id), true);
    s.BindExternalFunction('add_card', (id: string, n: number) => { host.addCard(id, n); }, false);
    s.BindExternalFunction('remove_card', (id: string, n: number) => { host.removeCard(id, n); }, false);
    s.BindExternalFunction('unlock_achievement', (id: string) => { host.unlockAchievement(id); }, false);
  }

  /** 跳到某个场景（knot）或节点（knot.stitch） */
  goTo(path: string): void {
    this.story.ChoosePathString(path);
  }

  /** 推进到下一个节拍 */
  next(): Beat {
    const s = this.story;
    if (!s.canContinue) {
      if (s.currentChoices.length) throw new StoryError('当前在等待选择，不能直接推进');
      return { kind: 'end' };
    }
    let text = s.Continue()?.trim() ?? '';
    this.throwIfErrors();
    // 选项体里直接 -> END 等情况会产生无内容、无标签的空行，跳过
    while (!text && !s.currentTags?.length) {
      if (s.canContinue) {
        text = s.Continue()?.trim() ?? '';
        this.throwIfErrors();
      } else if (s.currentChoices.length) {
        break;
      } else {
        return { kind: 'end' };
      }
    }
    const meta = parseTags(s.currentTags);
    if (meta.exit === 'title') return { kind: 'exit', meta };
    if (meta.video) return { kind: 'video', text, meta, file: meta.video };
    if (meta.game) return { kind: 'game', text, meta, battle: meta.game };
    const choices = s.canContinue ? [] : s.currentChoices.map((c) => ({ index: c.index, text: c.text }));
    return { kind: 'line', text, meta, choices };
  }

  choose(index: number): void {
    this.story.ChooseChoiceIndex(index);
  }

  setGameResult(r: GameResult): void {
    const v = this.story.variablesState;
    v[GAME_VARS.score] = r.score;
    v[GAME_VARS.turn] = r.turn;
    v[GAME_VARS.totalTurns] = r.totalTurns;
    v[GAME_VARS.playerHp] = r.player.hp;
    v[GAME_VARS.playerMaxHp] = r.player.maxHp;
    v[GAME_VARS.opponentHp] = r.opponent.hp;
    v[GAME_VARS.opponentMaxHp] = r.opponent.maxHp;
  }

  saveState(): string {
    return this.story.state.ToJson();
  }

  loadState(json: string): void {
    this.story.state.LoadJson(json);
  }

  /** 场景 knot 顶部的标签（标题等），用于存档列表、跳转面板 */
  sceneTags(sceneId: string): LineMeta {
    return parseTags(this.story.TagsForContentAtPath(sceneId));
  }

  /** 所有场景 knot 名（按剧本中出现的顺序） */
  sceneIds(): string[] {
    const named = this.story.mainContentContainer.namedContent;
    return [...named.keys()].filter((k) => !k.startsWith('global') && this.story.KnotContainerWithName(k) && !this.isFunction(k));
  }

  /** 某场景内所有节点 stitch 名 */
  stitchesOf(sceneId: string): string[] {
    const knot = this.story.KnotContainerWithName(sceneId);
    return knot ? [...knot.namedContent.keys()] : [];
  }

  private isFunction(name: string): boolean {
    return ['has_card', 'card_count', 'add_card', 'remove_card', 'has_achievement', 'unlock_achievement', 'mark_flee'].includes(name);
  }

  private throwIfErrors(): void {
    if (this.errors.length) {
      const msg = this.errors.splice(0).join('\n');
      throw new StoryError(msg);
    }
  }
}
