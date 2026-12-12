import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { compileInk } from '../../tools/story/compile.ts';
import { MemoryBackend, setKVBackend } from '../../src/engine/storage/kv';
import { ProfileStore } from '../../src/engine/profiles';
import { GameSession } from '../../src/engine/session';
import { QUICK_SLOT, manualSlot, readSave, writeSave } from '../../src/engine/saves';

const json = compileInk(path.resolve(import.meta.dirname, '../../src/story/ink/main.ink')).json;
if (!json) throw new Error('剧本没有编译成功');

beforeEach(() => setKVBackend(new MemoryBackend()));

describe('save matrix', () => {
  it('round-trips one snapshot through the quick slot and a manual slot', () => {
    const session = new GameSession(json, new ProfileStore('p'));
    session.start();
    const snap = session.snapshot();
    const meta = {
      slot: QUICK_SLOT,
      savedAt: 1,
      sceneId: snap.visual.sceneId,
      sceneTitle: snap.visual.sceneTitle,
      speaker: null,
      text: '',
      playtime: 0,
      storyHash: 'matrix',
    };
    writeSave('p', meta, snap);
    writeSave('p', { ...meta, slot: manualSlot(1) }, snap);
    const quick = readSave('p', QUICK_SLOT);
    const manual = readSave('p', manualSlot(1));
    expect(quick).toEqual(manual);
    expect(quick?.story).toBe(snap.story);
    const restored = new GameSession(json, new ProfileStore('p'));
    restored.load(quick!);
    expect(restored.visual.value.sceneId).toBe(snap.visual.sceneId);
  });

  it('unlocks an ending once', () => {
    const profile = new ProfileStore('p');
    expect(profile.unlockAchievement('ending_1')).toBe(true);
    expect(profile.unlockAchievement('ending_1')).toBe(false);
  });

  it('loads an old snapshot that has no ending id', () => {
    const session = new GameSession(json, new ProfileStore('p'));
    session.start('chapter_0_scene_4_0.ending_207_9');
    expect(session.endingId).toBe('ending_8');
    const snap = session.snapshot();
    const older = { ...snap };
    delete older.endingId;
    const restored = new GameSession(json, new ProfileStore('p'));
    restored.load(older);
    expect(restored.endingId).toBeNull();
  });
});
