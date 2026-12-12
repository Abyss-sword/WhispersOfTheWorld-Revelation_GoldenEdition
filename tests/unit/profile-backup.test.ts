import { beforeEach, describe, expect, it } from 'vitest';
import { MemoryBackend, setKVBackend, NS, QuotaError } from '../../src/engine/storage/kv';
import { writeDoc, encodeDoc } from '../../src/engine/storage/doc';
import { initProfiles, createProfile, profileStore, profiles, activeProfileId, signOut } from '../../src/engine/profiles';
import { exportProfileBackup, importProfileBackup } from '../../src/engine/profile-backup';
import { writeSave, readSave } from '../../src/engine/saves';
import { readRoutePoint, writeRoutePoint, readRouteReturn, writeRouteReturn } from '../../src/engine/route-checkpoints';
import { updateExperience, readExperience } from '../../src/engine/player-experience';
import { EMPTY_VISUAL } from '../../src/engine/story/tags';
import type { SessionSnapshot } from '../../src/engine/session';

class FailingBackend extends MemoryBackend {
  failOnce = '';
  override set(key: string, value: string) {
    if (key === this.failOnce) { this.failOnce = ''; throw new QuotaError(key); }
    super.set(key, value);
  }
}
let mem: FailingBackend;
beforeEach(() => { signOut(); mem = new FailingBackend(); setKVBackend(mem); initProfiles(); });
const snapshot: SessionSnapshot = { story: '{}', storyHash: 'hash', inventory: { punch: 3 }, visual: EMPTY_VISUAL, beat: { kind: 'end' }, backlog: [], playtime: 123, endingId: 'ending_1' };

describe('full profile backup', () => {
  it('round-trips saves, collection progress, route checkpoints, return point and deck preferences into a new profile', () => {
    const source = createProfile('测试'); const store = profileStore()!;
    store.unlockAchievement('ending_1'); store.visit('scene', ['start']); store.markRead('scene', 'start'); store.hearTrack('song.mp3'); store.seeVideo('1.mp4');
    writeSave(source.id, { slot: 'm1', savedAt: 1, sceneId: null, sceneTitle: null, speaker: null, text: '', playtime: 123, storyHash: 'hash' }, snapshot);
    writeRoutePoint(source.id, 'scene.start', snapshot); writeRouteReturn(source.id, snapshot);
    updateExperience(source.id, { tutorialComplete: true, lastDeck: { punch: 3 } });
    const backup = JSON.parse(JSON.stringify(exportProfileBackup(source.id)));
    const restored = importProfileBackup(backup);
    expect(restored.id).not.toBe(source.id);
    expect(restored.name).toBe('测试 (2)');
    expect(profiles.value).toHaveLength(2);
    expect(readSave(restored.id, 'm1')).toEqual(snapshot);
    expect(readRoutePoint(restored.id, 'scene.start')?.snap).toEqual(snapshot);
    expect(readRouteReturn(restored.id)?.snap).toEqual(snapshot);
    expect(readExperience(restored.id).tutorialComplete).toBe(true);
    expect(profileStore()!.hasAchievement('ending_1')).toBe(true);
    expect(profileStore()!.isRead('scene', 'start')).toBe(true);
    expect(profileStore()!.hasHeard('song.mp3')).toBe(true);
    expect(profileStore()!.hasSeenVideo('1.mp4')).toBe(true);
    expect(readSave(source.id, 'm1')).toEqual(snapshot);
  });
  it('rejects corrupt, future-version and foreign-key documents before any write', () => {
    const source = createProfile('Original'); const backup = exportProfileBackup(source.id);
    const before = [...mem.map];
    for (const bad of [
      { ...backup, version: 2 },
      { ...backup, documents: { data: '{"v":1,"sum":"wrong","data":{}}' } },
      { ...backup, documents: { 'other:data': encodeDoc(1, {}) } },
      { ...backup, documents: { data: encodeDoc(99, {}) } },
    ]) expect(() => importProfileBackup(bad)).toThrow();
    expect([...mem.map]).toEqual(before);
    expect(activeProfileId.value).toBe(source.id);
  });
  it('rolls back staged documents when the profile index cannot be written', () => {
    const source = createProfile('Original');
    writeDoc({ key: `p:${source.id}:experience`, version: 1 }, { tutorialComplete: true, lastDeck: {} });
    const backup = exportProfileBackup(source.id); const before = [...mem.map];
    mem.failOnce = NS + 'profiles';
    expect(() => importProfileBackup(backup)).toThrow(QuotaError);
    expect([...mem.map].sort()).toEqual(before.sort());
    expect(profiles.value.map((p) => p.id)).toEqual([source.id]);
    expect(activeProfileId.value).toBe(source.id);
  });
});
