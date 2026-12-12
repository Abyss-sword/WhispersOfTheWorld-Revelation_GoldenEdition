import { Component, type ComponentChildren, type FunctionComponent } from 'preact';
import { useEffect } from 'preact/hooks';
import { Suspense, lazy } from 'preact/compat';
import { signal, effect } from '@preact/signals';
import { Stage } from './Stage';
import { route, navigate, type Route } from './router';
import { t } from './i18n';
import { session, emergencySave, endSession } from './game';
import { useKeys, toggleFullscreen } from './input';
import { settings, prefersReducedMotion } from '../engine/settings';
import { activeProfile, profileStore } from '../engine/profiles';
import { audio } from '../engine/audio';
import { bgUrl } from '../engine/assets';
import { ConfirmHost, Toasts } from '../ui/kit';
import { Splash } from '../screens/Splash';
import { Profiles } from '../screens/Profiles';
import { Title, TITLE_ART } from '../screens/Title';
import { GameScreen } from '../screens/game/GameScreen';
import { SavesScreen, SettingsScreen } from '../screens/MenuScreens';
const Achievements = lazy(() => import('../screens/Achievements').then((module) => ({ default: module.Achievements })));
import { CardLibrary } from '../screens/CardLibrary';
const MusicRoom = lazy(() => import('../screens/Gallery').then((module) => ({ default: module.Gallery })));
const About = lazy(() => import('../screens/About').then((module) => ({ default: module.About })));
const StoryMap = lazy(() => import('../screens/StoryMap').then((module) => ({ default: module.StoryMap })));
const Endless = lazy(() => import('../screens/Endless').then((module) => ({ default: module.Endless })));

/** 首次进入需要一次用户手势才能播放声音，所以先显示 splash */
const entered = signal(false);

const SCREENS: Record<Exclude<Route, 'splash' | 'profiles'>, FunctionComponent> = {
  title: Title,
  game: GameScreen,
  saves: SavesScreen,
  settings: SettingsScreen,
  achievements: Achievements,
  cards: CardLibrary,
  music: MusicRoom,
  about: About,
  story: StoryMap,
  endless: Endless,
};

// 设置 → 根元素属性 / CSS 变量
effect(() => {
  const s = settings.value;
  const root = document.documentElement;
  root.lang = s.language === 'zh' ? 'zh-CN' : 'en';
  root.dataset.motion = prefersReducedMotion(s) ? 'reduce' : 'full';
  root.dataset.palette = s.colorblindSafe ? 'cb' : 'default';
  root.style.setProperty('--font-scale', String(s.fontScale));
  root.style.setProperty('--dialog-opacity', String(s.dialogOpacity));
  document.title = t('app.title');
});

// 听过的曲目进入音乐鉴赏
effect(() => {
  const file = audio.currentBgm.value;
  if (file && audio.recordHear.value) profileStore()?.hearTrack(file);
});

function backdrop(r: Route): string {
  if (r === 'game') {
    const bg = session.value?.visual.value.bg;
    return bg ? bgUrl(bg) : TITLE_ART;
  }
  return TITLE_ART;
}

class ErrorBoundary extends Component<{ children: ComponentChildren }, { error: Error | null; saved: boolean; copied: boolean }> {
  state = { error: null as Error | null, saved: false, copied: false };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error(error);
    this.setState({ saved: emergencySave() });
  }

  render() {
    const { error, saved, copied } = this.state;
    if (!error) return this.props.children;
    const details = `${error.name}: ${error.message}\n${error.stack ?? ''}\nroute=${route.value} v=${__APP_VERSION__}`;
    return (
      <section class="error-screen" role="alert" data-scope>
        <h1>{t('error.title')}</h1>
        <p>{saved ? t('error.body') : error.message}</p>
        <pre>{details}</pre>
        <div class="row">
          <button class="btn primary" onClick={() => location.reload()} autofocus>
            {t('error.reload')}
          </button>
          <button
            class="btn"
            onClick={() => {
              endSession();
              this.setState({ error: null, saved: false });
              navigate('title', { replace: true });
            }}
          >
            {t('error.home')}
          </button>
          <button class="btn ghost" onClick={() => void navigator.clipboard?.writeText(details).then(() => this.setState({ copied: true }))}>
            {copied ? t('error.copied') : t('error.copy')}
          </button>
        </div>
      </section>
    );
  }
}

function Routes() {
  const r = route.value;
  const profile = activeProfile.value;

  useEffect(() => {
    if (!entered.value) return;
    if (!profile && r !== 'profiles') navigate('profiles', { replace: true });
    else if (r === 'splash') navigate(profile ? 'title' : 'profiles', { replace: true });
  }, [r, profile, entered.value]);

  if (!entered.value) return <Splash onDone={() => (entered.value = true)} />;
  if (!profile || r === 'profiles') return <Profiles />;
  const Screen = SCREENS[r as keyof typeof SCREENS] ?? Title;
  return <Screen key={r} />;
}

export function App() {
  useKeys((e) => {
    if (e.key === 'F11') {
      void toggleFullscreen();
      return true;
    }
  });

  return (
    <Stage backdrop={backdrop(route.value)}>
      <ErrorBoundary>
        <div class="route-view" data-route={route.value}>
          <Suspense fallback={<div class="loading-veil">{t('game.loading')}</div>}><Routes /></Suspense>
        </div>
      </ErrorBoundary>
      <ConfirmHost />
      <Toasts />
      <div class="rotate-hint" aria-hidden="true">
        <span>⟳</span>
        {t('splash.rotate')}
      </div>
    </Stage>
  );
}
