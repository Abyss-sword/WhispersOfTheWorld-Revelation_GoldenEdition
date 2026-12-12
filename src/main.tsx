import { render } from 'preact';
import './styles/index.css';
import { initSettings } from './engine/settings';
import { initProfiles } from './engine/profiles';
import { cleanLegacyStorage } from './engine/storage/legacy';
import { installPersistentStore } from './engine/storage/idb';
import { onCorruption } from './engine/storage/doc';
import { toast } from './app/toast';
import { t } from './app/i18n';
import { App } from './app/App';

let corruptionReported = false;
onCorruption((key, reason) => {
  console.warn(key, reason);
  if (corruptionReported) return;
  corruptionReported = true;
  // 等界面挂载后再提示
  setTimeout(() => toast(t('toast.corrupt'), 'warn', 6000), 1200);
});

async function boot(): Promise<void> {
  try {
    await installPersistentStore();
  } catch (error) {
    console.warn(error);
  }
  initSettings();
  cleanLegacyStorage();
  initProfiles();
  render(<App />, document.getElementById('app')!);
}

void boot();

// 渲染之外的异常（事件回调、异步）不会被错误边界接住：记录并提示，但不打断游戏
const report = (e: unknown) => {
  console.error(e);
  toast(`${t('error.title')}：${e instanceof Error ? e.message : String(e)}`, 'error', 6000);
};
window.addEventListener('error', (e) => {
  // 资源加载失败（图片等）也会冒泡到这里，那种情况交给各组件自己的 onError
  if (e.error) report(e.error);
});
window.addEventListener('unhandledrejection', (e) => report(e.reason));
