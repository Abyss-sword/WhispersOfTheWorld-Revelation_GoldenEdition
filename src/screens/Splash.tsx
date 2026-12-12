import { useEffect } from 'preact/hooks';
import { t } from '../app/i18n';
import { audio } from '../engine/audio';
import { imageUrl } from '../engine/assets';
/**
 * 首屏：浏览器要求先有一次用户操作才能播放声音，这里顺便承担内容提示。
 */
export function Splash({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const go = (e: Event) => {
      if (e instanceof KeyboardEvent && ['Tab', 'Shift', 'Alt', 'Meta', 'Control', 'F11', 'F12'].includes(e.key)) return;
      audio.unlock();
      onDone();
    };
    window.addEventListener('keydown', go, { once: true });
    window.addEventListener('pointerdown', go, { once: true });
    return () => {
      window.removeEventListener('keydown', go);
      window.removeEventListener('pointerdown', go);
    };
  }, []);

  return (
    <section class="splash">
      <img class="splash-logo" src={imageUrl('logo.webp')} alt="Whispers of the World: Revelation" />
      <h1 class="splash-title" lang="zh">世界的低语：启示录</h1>
      <p class="splash-press">{t('splash.press')}</p>
      <div class="splash-notes">
        <p class="splash-warning">{t('splash.warning')}</p>
        <p class="splash-warning">{t('splash.privacy')}</p>
      </div>
    </section>
  );
}
