import { useEffect } from 'preact/hooks';
import { t, tr } from '../app/i18n';
import { navigate } from '../app/router';
import { activeProfile, activeProfileId, profileStore, signOut } from '../engine/profiles';
import { hasAnyEnding } from '../data/achievements';
import { continueGame, newGame, latest, storyLoading, loadStory, savesRevision, restoreRouteReturn } from '../app/game';
import { readSave } from '../engine/saves';
import { readRouteReturn, routeRevision } from '../engine/route-checkpoints';
import { JourneySummary } from './game/JourneyPanel';
import { audio } from '../engine/audio';
import { imageUrl } from '../engine/assets';
import { toggleFullscreen } from '../app/input';
import { uiClick } from '../ui/kit';

export const TITLE_BGM = 'bgm_main.mp3';
export const TITLE_ART = imageUrl('ui/title.webp');

export function Title() {
  void savesRevision.value;
  void routeRevision.value;
  const last = latest();
  const hasSave = !!last;
  const pid = activeProfileId.value;
  const snapshot = pid && last ? readSave(pid, last.slot) : null;
  const returnPoint = pid ? readRouteReturn(pid) : null;
  const profile = activeProfile.value;
  const store = profileStore();
  void store?.revision.value;
  const showEndless = hasAnyEnding(store?.achievements() ?? {});

  useEffect(() => {
    audio.playBgm(TITLE_BGM);
    // 空闲时预取剧本，点「开始」时就不用等
    const idle = (window as any).requestIdleCallback ?? ((f: () => void) => setTimeout(f, 1500));
    idle(() => void loadStory());
  }, []);

  const items: { label: string; action: () => void; primary?: boolean; disabled?: boolean }[] = [
    ...(hasSave ? [{ label: t('title.continue'), action: () => void continueGame(), primary: true }] : []),
    { label: t('title.newGame'), action: () => void newGame(), primary: !hasSave },
    { label: t('title.load'), action: () => navigate('saves'), disabled: !hasSave },
    { label: t('title.story'), action: () => navigate('story') },
    ...(showEndless ? [{ label: t('title.endless'), action: () => navigate('endless') }] : []),
    { label: t('title.settings'), action: () => navigate('settings') },
    { label: t('title.achievements'), action: () => navigate('achievements') },
    { label: t('title.cards'), action: () => navigate('cards') },
    { label: t('title.music'), action: () => navigate('music') },
    { label: t('title.about'), action: () => navigate('about') },
  ];

  return (
    <section class="title-screen" data-scope aria-busy={storyLoading.value}>
      <img class="title-art" src={TITLE_ART} alt={t('app.title')} />
      {snapshot && <details class="title-recap"><summary>{tr('上次进度', 'Last progress')}</summary><JourneySummary snapshot={snapshot} /></details>}
      <nav class="title-menu" aria-label={t('app.title')}>
        {items.map((it, i) => (
          <button
            key={it.label}
            class={`menu-item ${it.primary ? 'primary' : ''}`}
            style={{ animationDelay: `${0.35 + i * 0.06}s` }}
            disabled={it.disabled || storyLoading.value}
            autofocus={i === 0}
            onClick={() => {
              uiClick();
              it.action();
            }}
          >
            {it.label}
          </button>
        ))}
      </nav>
      <footer class="title-footer">
        {returnPoint && <button class="btn ghost small" onClick={() => void restoreRouteReturn()}>{tr('恢复回跳前的进度', 'Restore pre-jump progress')}</button>}
        {profile && (
          <button
            class="btn ghost small"
            onClick={() => {
              signOut();
              navigate('profiles', { replace: true });
            }}
            title={t('title.switchProfile')}
          >
            {t('title.signedIn', { name: profile.name })} · {t('title.switchProfile')}
          </button>
        )}
        <button class="btn ghost small" onClick={() => void toggleFullscreen()} title={t('title.fullscreen')} aria-label={t('title.fullscreen')}>
          ⛶
        </button>
      </footer>
      {storyLoading.value && <div class="loading-veil">{t('game.loading')}</div>}
    </section>
  );
}
