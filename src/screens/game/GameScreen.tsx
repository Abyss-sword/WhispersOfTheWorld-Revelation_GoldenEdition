import { useEffect, useRef, useState } from 'preact/hooks';
import { lazy } from 'preact/compat';
import type { GameSession } from '../../engine/session';
import type { GameResult } from '../../engine/story/StoryEngine';
import { displaySpeaker } from '../../engine/story/tags';
import { settings } from '../../engine/settings';
import { audio } from '../../engine/audio';
import { session, quickSave, quickLoad, endSession, preloadScene } from '../../app/game';
import { navigate } from '../../app/router';
import { useKeys, toggleFullscreen } from '../../app/input';
import { confirm } from '../../app/dialog';
import { toast } from '../../app/toast';
import { t, tr } from '../../app/i18n';
import { EndingCard } from './JourneyPanel';
import { Modal, IconButton, openModals, uiClick } from '../../ui/kit';
import { SceneLayers, useTypewriter } from './layers';
import { VideoLayer } from './VideoLayer';
const BattleLayer = lazy(() => import('./BattleLayer').then((module) => ({ default: module.BattleLayer })));
import { Backlog, GameMenu, Help, DebugPanel, type MenuAction } from './overlays';
import { SavesPanel, SettingsPanel } from '../lazy-panels';

type Mode = 'normal' | 'auto' | 'skip';
type Overlay = null | 'menu' | 'save' | 'load' | 'settings' | 'log' | 'help' | 'debug';

const SKIP_STEP_MS = 45;

const sessionIds = new WeakMap<GameSession, number>();
let nextSessionId = 0;
const sessionKey = (s: GameSession) => {
  if (!sessionIds.has(s)) sessionIds.set(s, ++nextSessionId);
  return sessionIds.get(s)!;
};

export function GameScreen() {
  const s = session.value;
  useEffect(() => {
    if (!s) navigate('title', { replace: true });
  }, [s]);
  return s ? <GameView key={sessionKey(s)} s={s} /> : null;
}

function GameView({ s }: { s: GameSession }) {
  const beat = s.beat.value;
  const visual = s.visual.value;
  const cfg = settings.value;
  const [mode, setMode] = useState<Mode>('normal');
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [hidden, setHidden] = useState(false);
  const [deathLeaving, setDeathLeaving] = useState(false);
  const ctrlHeld = useRef(false);

  const text = beat.kind === 'line' ? beat.text : '';
  const choices = beat.kind === 'line' ? beat.choices : [];
  const tw = useTypewriter(text, cfg.textSpeed, mode === 'skip', beat);
  const blocked = overlay !== null || openModals.value > 0;

  // ── 声音与预加载 ──
  useEffect(() => {
    if (beat.kind !== 'game') audio.playBgm(visual.bgm);
  }, [visual.bgm, beat.kind]);
  useEffect(() => {
    if ((beat.kind === 'line' || beat.kind === 'video' || beat.kind === 'game') && beat.meta.sfx) audio.playSfx(beat.meta.sfx);
  }, [beat]);
  useEffect(() => preloadScene(visual.sceneId), [visual.sceneId]);

  // ── 游玩时长 ──
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') s.tick(1000);
    }, 1000);
    return () => {
      clearInterval(id);
      s.profile.flush();
    };
  }, [s]);

  // ── 自动 / 快进 ──
  useEffect(() => {
    if (mode === 'normal' || blocked) return;
    if (beat.kind === 'game' || beat.kind === 'end' || beat.kind === 'exit' || (beat.kind === 'line' && beat.meta.death)) {
      setMode('normal');
      return;
    }
    if (beat.kind === 'line' && choices.length) {
      if (cfg.stopSkipAtChoice) setMode('normal');
      return;
    }
    if (mode === 'skip') {
      if (beat.kind === 'line' && !s.wasRead.value && !cfg.skipUnread) {
        setMode('normal');
        ctrlHeld.current = false;
        toast(t('toast.skipStopped'), 'info', 1500);
        return;
      }
      if (beat.kind === 'video' && !s.profile.hasSeenVideo(beat.file) && !cfg.skipUnread) {
        setMode('normal');
        return;
      }
      const id = setTimeout(() => step(), SKIP_STEP_MS);
      return () => clearTimeout(id);
    }
    if (beat.kind === 'line' && tw.done) {
      const id = setTimeout(() => step(), cfg.autoDelay + text.length * 30);
      return () => clearTimeout(id);
    }
  }, [mode, beat, tw.done, blocked]);

  useEffect(() => {
    if (beat.kind !== 'line' || !beat.meta.death) return;
    setDeathLeaving(false);
    const fade = window.setTimeout(() => setDeathLeaving(true), 1600);
    const go = window.setTimeout(() => s.advance(), 2100);
    return () => {
      window.clearTimeout(fade);
      window.clearTimeout(go);
    };
  }, [beat]);

  function step() {
    const b = s.beat.value;
    if (b.kind === 'video') s.profile.seeVideo(b.file);
    if (b.kind === 'line' && b.choices.length) return;
    if (b.kind === 'game' || b.kind === 'end' || b.kind === 'exit' || (b.kind === 'line' && b.meta.death)) return;
    s.advance();
  }

  function advance() {
    if (blocked) return;
    if (hidden) {
      setHidden(false);
      return;
    }
    if (beat.kind !== 'line') return;
    if (mode === 'auto') setMode('normal');
    if (!tw.done) {
      tw.complete();
      return;
    }
    if (choices.length) return;
    step();
  }

  function choose(index: number) {
    uiClick();
    s.choose(index);
  }

  function rollback() {
    setMode('normal');
    s.rollback();
  }

  async function toTitle() {
    if (!(await confirm(t('game.returnConfirm')))) return;
    endSession();
    navigate('title', { replace: true });
  }

  function onMenu(a: MenuAction) {
    if (a === 'resume') setOverlay(null);
    else if (a === 'title') {
      setOverlay(null);
      void toTitle();
    } else setOverlay(a);
  }

  useKeys(
    (e) => {
      if (blocked) return false;
      const k = e.key;
      if (k === 'Control') {
        if (!e.repeat) {
          ctrlHeld.current = true;
          setMode('skip');
        }
        return true;
      }
      if (beat.kind === 'game') return false;
      if (beat.kind === 'video') {
        if (k !== 'Enter' && k !== ' ' && k !== 'Escape') return false;
        s.profile.seeVideo(beat.file);
        s.advance();
        return true;
      }
      if (k === 'Enter' || k === ' ' || k === 'PageDown') {
        if (choices.length && tw.done && (document.activeElement as HTMLElement)?.closest('.choices')) return false;
        advance();
        return true;
      }
      if (/^[1-9]$/.test(k) && tw.done && choices[Number(k) - 1]) {
        choose(choices[Number(k) - 1].index);
        return true;
      }
      switch (k) {
        case 'Backspace':
        case 'ArrowLeft':
        case 'PageUp':
          rollback();
          return true;
        case 'Tab':
          setMode((m) => (m === 'skip' ? 'normal' : 'skip'));
          return true;
        case 'a':
        case 'A':
          setMode((m) => (m === 'auto' ? 'normal' : 'auto'));
          return true;
        case 'l':
        case 'L':
          setOverlay('log');
          return true;
        case 'h':
        case 'H':
        case 'Delete':
          setHidden((h) => !h);
          return true;
        case 'F5':
          void quickSave();
          return true;
        case 'F9':
          void quickLoad();
          return true;
        case 'Escape':
          if (hidden) setHidden(false);
          else setOverlay('menu');
          return true;
        case 'F1':
        case '?':
          setOverlay('help');
          return true;
        case 'F8':
          if (settings.value.debug) setOverlay('debug');
          return true;
        case 'F11':
          void toggleFullscreen();
          return true;
      }
      return false;
    },
    (e) => {
      if (e.key === 'Control' && ctrlHeld.current) {
        ctrlHeld.current = false;
        setMode('normal');
        return true;
      }
    },
  );

  const onWheel = (e: WheelEvent) => {
    if (blocked || beat.kind !== 'line') return;
    if (e.deltaY < 0) setOverlay('log');
    else if (e.deltaY > 0) advance();
  };

  useEffect(() => {
    if (beat.kind !== 'exit') return;
    endSession();
    navigate('title', { replace: true });
  }, [beat]);

  const speaker = displaySpeaker(visual.speaker);

  return (
    <section
      class={`game ${hidden ? 'ui-hidden' : ''} mode-${mode}`}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('button, a, input, .no-advance')) return;
        advance();
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        if (!blocked) setOverlay('menu');
      }}
      onWheel={onWheel}
    >
      <SceneLayers visual={visual} />

      {beat.kind === 'line' && beat.meta.death && (
        <div class={`death-notice${deathLeaving ? ' out' : ''}`} role="status" aria-live="assertive">
          <p>{beat.text}</p>
        </div>
      )}

      {beat.kind === 'line' && !beat.meta.death && (
        <>
          {choices.length > 0 && tw.done && (
            <div class="choices" data-scope role="group" aria-label={t('game.choicePrompt')}>
              {choices.map((c, i) => (
                <button key={c.index} class="choice" onClick={() => choose(c.index)}>
                  <span class="choice-num" aria-hidden="true">
                    {i + 1}
                  </span>
                  {c.text}
                </button>
              ))}
            </div>
          )}
          <div class="dialog-box" aria-live="polite">
            {speaker && <div class="speaker">{speaker}</div>}
            <p class={`line-text ${s.wasRead.value ? 'read' : ''}`}>
              {text.slice(0, tw.count)}
              <span class="invisible" aria-hidden="true">
                {text.slice(tw.count)}
              </span>
            </p>
            {tw.done && !choices.length && <span class="next-indicator" aria-hidden="true" />}
          </div>
        </>
      )}

      {beat.kind === 'end' && <EndingCard s={s} />}

      {beat.kind === 'video' && (
        <VideoLayer
          key={beat.meta.id}
          file={beat.file}
          onDone={() => {
            s.profile.seeVideo(beat.file);
            if (s.beat.value === beat) s.advance();
          }}
        />
      )}

      {beat.kind === 'game' && (
        <BattleLayer
          key={beat.meta.id}
          battle={beat.battle}
          intro={beat.text ? { name: displaySpeaker(visual.speaker), text: beat.text } : null}
          onFinish={(r: GameResult) => {
            s.finishBattle(r);
            audio.playBgm(s.visual.value.bgm);
          }}
        />
      )}

      {beat.kind !== 'video' && beat.kind !== 'game' && (
        <nav class="quick-menu no-advance" aria-label="Game menu">
          <IconButton label={t('game.rollback')} hotkey="Backspace" disabled={!s.canRollback.value} onClick={rollback} />
          <IconButton label={t('game.log')} hotkey="L" onClick={() => setOverlay('log')} />
          <IconButton label={tr('故事路线', 'Story routes')} onClick={() => navigate('story')} />
          <IconButton label={t('game.auto')} hotkey="A" active={mode === 'auto'} onClick={() => setMode((m) => (m === 'auto' ? 'normal' : 'auto'))} />
          <IconButton label={t('game.skip')} hotkey="Tab" active={mode === 'skip'} onClick={() => setMode((m) => (m === 'skip' ? 'normal' : 'skip'))} />
          <IconButton label={t('game.save')} onClick={() => setOverlay('save')} />
          <IconButton label={t('game.load')} onClick={() => setOverlay('load')} />
          <IconButton label={t('game.qsave')} hotkey="F5" onClick={() => void quickSave()} />
          <IconButton label={t('game.qload')} hotkey="F9" onClick={() => void quickLoad()} />
          <IconButton label={t('game.settings')} onClick={() => setOverlay('settings')} />
          <IconButton label={t('game.hide')} hotkey="H" onClick={() => setHidden(true)} />
          <IconButton label={t('game.title')} onClick={() => void toTitle()} />
        </nav>
      )}

      {mode !== 'normal' && <div class="mode-badge">{mode === 'skip' ? t('game.skip') : t('game.auto')} ▸▸</div>}

      {overlay === 'menu' && <GameMenu onAction={onMenu} />}
      {overlay === 'log' && <Backlog session={s} onClose={() => setOverlay(null)} />}
      {overlay === 'help' && <Help onClose={() => setOverlay(null)} />}
      {overlay === 'debug' && <DebugPanel session={s} onClose={() => setOverlay(null)} />}
      {(overlay === 'save' || overlay === 'load') && (
        <Modal title={overlay === 'save' ? t('saves.saveTitle') : t('saves.loadTitle')} onClose={() => setOverlay(null)} wide>
          <SavesPanel mode={overlay} onDone={() => setOverlay(null)} />
        </Modal>
      )}
      {overlay === 'settings' && (
        <Modal title={t('settings.title')} onClose={() => setOverlay(null)} wide>
          <SettingsPanel />
        </Modal>
      )}
    </section>
  );
}
