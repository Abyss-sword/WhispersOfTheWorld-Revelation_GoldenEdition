import { useEffect, useState } from 'preact/hooks';
import { settings, updateSettings, updateVolume, resetSettings, type MotionPref, type Language } from '../engine/settings';
import { Slider, Toggle, Segmented } from '../ui/kit';
import { t, tr } from '../app/i18n';
import { ProfileBackupControls } from './ProfileBackupControls';
import { confirm } from '../app/dialog';
import { toggleFullscreen } from '../app/input';
import { useTypewriter } from './game/layers';


function Preview() {
  const s = settings.value;
  const text = t('settings.preview');
  const [round, setRound] = useState(0);
  const tw = useTypewriter(text, s.textSpeed, false, `${round}-${s.textSpeed}`);
  useEffect(() => {
    if (!tw.done) return;
    const id = setTimeout(() => setRound((r) => r + 1), 1500);
    return () => clearTimeout(id);
  }, [tw.done]);
  return (
    <div class="preview dialog-box" aria-hidden="true">
      <p class="line-text">{text.slice(0, tw.count)}</p>
    </div>
  );
}

export function SettingsPanel({ inBattle = false }: { inBattle?: boolean }) {
  const s = settings.value;
  const [fs, setFs] = useState(!!document.fullscreenElement);
  useEffect(() => {
    const on = () => setFs(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);

  return (
    <div class="settings-panel">
      <section>
        <h2>{t('settings.language')}</h2>
        <Segmented<Language>
          label={t('settings.language')}
          value={s.language}
          options={[
            { value: 'en', label: 'English' },
            { value: 'zh', label: '中文' },
          ]}
          onChange={(language) => updateSettings({ language })}
        />
        <p class="muted small">{t('settings.languageNote')}</p>
      </section>

      <section>
        <h2>{t('settings.audio')}</h2>
        <Slider label={t('settings.master')} value={Math.round(s.volume.master * 100)} min={0} max={100} format={(v) => `${v}%`} onInput={(v) => updateVolume({ master: v / 100 })} />
        <Slider label={t('settings.bgm')} value={Math.round(s.volume.bgm * 100)} min={0} max={100} format={(v) => `${v}%`} onInput={(v) => updateVolume({ bgm: v / 100 })} />
        <Slider label={t('settings.sfx')} value={Math.round(s.volume.sfx * 100)} min={0} max={100} format={(v) => `${v}%`} onInput={(v) => updateVolume({ sfx: v / 100 })} />
        <Slider label={t('settings.ui')} value={Math.round(s.volume.ui * 100)} min={0} max={100} format={(v) => `${v}%`} onInput={(v) => updateVolume({ ui: v / 100 })} />
        <Toggle label={t('settings.muteOnBlur')} checked={s.muteOnBlur} onChange={(muteOnBlur) => updateSettings({ muteOnBlur })} />
      </section>

      <section>
        <h2>{t('settings.text')}</h2>
        <Slider
          label={t('settings.textSpeed')}
          value={s.textSpeed === 0 ? 200 : s.textSpeed}
          min={10}
          max={200}
          step={5}
          format={(v) => (v >= 200 ? t('settings.instant') : `${v}/s`)}
          onInput={(v) => updateSettings({ textSpeed: v >= 200 ? 0 : v })}
        />
        <Slider label={t('settings.autoDelay')} value={s.autoDelay} min={300} max={6000} step={100} format={(v) => `${(v / 1000).toFixed(1)} s`} onInput={(autoDelay) => updateSettings({ autoDelay })} />
        <Slider label={t('settings.fontScale')} value={Math.round(s.fontScale * 100)} min={80} max={160} step={5} format={(v) => `${v}%`} onInput={(v) => updateSettings({ fontScale: v / 100 })} />
        <Slider label={t('settings.dialogOpacity')} value={Math.round(s.dialogOpacity * 100)} min={20} max={100} step={5} format={(v) => `${v}%`} onInput={(v) => updateSettings({ dialogOpacity: v / 100 })} />
        <Preview />
        <Toggle label={t('settings.skipUnread')} checked={s.skipUnread} onChange={(skipUnread) => updateSettings({ skipUnread })} />
        <Toggle label={t('settings.stopSkipAtChoice')} checked={s.stopSkipAtChoice} onChange={(stopSkipAtChoice) => updateSettings({ stopSkipAtChoice })} />
      </section>

      <section>
        <h2>{t('settings.access')}</h2>
        <Toggle label={tr('战斗辅助', 'Battle assist')} checked={s.battleAssist} onChange={(battleAssist) => updateSettings({ battleAssist })} />
        <p class="muted small">{tr('下一场战斗或重试时生效：玩家生命增加50%，每轮行动补充增加1。可以随时关闭。', 'Applies to the next battle or retry: +50% player HP and +1 AP replenishment per turn. Can be disabled at any time.')}</p>
        <Segmented<MotionPref>
          label={t('settings.motion')}
          value={s.motion}
          options={[
            { value: 'system', label: t('settings.motion.system') },
            { value: 'reduce', label: t('settings.motion.reduce') },
            { value: 'full', label: t('settings.motion.full') },
          ]}
          onChange={(motion) => updateSettings({ motion })}
        />
        <Toggle label={t('settings.colorblind')} checked={s.colorblindSafe} onChange={(colorblindSafe) => updateSettings({ colorblindSafe })} />
      </section>

      <section>
        <h2>{t('settings.display')}</h2>
        <Toggle label={t('settings.fullscreen')} checked={fs} onChange={() => void toggleFullscreen()} />
      </section>

      {!inBattle && <section>
        <h2>{t('settings.advanced')}</h2>
        <ProfileBackupControls />
        <Toggle label={t('settings.debug')} hint="F8" checked={s.debug} onChange={(debug) => updateSettings({ debug })} />
        <p class="muted small">{t('settings.debugNote')}</p>
        <button
          class="btn danger"
          onClick={async () => {
            if (await confirm(t('settings.resetConfirm'), { danger: true })) resetSettings();
          }}
        >
          {t('settings.reset')}
        </button>
      </section>}
    </div>
  );
}
