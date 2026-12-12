import { CARD_TEMPLATES } from './data/CardData';
import type { Card } from './models/Card';
import type { CardGameConfig } from '../types';
import { tr } from '../../app/i18n';

export const deckSize = (deck: Record<string, number>): number => Object.values(deck).reduce((a, n) => a + n, 0);

/** A recalled deck must remain legal after a route jump changes the inventory. */
export function fitDeck(available: Record<string, number>, selected: Record<string, number>, max: number): Record<string, number> {
  const deck: Record<string, number> = {};
  let remaining = Math.max(0, max);
  for (const [id, count] of Object.entries(selected)) {
    if (!CARD_TEMPLATES[id] || !Number.isSafeInteger(count) || count <= 0) continue;
    const n = Math.min(Math.max(0, Math.floor(available[id] ?? 0)), count, remaining);
    if (n > 0) { deck[id] = n; remaining -= n; }
  }
  return deck;
}

export function recommendedDeck(available: Record<string, number>, min: number, max: number): Record<string, number> {
  const signatures = Object.fromEntries(['shared_guard', 'seize_momentum'].filter((id) => available[id] > 0).map((id) => [id, 1]));
  // Later story battles replenish enough AP for Hook; keep Combo and block beside the new technique.
  const preferred = Object.keys(signatures).length
    ? { ...signatures, hook: 2, punch: 1, dodge: 1, combo: 1, parry: 1 }
    : { punch: 3, dodge: 2, parry: 1, combo: 1 };
  const deck = fitDeck(available, preferred, Math.min(min, max));
  const ids = Object.keys(available).filter((id) => CARD_TEMPLATES[id]).sort((a, b) => (CARD_TEMPLATES[a].cost?.action ?? 0) - (CARD_TEMPLATES[b].cost?.action ?? 0));
  while (deckSize(deck) < Math.min(min, max)) {
    const id = ids.find((id) => (deck[id] ?? 0) < available[id]);
    if (!id) break;
    deck[id] = (deck[id] ?? 0) + 1;
  }
  return deck;
}

export function cardHelp(card: Card): string {
  const ids = new Set(card.effect.map((e) => e.id));
  const text: string[] = [];
  if (ids.has('do_defence')) text.push(tr('防御：吸收普通攻击，在你下次回合开始时清除。', 'Block absorbs attacks and clears at the start of your next turn.'));
  if (ids.has('do_true_defence')) text.push(tr('真防：不会随回合清除；仍会被攻击消耗。持有时在己方回合结束造成1点攻击。', 'Persistent block survives turns, absorbs attacks, and deals 1 attack at your turn end.'));
  if (ids.has('do_true_attack')) text.push(tr('真攻：直接扣除目标生命，绕过防御和真防。目标为自身时也一样。', 'True damage directly reduces HP, bypassing both types of block, including when it targets you.'));
  if (ids.has('combo')) text.push(tr('连击：下一次伤害翻倍，触发后消失，不可叠加。', 'Combo doubles your next damage, is consumed on use, and does not stack.'));
  if (card.useOnce) text.push(tr('一次性：本场使用后不能再次抽到同名牌。', 'Once per battle: used copies cannot be drawn again this battle.'));
  return text.join(' ');
}

export function assistedConfig(config: CardGameConfig, enabled: boolean): CardGameConfig {
  if (!enabled) return config;
  const value = (n: number | (() => number) | undefined, fallback: number) => typeof n === 'function' ? n() : n ?? fallback;
  const hp = value(config.player?.hp, 30);
  const maxHp = value(config.player?.maxHp, hp);
  return { ...config, player: { ...config.player, hp: hp + Math.ceil(maxHp / 2), maxHp: maxHp + Math.ceil(maxHp / 2), actionPoints: value(config.player?.actionPoints, 3) + 1 } };
}

export interface BattleExperience {
  turn: number;
  phase: 'deck' | 'play';
  playerTurn: boolean;
  attacked: boolean;
  defended: boolean;
  endedTurn: boolean;
  log: string[];
}

export const escapeHtml = (s: string): string => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
