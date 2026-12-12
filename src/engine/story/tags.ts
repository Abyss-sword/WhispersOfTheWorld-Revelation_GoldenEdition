/** 剧本行标签解析与画面状态归约（纯函数，便于测试与存档） */

export type SpriteSlot = 'left' | 'center' | 'right';
export const SPRITE_SLOTS: readonly SpriteSlot[] = ['left', 'center', 'right'];

export interface LineMeta {
  /** 节点唯一 id（= Ink stitch 名） */
  id?: string;
  /** 迁移前的原始节点 id（与 id 不同时才有） */
  alias?: string;
  speaker?: string | null;
  bg?: string | null;
  bgm?: string | null;
  sfx?: string | null;
  sprites: Partial<Record<SpriteSlot, string | null>>;
  video?: string;
  game?: string;
  /** 三维关卡 id，例如 gear_factory_01 */
  action?: string;
  /** true 或描述文本 */
  autosave?: string | true;
  /** 死亡说明：弹出后回到序章，不是选项 */
  death?: boolean;
  /** 离开故事，例如 title */
  exit?: string;
  sceneId?: string;
  sceneTitle?: string;
  /** 未识别的标签原样保留，方便扩展 */
  extra: Record<string, string>;
}

const NONE = 'none';

function value(v: string): string | null {
  return v === NONE || v === 'null' || v === '' ? null : v;
}

export function parseTags(tags: readonly string[] | null | undefined): LineMeta {
  const meta: LineMeta = { sprites: {}, extra: {} };
  for (const raw of tags ?? []) {
    const tag = raw.trim();
    const i = tag.indexOf(':');
    const key = (i === -1 ? tag : tag.slice(0, i)).trim();
    const v = i === -1 ? '' : tag.slice(i + 1).trim();
    switch (key) {
      case 'id': meta.id = v; break;
      case 'alias': meta.alias = v; break;
      case 'speaker': meta.speaker = value(v); break;
      case 'bg': meta.bg = value(v); break;
      case 'bgm': meta.bgm = value(v); break;
      case 'sfx': meta.sfx = value(v); break;
      case 'left': case 'center': case 'right': meta.sprites[key] = value(v); break;
      case 'video': meta.video = v; break;
      case 'game': meta.game = v; break;
      case 'action': meta.action = v; break;
      case 'autosave': meta.autosave = v || true; break;
      case 'death': meta.death = true; break;
      case 'exit': meta.exit = v || 'title'; break;
      case 'scene': meta.sceneId = v; break;
      case 'title': meta.sceneTitle = v; break;
      default: meta.extra[key] = v;
    }
  }
  return meta;
}

/** 持续性的画面状态（背景、音乐、立绘、当前说话人），音效是一次性的不在其中 */
export interface VisualState {
  sceneId: string | null;
  sceneTitle: string | null;
  bg: string | null;
  bgm: string | null;
  speaker: string | null;
  sprites: Record<SpriteSlot, string | null>;
}

export const EMPTY_VISUAL: VisualState = Object.freeze({
  sceneId: null,
  sceneTitle: null,
  bg: null,
  bgm: null,
  speaker: null,
  sprites: Object.freeze({ left: null, center: null, right: null }) as Record<SpriteSlot, string | null>,
});

/** 进入新场景（#scene）时清空背景/音乐/立绘；其余标签缺省即继承，none 即清除 */
export function reduceVisual(prev: VisualState, meta: LineMeta): VisualState {
  let s: VisualState = prev;
  if (meta.sceneId !== undefined) {
    s = { ...EMPTY_VISUAL, sprites: { ...EMPTY_VISUAL.sprites }, sceneId: meta.sceneId, sceneTitle: meta.sceneTitle ?? null };
  }
  const next: VisualState = { ...s, sprites: { ...s.sprites } };
  if (meta.speaker !== undefined) next.speaker = meta.speaker;
  if (meta.bg !== undefined) next.bg = meta.bg;
  if (meta.bgm !== undefined) next.bgm = meta.bgm;
  for (const slot of SPRITE_SLOTS) {
    const v = meta.sprites[slot];
    if (v !== undefined) next.sprites[slot] = v;
  }
  return next;
}

/** 旧剧本里「旁白」表示不显示名牌 */
export function displaySpeaker(speaker: string | null): string | null {
  return speaker && speaker !== '旁白' ? speaker : null;
}
