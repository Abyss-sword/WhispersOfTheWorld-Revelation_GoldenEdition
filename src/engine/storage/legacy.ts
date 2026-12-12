import { kv, NS } from './kv';

/**
 * 1.x 版本使用的 localStorage 键。2.0 起存档格式不兼容（按产品决定不迁移），
 * 首次启动时清理掉，避免占用配额。只删除确定属于本作的键，不碰同源的其他应用。
 */
const EXACT = new Set([
  'backgroundHistory', 'currentPage', 'currentUser', 'lastGamePage', 'lastGameUser', 'MSYbackgroundIMG',
  'MSYgamename', 'nowbgm', 'nowclick', 'previousElements', 'userArr', 'accounts', 'currentArchiveId',
  'currentSceneId', 'restoreNodeIndex', 'restoreSceneId', 'visitedNodes_all',
  'gameVolume', 'bgmVolume', 'sfxVolume', 'menuVolume', 'skipUnreadText', 'changeReadTextColor',
  'autoPlaySpeed', 'stopAutoPlayOnClick',
]);

const PREFIXES = [
  'currentNodeId_', 'visitedNodes_', 'nodeIndexMap_', 'unlockedCards_', 'gameArchiveData_', 'gameTextHistory_',
  'myGameSaveSlots', 'autoSaveSlots', 'userAchievements_',
];

const DONE_KEY = `${NS}legacy-cleaned`;

/** 返回被删除的键数量 */
export function cleanLegacyStorage(): number {
  const store = kv();
  if (store.get(DONE_KEY)) return 0;
  let n = 0;
  for (const k of store.keys()) {
    if (k.startsWith(NS)) continue;
    if (EXACT.has(k) || PREFIXES.some((p) => k.startsWith(p))) {
      store.remove(k);
      n++;
    }
  }
  try {
    store.set(DONE_KEY, '1');
  } catch {
    /* 配额满时下次再试 */
  }
  return n;
}
