import { beforeEach, describe, expect, it } from 'vitest';
import path from 'node:path';
import { compileInk } from '../../tools/story/compile';
import { GameSession } from '../../src/engine/session';
import { ProfileStore } from '../../src/engine/profiles';
import { MemoryBackend, setKVBackend } from '../../src/engine/storage/kv';
import type { GameResult } from '../../src/engine/story/StoryEngine';

const compiled = compileInk(path.resolve(import.meta.dirname, '../../src/story/ink/main.ink'));
if (!compiled.json) throw new Error(compiled.errors.join('\n'));
const json = compiled.json;

beforeEach(() => setKVBackend(new MemoryBackend()));

function afterBattle(playerHp: number, opponentMaxHp: number): { id: string | undefined; won: boolean } {
  const s = new GameSession(json, new ProfileStore('disaster'));
  const beat = s.start('chapter_0_scene_4_0.ending_32_5');
  expect(beat.kind).toBe('game');
  const result: GameResult = {
    score: playerHp > 0 ? 1 : 0,
    turn: 6,
    totalTurns: 6,
    player: { hp: playerHp, maxHp: 60 },
    opponent: { hp: playerHp > 0 ? 0 : opponentMaxHp, maxHp: opponentMaxHp },
  };
  const next = s.finishBattle(result);
  return { id: next.kind === 'end' ? 'END' : next.meta.id, won: s.profile.hasAchievement('defeat_disaster') };
}

describe('灾厄之主按玩家剩余生命分流', () => {
  it('第三阶段满血胜利进入三件套的胜利段', () => {
    expect(afterBattle(60, 3)).toEqual({ id: 'ending_33_5', won: true });
  });

  it('第三阶段带伤胜利进入另一段', () => {
    expect(afterBattle(12, 3)).toEqual({ id: 'ending_33_6', won: true });
  });

  it('前两阶段失败进入上限为 30 时的失败段', () => {
    expect(afterBattle(0, 30)).toEqual({ id: 'ending_33_7', won: false });
  });

  it('第三阶段失败进入另一段', () => {
    expect(afterBattle(0, 3)).toEqual({ id: 'ending_33_8', won: false });
  });
});
