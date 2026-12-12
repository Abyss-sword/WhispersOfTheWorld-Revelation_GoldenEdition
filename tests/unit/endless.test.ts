import { describe, expect, it } from 'vitest';
import { hasAnyEnding } from '../../src/data/achievements';
import { endlessFoe } from '../../src/minigames/card_game/endless';

describe('无尽模式', () => {
  it('只在解锁过编号结局后开放', () => {
    expect(hasAnyEnding({})).toBe(false);
    expect(hasAnyEnding({ death_ending: 1 })).toBe(false);
    expect(hasAnyEnding({ ending_3: 1 })).toBe(true);
  });

  it('敌人一层比一层更厚，牌也更重', () => {
    const first = endlessFoe(1);
    const fifth = endlessFoe(5);
    const twelfth = endlessFoe(12);
    expect(first.hp).toBeLessThan(fifth.hp);
    expect(fifth.hp).toBeLessThan(twelfth.hp);
    expect(first.actionPoints).toBeLessThan(fifth.actionPoints);
    expect(first.deck.little_stone).toBeGreaterThan(0);
    expect(first.deck.reapers_whisper).toBeUndefined();
    expect(twelfth.deck.reapers_whisper).toBeGreaterThan(0);
    expect(twelfth.actionPoints).toBeLessThanOrEqual(8);
  });
});
