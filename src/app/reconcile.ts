import { profileStore, type ProfileStore } from '../engine/profiles';
import { experienceReady } from './experience';

const TITLE_BGM = 'bgm_main.mp3';
const pending = new Map<string, Promise<void>>();

/** 去掉档案里整包写入、但句子里没有发生过的成就和曲目。 */
export function reconcileExperience(): Promise<void> {
  const store = profileStore();
  if (!store) {
    experienceReady.value = true;
    return Promise.resolve();
  }
  const existing = pending.get(store.id);
  if (existing) return existing;
  const id = store.id;
  const task = Promise.all([import('./game'), import('../story/recall-images')]).then(async ([game, recall]) => {
    const current = profileStore();
    if (!current || current.id !== id) return;
    const found = recall.recallForRead(await game.loadStory(), current.readRecord());
    applyRecall(current, found);
    experienceReady.value = true;
  }).catch(() => {
    pending.delete(id);
  });
  pending.set(id, task);
  return task;
}

function applyRecall(store: ProfileStore, found: { images: string[]; tracks: string[]; achievements: string[] }): void {
  const heard = new Set(found.tracks.map((file) => file.toLowerCase()));
  if (store.hasHeard(TITLE_BGM)) heard.add(TITLE_BGM);
  store.setHeardTracks([...heard]);
  store.setAchievements(found.achievements);
  store.setSeenImages(found.images);
}
