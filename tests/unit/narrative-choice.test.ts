import { beforeEach, describe, expect, it } from 'vitest';
import path from 'node:path';
import { compileInk } from '../../tools/story/compile';
import { GameSession } from '../../src/engine/session';
import { ProfileStore } from '../../src/engine/profiles';
import { MemoryBackend, setKVBackend } from '../../src/engine/storage/kv';
import type { GameResult } from '../../src/engine/story/StoryEngine';

const json = compileInk(path.resolve(import.meta.dirname, '../../src/story/ink/main.ink')).json!;
const fork = 'mountain_217_2_3';
const node = (s: GameSession) => s.beat.value.kind === 'end' ? 'END' : s.beat.value.meta.id;
const result = (score: number): GameResult => ({ score, turn: 4, totalTurns: 4, player: { hp: score > 0 ? 15 : 0, maxHp: 25 }, opponent: { hp: score > 0 ? 0 : 15, maxHp: 24 } });
function session(profile = new ProfileStore('choice')) {
  const s = new GameSession(json, profile);
  for (const [id, count] of Object.entries({ punch: 3, dodge: 3, parry: 3, hook: 3, combo: 3, darkness: 1 })) s.addCard(id, count);
  s.start(`chapter_0_scene_3_0.${fork}`);
  return s;
}
function until(s: GameSession, stop: () => boolean, bladeChoice = 0) {
  for (let i = 0; i < 350; i++) {
    if (stop()) return;
    const b = s.beat.value;
    if (b.kind === 'game' || b.kind === 'end') throw new Error(`Unexpected ${b.kind} at ${node(s)}`);
    if (b.kind === 'line' && b.choices.length) s.choose(node(s) === 'mountain_237_2_3_2' ? bladeChoice : 0);
    else s.advance();
  }
  throw new Error(`Did not reach target from ${node(s)}`);
}
function chooseAndBattle(s: GameSession, branch: number) {
  s.choose(branch);
  until(s, () => s.beat.value.kind === 'game');
}

beforeEach(() => setKVBackend(new MemoryBackend()));

describe('a narrative choice changes this run’s combat style', () => {
  it.each([
    [0, 0, 'shared_guard', 'seize_momentum', 'darkness_shadow_form', 'resolve_memory_guard'],
    [1, 0, 'seize_momentum', 'shared_guard', 'darkness_shattered_erosive', 'resolve_memory_seize'],
    [1, 1, 'seize_momentum', 'shared_guard', 'darkness_erosive_heart', 'resolve_memory_seize'],
  ] as const)('branch %s, blade %s earns a technique and preserves its original reward', (branch, blade, technique, other, weapon, memory) => {
    const s = session();
    chooseAndBattle(s, branch);
    expect(s.inventory.value[technique]).toBe(1);
    expect(s.inventory.value[other]).toBeUndefined();
    expect(s.profile.unlockedCards().has(technique)).toBe(true);
    expect(s.beat.value.kind === 'game' && s.beat.value.battle).toBe(`chapter_0_scene_3_0.${branch ? 'seize' : 'protect'}_resolve_trial`);
    s.finishBattle(result(1));
    until(s, () => node(s) === memory, blade);
    expect(s.inventory.value[weapon]).toBe(1);
    expect(s.inventory.value[technique]).toBe(1);
    expect(s.inventory.value[other]).toBeUndefined();
    expect(s.inventory.value.end_tears).toBe(branch === 0 ? 1 : undefined);
    expect(s.profile.hasAchievement('item_tear_of_terminus')).toBe(branch === 0);
    expect(s.beat.value.kind === 'line' && s.beat.value.text).toContain(branch === 0 ? '并肩' : '抢攻');
  });

  it.each([0, 1])('branch %s can retry or change its decision without stacking rewards', (branch) => {
    const s = session();
    const technique = branch ? 'seize_momentum' : 'shared_guard';
    const other = branch ? 'shared_guard' : 'seize_momentum';
    chooseAndBattle(s, branch);
    s.finishBattle(result(0));
    s.choose(0); // Retry the same threat.
    expect(s.beat.value.kind).toBe('game');
    expect(s.inventory.value[technique]).toBe(1);
    s.finishBattle(result(0));
    s.choose(1); // Reconsider before committing the old story consequences.
    expect(s.inventory.value[technique]).toBeUndefined();
    until(s, () => node(s) === fork);
    chooseAndBattle(s, 1 - branch);
    expect(s.inventory.value[other]).toBe(1);
    expect(s.inventory.value[technique]).toBeUndefined();
    expect(s.inventory.value.end_tears).toBeUndefined();
  });

  it('rollback before the decision restores the inventory despite permanent collection unlocks', () => {
    const s = session();
    const initial = { ...s.inventory.value };
    chooseAndBattle(s, 0);
    for (let i = 0; i < 30 && node(s) !== fork; i++) expect(s.rollback()).toBe(true);
    expect(node(s)).toBe(fork);
    expect(s.inventory.value).toEqual(initial);
    expect(s.profile.unlockedCards().has('shared_guard')).toBe(true);
    chooseAndBattle(s, 1);
    expect(s.inventory.value.shared_guard).toBeUndefined();
    expect(s.inventory.value.seize_momentum).toBe(1);
  });

  it.each([0, 1])('branch %s survives save/load at battle and later memory without inventing another run’s choice', (branch) => {
    const profile = new ProfileStore('choice');
    const s = session(profile);
    chooseAndBattle(s, branch);
    const loaded = new GameSession(json, profile);
    loaded.load(JSON.parse(JSON.stringify(s.snapshot())));
    expect(loaded.inventory.value).toEqual(s.inventory.value);
    expect(loaded.beat.value).toEqual(s.beat.value);
    loaded.finishBattle(result(1));
    until(loaded, () => node(loaded) === (branch ? 'resolve_memory_seize' : 'resolve_memory_guard'));
    const atMemory = new GameSession(json, profile);
    atMemory.load(JSON.parse(JSON.stringify(loaded.snapshot())));
    expect(atMemory.advance().kind).toBe('video');
    // The same profile has both read history and permanent card unlocks. Neither is this run’s choice.
    const fresh = new GameSession(json, profile);
    fresh.start('chapter_0_scene_4_0.video_node_0');
    expect(fresh.advance().kind).toBe('video');
    expect(fresh.inventory.value).toEqual({});
  });
});
