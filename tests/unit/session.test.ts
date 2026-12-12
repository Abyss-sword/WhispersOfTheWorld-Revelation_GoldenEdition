import { describe, it, expect, beforeEach } from 'vitest';
import path from 'node:path';
import { compileInk } from '../../tools/story/compile.ts';
import { MemoryBackend, setKVBackend } from '../../src/engine/storage/kv';
import { ProfileStore } from '../../src/engine/profiles';
import { GameSession, type SessionEvents } from '../../src/engine/session';
import type { Beat } from '../../src/engine/story/StoryEngine';

const json = compileInk(path.resolve(import.meta.dirname, '../../src/story/ink/main.ink')).json!;

let events: string[];
function newSession(profile = new ProfileStore('t')) {
  events = [];
  const ev: SessionEvents = {
    achievement: (id) => events.push(`ach:${id}`),
    cardGained: (id, n, first) => events.push(`card:${id}:${n}:${first}`),
    autosave: () => events.push('autosave'),
  };
  return new GameSession(json, profile, ev);
}

const lineId = (b: Beat) => (b.kind === 'end' ? 'END' : b.meta.id);

beforeEach(() => setKVBackend(new MemoryBackend()));

describe('GameSession', () => {
  it('tracks this run’s ending even if its achievement was earned before', () => {
    const profile = new ProfileStore('t');
    profile.unlockAchievement('ending_8');
    const s = newSession(profile);
    s.start('chapter_0_scene_4_0.ending_207_9');
    expect(s.endingId).toBe('ending_8');
    s.advance();
    expect(s.beat.value.kind).toBe('end');
    const restored = newSession(profile);
    restored.load(JSON.parse(JSON.stringify(s.snapshot())));
    expect(restored.endingId).toBe('ending_8');
    restored.start();
    expect(restored.endingId).toBeNull();
  });
  it('从第一幕开始，场景元数据就位', () => {
    const s = newSession();
    const b = s.start();
    expect(lineId(b)).toBe('node0');
    expect(s.visual.value.sceneId).toBe('chapter_0_scene_0');
    expect(s.visual.value.sceneTitle).toBe('序章');
  });

  it('推进时执行动作；回退撤销背包变化但保留已读', () => {
    const s = newSession();
    s.start();
    s.advance();
    expect(lineId(s.beat.value)).toBe('node1');
    expect(s.inventory.value.punch).toBe(3);
    expect(events).toContain('card:punch:3:true');
    expect(s.canRollback.value).toBe(true);
    expect(s.rollback()).toBe(true);
    expect(lineId(s.beat.value)).toBe('node0');
    expect(s.inventory.value).toEqual({});
    expect(s.profile.isRead('chapter_0_scene_0', 'node1')).toBe(true);
    s.advance();
    expect(s.wasRead.value).toBe(true);
    expect(s.inventory.value.punch).toBe(3);
  });

  it('存档快照往返后画面与后续流程一致', () => {
    const a = newSession();
    a.start();
    for (let i = 0; i < 20; i++) a.advance();
    const snap = JSON.parse(JSON.stringify(a.snapshot()));
    const next = lineId(a.advance());

    const b = newSession();
    b.load(snap);
    expect(lineId(b.beat.value)).toBe(lineId(snap.beat));
    expect(b.visual.value).toEqual(snap.visual);
    expect(b.inventory.value).toEqual(snap.inventory);
    expect(lineId(b.advance())).toBe(next);
  });

  it('剧本变更后读档：跳回存档节点，背包以存档为准', () => {
    const a = newSession();
    a.start();
    a.advance();
    const snap = { ...a.snapshot(), storyHash: 'old' };
    const b = newSession();
    b.load(snap);
    expect(lineId(b.beat.value)).toBe('node1');
    expect(b.inventory.value).toEqual(snap.inventory);
  });

  it('选项与小游戏结果驱动分支', () => {
    const s = newSession();
    s.start('chapter_0_scene_1_0.test_game1');
    expect(s.beat.value.kind).toBe('game');
    s.finishBattle({ score: 1, turn: 3, totalTurns: 3, player: { hp: 5, maxHp: 30 }, opponent: { hp: 0, maxHp: 30 } });
    expect(lineId(s.beat.value)).toBe('happy1');
    const b = s.beat.value;
    expect(b.kind === 'line' && b.choices.length).toBeTruthy();
    s.choose(0);
    expect(lineId(s.beat.value)).toBe('test_game2');
    s.finishBattle({ score: 1, turn: 3, totalTurns: 3, player: { hp: 5, maxHp: 30 }, opponent: { hp: 0, maxHp: 30 } });
    expect(lineId(s.beat.value)).toBe('test1');
    expect(events).toContain('ach:complete_stone_trials');
    expect(s.inventory.value.strange_stone).toBe(2);
    const log = s.backlog.value.map((e) => e.kind);
    expect(log).toContain('choice');
  });

  it('通过基础考验后可以直接进入村庄，终极考验的奖励仅由胜利获得', () => {
    const s = newSession();
    s.start('chapter_0_scene_1_0.test_game1');
    s.finishBattle({ score: 1, turn: 3, totalTurns: 3, player: { hp: 5, maxHp: 15 }, opponent: { hp: 0, maxHp: 10 } });
    s.choose(1);
    expect(lineId(s.beat.value)).toBe('stone_trials_depart');
    s.advance();
    expect(s.visual.value.sceneId).toBe('chapter_0_scene_2_0');
    expect(s.inventory.value.strange_stone).toBeUndefined();
    expect(events).not.toContain('ach:complete_stone_trials');
  });

  it('回退跳过小游戏节拍', () => {
    const s = newSession();
    s.start('chapter_0_scene_1_0.test_game1');
    s.finishBattle({ score: 0, turn: 1, totalTurns: 1, player: { hp: 0, maxHp: 30 }, opponent: { hp: 9, maxHp: 30 } });
    expect(lineId(s.beat.value)).toBe('sad1');
    expect(s.canRollback.value).toBe(false);
    expect(s.rollback()).toBe(false);
  });

  it('每到一句都通知检查点位置', () => {
    const seen: string[] = [];
    const s = new GameSession(json, new ProfileStore('t'), { checkpoint: (id) => seen.push(id) });
    s.start();
    s.advance();
    expect(seen.slice(0, 2)).toEqual(['chapter_0_scene_0.node0', 'chapter_0_scene_0.node1']);
  });

  it('图鉴：经过节点后解锁卡牌（档案级）', () => {
    const profile = new ProfileStore('t');
    const s = newSession(profile);
    s.start();
    s.advance();
    expect(profile.unlockedCards().has('punch')).toBe(true);
    profile.flush();
    expect(new ProfileStore('t').unlockedCards().has('punch')).toBe(true);
  });
});
