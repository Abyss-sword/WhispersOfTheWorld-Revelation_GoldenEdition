import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryBackend, setKVBackend, kv, QuotaError, NS } from '../../src/engine/storage/kv';
import { localEntries, restoreCached } from '../../src/engine/storage/idb';
import { readRoutePoint, writeRoutePoint } from '../../src/engine/route-checkpoints';
import { readDoc, writeDoc, onCorruption, fnv1a, type DocSpec } from '../../src/engine/storage/doc';
import { cleanLegacyStorage } from '../../src/engine/storage/legacy';
import { writeSave, listSaves, readSave, nextAutoSlot, autoSlot, deleteSave, exportSaves, importSaves, type SaveMeta } from '../../src/engine/saves';
import { ProfileStore } from '../../src/engine/profiles';
import { normalizeSettings, DEFAULT_SETTINGS } from '../../src/engine/settings';
import type { SessionSnapshot } from '../../src/engine/session';
import { EMPTY_VISUAL } from '../../src/engine/story/tags';

let mem: MemoryBackend;
beforeEach(() => {
  mem = new MemoryBackend();
  setKVBackend(mem);
});

const spec: DocSpec<{ n: number }> = { key: 'test', version: 1 };

describe('版本化文档', () => {
  it('读写往返', () => {
    writeDoc(spec, { n: 42 });
    expect(readDoc(spec)).toEqual({ n: 42 });
    expect(mem.get(NS + 'test')).toContain('"sum"');
  });

  it('校验和不符视为损坏', () => {
    writeDoc(spec, { n: 1 });
    const reports: string[] = [];
    onCorruption((k) => reports.push(k));
    mem.set(NS + 'test', mem.get(NS + 'test')!.replace('"n":1', '"n":2'));
    expect(readDoc(spec)).toBeNull();
    expect(reports).toEqual(['test']);
  });

  it('按版本逐级迁移', () => {
    const body = JSON.stringify({ count: 3 });
    mem.set(NS + 'test', `{"v":0,"sum":"${fnv1a(body)}","data":${body}}`);
    const v1: DocSpec<{ n: number }> = { key: 'test', version: 1, migrations: { 0: (d) => ({ n: d.count }) } };
    expect(readDoc(v1)).toEqual({ n: 3 });
  });

  it('未来版本的数据不读', () => {
    const body = '{}';
    mem.set(NS + 'test', `{"v":9,"sum":"${fnv1a(body)}","data":${body}}`);
    expect(readDoc(spec)).toBeNull();
  });
});

describe('旧版数据清理', () => {
  it('只删除 1.x 的键，且只执行一次', () => {
    mem.set('nowclick', '3');
    mem.set('gameArchiveData_1', '{}');
    mem.set('userAchievements_bob', '{}');
    mem.set('someOtherApp', 'keep');
    mem.set(NS + 'settings', 'keep');
    expect(cleanLegacyStorage()).toBe(3);
    expect(kv().keys().sort()).toEqual([NS + 'legacy-cleaned', NS + 'settings', 'someOtherApp'].sort());
    mem.set('nowclick', '3');
    expect(cleanLegacyStorage()).toBe(0);
  });
});

const snap = (tag: string): SessionSnapshot => ({
  story: `{"tag":"${tag}"}`,
  storyHash: 'h',
  inventory: {},
  visual: EMPTY_VISUAL,
  beat: { kind: 'end' },
  backlog: [],
  playtime: 0,
});
const meta = (slot: string, savedAt: number): SaveMeta => ({ slot, savedAt, sceneId: null, sceneTitle: null, speaker: null, text: '', playtime: 0, storyHash: 'h' });

describe('存档', () => {
  it('写入、列出、读取、删除', () => {
    writeSave('p1', meta('m1', 1), snap('a'));
    expect(Object.keys(listSaves('p1'))).toEqual(['m1']);
    expect(readSave('p1', 'm1')?.story).toBe('{"tag":"a"}');
    deleteSave('p1', 'm1');
    expect(listSaves('p1')).toEqual({});
    expect(readSave('p1', 'm1')).toBeNull();
  });

  it('自动存档先填空位，满了覆盖最旧的', () => {
    const index: Record<string, SaveMeta> = {};
    for (let i = 1; i <= 10; i++) {
      const slot = nextAutoSlot(index);
      expect(slot).toBe(autoSlot(i));
      index[slot] = meta(slot, 100 + i);
    }
    index[autoSlot(4)] = meta(autoSlot(4), 1);
    expect(nextAutoSlot(index)).toBe(autoSlot(4));
  });

  it('配额不足时抛 QuotaError，且不留下半截存档', () => {
    setKVBackend((mem = new MemoryBackend(1500)));
    writeSave('p1', meta('m1', 1), snap('a'));
    expect(() => writeSave('p1', meta('m2', 2), snap('x'.repeat(2000)))).toThrow(QuotaError);
    expect(Object.keys(listSaves('p1'))).toEqual(['m1']);
  });

  it('导出后导入到另一个档案', () => {
    writeSave('p1', meta('m1', 1), snap('a'));
    writeSave('p1', meta('a1', 2), snap('b'));
    const bundle = JSON.parse(JSON.stringify(exportSaves('p1')));
    expect(importSaves('p2', bundle)).toBe(2);
    expect(readSave('p2', 'a1')?.story).toBe('{"tag":"b"}');
    expect(() => importSaves('p2', { nope: true })).toThrow();
  });

  it('覆盖存档时若索引写入失败，保留原恢复点和索引', () => {
    class RejectIndex extends MemoryBackend {
      reject = false;
      override set(key: string, value: string) {
        if (this.reject && key === NS + 'p:p1:saves') throw new QuotaError(key);
        super.set(key, value);
      }
    }
    const backend = new RejectIndex();
    setKVBackend(backend);
    writeSave('p1', meta('a1', 1), snap('before'));
    backend.reject = true;
    expect(() => writeSave('p1', meta('a1', 2), snap('after'))).toThrow(QuotaError);
    expect(readSave('p1', 'a1')).toEqual(snap('before'));
    expect(listSaves('p1').a1).toEqual(meta('a1', 1));
  });
});

describe('设置', () => {
  it('非法值回落到默认，数值被钳制', () => {
    const s = normalizeSettings({ language: 'fr', textSpeed: 9999, volume: { bgm: -1 }, fontScale: 'big' });
    expect(s.language).toBe(DEFAULT_SETTINGS.language);
    expect(s.textSpeed).toBe(200);
    expect(s.volume.bgm).toBe(0);
    expect(s.volume.master).toBe(DEFAULT_SETTINGS.volume.master);
    expect(s.fontScale).toBe(DEFAULT_SETTINGS.fontScale);
  });
});

describe('路线检查点', () => {
  it('每个节点都保留，再次经过时改成最后一次的进度', () => {
    for (let i = 0; i < 41; i++) writeRoutePoint('p1', `node-${i}`, snap(String(i)));
    writeRoutePoint('p1', 'node-0', snap('again'));
    expect(readRoutePoint('p1', 'node-0')?.snap.story).toBe('{"tag":"again"}');
    expect(readRoutePoint('p1', 'node-40')?.snap.story).toBe('{"tag":"40"}');
  });
});

describe('整包解锁', () => {
  it('同一时刻写入的成就和未读节点会收回', () => {
    const achievements: Record<string, number> = {};
    for (let i = 0; i < 8; i++) achievements[`a${i}`] = 5;
    writeDoc({ key: 'p:bulk:data', version: 1 }, {
      achievements,
      read: { chapter_0_scene_0: ['n1'] },
      visitedNodes: [...Array.from({ length: 200 }, (_, i) => `x${i}`), 'n1'],
      visitedScenes: ['chapter_0_scene_0', 'chapter_0_scene_4_0'],
      heardTracks: Array.from({ length: 40 }, (_, i) => `b${i}.mp3`),
      seenVideos: ['1.mp4'],
      playtime: 3,
    });
    const store = new ProfileStore('bulk');
    expect(Object.keys(store.achievements())).toEqual([]);
    expect(store.hasHeard('b0.mp3')).toBe(false);
    expect(store.hasSeenVideo('1.mp4')).toBe(false);
    expect(store.visitedNodes().has('n1')).toBe(true);
    expect(store.visitedNodes().has('x0')).toBe(false);
    expect(store.experiencedNodes().has('n1')).toBe(true);
    expect(store.playtime).toBe(3);
  });

  it('不同时间得到的成就保留', () => {
    const achievements: Record<string, number> = {};
    for (let i = 0; i < 8; i++) achievements[`a${i}`] = i;
    writeDoc({ key: 'p:real:data', version: 1 }, {
      achievements,
      read: { chapter_0_scene_0: ['n1'] },
      visitedNodes: ['n1'],
      visitedScenes: ['chapter_0_scene_0'],
      heardTracks: ['bgm1.mp3'],
      seenVideos: [],
      playtime: 1,
    });
    const store = new ProfileStore('real');
    expect(Object.keys(store.achievements())).toHaveLength(8);
    expect(store.hasHeard('bgm1.mp3')).toBe(true);
  });

  it('重算时只保留句子里触发过的成就和曲目', () => {
    const achievements: Record<string, number> = { ending_1: 1, ending_2: 2, 'infinite war': 9 };
    writeDoc({ key: 'p:trim:data', version: 1 }, {
      achievements,
      read: { chapter_0_scene_0: ['n1'] },
      visitedNodes: ['n1'],
      visitedScenes: ['chapter_0_scene_0'],
      heardTracks: ['bgm_main.mp3', 'bgm9.mp3', 'zaiezhizhu.mp3'],
      seenVideos: [],
      playtime: 1,
    });
    const store = new ProfileStore('trim');
    store.setAchievements(['ending_1']);
    store.setHeardTracks(['bgm2.mp3', 'bgm_main.mp3']);
    expect(Object.keys(store.achievements()).sort()).toEqual(['ending_1', 'infinite war']);
    expect(store.hasHeard('bgm2.mp3')).toBe(true);
    expect(store.hasHeard('bgm_main.mp3')).toBe(true);
    expect(store.hasHeard('bgm9.mp3')).toBe(false);
  });
});

describe('本地存档迁移范围', () => {
  it('只带走本作前缀的键', () => {
    localStorage.clear();
    localStorage.setItem('wotw:settings', 'kept');
    localStorage.setItem('other', 'left');
    expect(localEntries(localStorage)).toEqual([['wotw:settings', 'kept']]);
  });
});

describe('IndexedDB 失败回滚', () => {
  it('整批写失败时把内存退回写入前的值', () => {
    const cache = new Map<string, string>([['keep', 'old']]);
    cache.set('save', 'new');
    cache.set('fresh', 'x');
    restoreCached(cache, [
      ['save', ['new', 'old-save']],
      ['fresh', ['x', null]],
      ['keep', ['newer', 'old']],
    ]);
    expect(cache.get('save')).toBe('old-save');
    expect(cache.has('fresh')).toBe(false);
    expect(cache.get('keep')).toBe('old');
  });
});
