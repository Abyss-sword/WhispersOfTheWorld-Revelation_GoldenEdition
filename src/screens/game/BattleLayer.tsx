import { useEffect, useRef, useState } from 'preact/hooks';
import { createPortal, Suspense } from 'preact/compat';
import type { GameResult } from '../../engine/story/StoryEngine';
import { resetBattleFlags } from '../../engine/battles';
import type { CardGame } from '../../minigames/card_game/CardGame';
import { assistedConfig, type BattleExperience } from '../../minigames/card_game/experience';
import type { CardGameEventData } from '../../minigames/types';
import { displaySpeaker } from '../../engine/story/tags';
import { t, tr } from '../../app/i18n';
import { useKeys } from '../../app/input';
import { settings, updateSettings } from '../../engine/settings';
import { activeProfileId } from '../../engine/profiles';
import { readExperience, updateExperience } from '../../engine/player-experience';
import { endSession, saveTo, session } from '../../app/game';
import { navigate, route } from '../../app/router';
import { Modal } from '../../ui/kit';
import { SettingsPanel } from '../lazy-panels';

interface Line {
  name: string | null;
  text: string;
}

function stat(v: number | (() => number) | undefined, fallback: number): number {
  try {
    const n = typeof v === 'function' ? v() : v;
    return typeof n === 'number' && Number.isFinite(n) ? n : fallback;
  } catch {
    return fallback;
  }
}

function toGameResult(d: CardGameEventData): GameResult {
  return {
    score: d.score,
    turn: d.turn,
    totalTurns: d.totalTurns,
    player: { hp: d.player.hp, maxHp: d.player.maxHp },
    opponent: { hp: d.opponent.hp, maxHp: d.opponent.maxHp },
  };
}

function BattleRules() {
  return <>
    <p>{tr('行动值用来支付卡牌费用。剩余行动保留，结束己方回合后补充。没有行动消耗的牌也可以使用。', 'AP pays card costs. Unspent AP carries over and replenishes at your turn end. Zero-cost cards remain playable.')}</p>
    <p>{tr('防御抵挡普通攻击，在自己下次回合开始清除。真防持续保留，仍会被攻击消耗，并在己方回合结束造成1点攻击。真攻直接损失生命。', 'Block absorbs attacks and clears at your next turn. Persistent block lasts, absorbs attacks, and deals 1 attack at your turn end. True damage bypasses block.')}</p>
    <p>{tr('点选敌方卡牌查看详情。悬停或聚焦己方手牌可以预览，按 Enter 或空格可以使用已聚焦的手牌。', 'Click enemy cards to inspect them. Hover or focus your cards to preview them. Press Enter or Space to play a focused card.')}</p>
  </>;
}

type PauseLocation = 'battle' | 'entry' | null;
type PausePanel = 'menu' | 'rules' | 'settings' | 'restart' | 'surrender' | 'exit';

/**
 * 卡牌战斗层。战斗界面沿用原有的 DOM/CSS（按整个视口布局），因此挂到 body 上而不是 16:9 舞台里。
 * 节点自身的台词作为开场对白盖在战斗上，点击关闭；战斗中触发的剧情事件同样以对白显示。
 */
export function BattleLayer(props: { battle: string; intro: Line | null; onFinish: (r: GameResult) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const gameRef = useRef<CardGame | null>(null);
  const hpRef = useRef({ player: 1, opponent: 1 });
  const [loading, setLoading] = useState(true);
  const [line, setLine] = useState<Line | null>(props.intro);
  const [result, setResult] = useState<GameResult | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [restartDeck, setRestartDeck] = useState<Record<string, number> | undefined>();
  const finished = useRef(false);
  const pid = activeProfileId.value;
  const firstTrial = props.battle === 'chapter_0_scene_1_0.test_game1';
  const [tutorialRun, setTutorialRun] = useState(firstTrial && !!pid && !readExperience(pid).tutorialComplete);
  const [guide, setGuide] = useState(tutorialRun);
  const [view, setView] = useState<BattleExperience | null>(null);
  const [error, setError] = useState(false);
  const [assistApplied, setAssistApplied] = useState(false);
  const [pause, setPause] = useState<PauseLocation>(null);
  const [panel, setPanel] = useState<PausePanel>('menu');
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const pauseRef = useRef<PauseLocation>(null);
  const leaving = useRef(false);
  const previousFocus = useRef<HTMLElement | null>(null);
  const pauseButton = useRef<HTMLButtonElement>(null);
  const [storyContext, setStoryContext] = useState<{ title: string; description: string } | null>(null);
  const dev = settings.value.debug;

  useEffect(() => {
    let game: CardGame | null = null;
    let cancelled = false;
    setLoading(true);
    setResult(null);
    setView(null);
    setError(false);
    finished.current = false;
    void Promise.all([import('../../minigames/card_game/CardGame'), import('../../story/battles')]).then(([{ CardGame }, { BATTLES }]) => {
      if (cancelled || !host.current) return;
      const spec = BATTLES[props.battle];
      if (!spec) {
        console.error(`[battle] 未知战斗 ${props.battle}`);
        setError(true);
        setLoading(false);
        return;
      }
      host.current.innerHTML = CardGame.HTML_TEMPLATE;
      resetBattleFlags();
      spec.setup?.();
      const assisted = settings.value.battleAssist;
      const config = { ...assistedConfig(spec.config, assisted), tutorial: tutorialRun, restartDeck };
      setAssistApplied(assisted);
      setStoryContext(config.storyContext ?? null);
      hpRef.current = { player: stat(config.player?.maxHp, 1), opponent: stat(config.opponent?.maxHp, 1) };
      game = new CardGame((data: CardGameEventData) => {
        if (!cancelled) setResult(toGameResult(data));
      }, config, spec.events, () => changePause('entry'));
      gameRef.current = game;
      game.setExperienceListener((next) => { if (!cancelled) setView(next); });
      game.setEventPresenter((el) => setLine({ name: displaySpeaker((el.name as string) ?? null), text: String(el.text ?? '') }));
      game.start();
      game.setPaused(pauseRef.current !== null);
      setLoading(false);
    }).catch((e) => {
      console.error('[battle]', e);
      if (!cancelled) { setError(true); setLoading(false); }
    });
    return () => {
      cancelled = true;
      game?.dispose();
      gameRef.current = null;
      resetBattleFlags();
    };
  }, [props.battle, attempt, tutorialRun]);

  const rememberTutorial = () => {
    if (pid) {
      try { updateExperience(pid, { tutorialComplete: true }); } catch (e) { console.warn(e); }
    }
    setGuide(false);
  };
  const finish = () => {
    if (!result || finished.current) return;
    finished.current = true;
    if (tutorialRun && result.score > 0) rememberTutorial();
    props.onFinish(result);
  };
  function changePause(location: PauseLocation) {
    if (pauseRef.current === null && location !== null) previousFocus.current = document.activeElement as HTMLElement | null;
    pauseRef.current = location;
    gameRef.current?.setPaused(location !== null);
    setPause(location);
    setPanel('menu');
    setSaveFailed(false);
  }

  function resume() {
    changePause(null);
    requestAnimationFrame(() => {
      const target = previousFocus.current;
      if (target && target !== document.body && target.isConnected && !target.closest('[inert]')) target.focus();
      else pauseButton.current?.focus();
    });
  }

  function retry(editDeck = false, returnToEntry = false) {
    setRestartDeck(editDeck ? undefined : gameRef.current?.selectedDeck ?? undefined);
    gameRef.current?.dispose();
    gameRef.current = null;
    changePause(returnToEntry ? 'entry' : null);
    setResult(null);
    setLoading(true);
    setLine(null);
    if (editDeck) { setTutorialRun(false); setGuide(false); }
    setAttempt((n) => n + 1);
  }

  function surrender() {
    const data = gameRef.current?.surrender();
    if (!data) return;
    changePause(null);
    setLine(null);
    setResult(toGameResult(data));
  }

  async function saveAndLeave() {
    if (leaving.current) return;
    const current = session.value;
    leaving.current = true;
    setSaving(true);
    setSaveFailed(false);
    try {
      const saved = await saveTo(null, tr('战前恢复点', 'Battle entry'));
      if (!saved) setSaveFailed(true);
      else if (session.value === current && route.value === 'game') {
        endSession();
        navigate('title', { replace: true });
      }
    } catch (error) {
      console.warn('[battle] Could not save battle entry', error);
      setSaveFailed(true);
    } finally {
      leaving.current = false;
      setSaving(false);
    }
  }
  const learned = !!view?.attacked && view.defended && view.endedTurn && view.turn > 1 && view.playerTurn;
  const lesson = !view?.attacked
    ? tr('① 点选「拳击」攻击。它消耗0行动，观察巨石的生命变化。', '① Play Punch. It costs 0 AP. Watch the Monolith’s HP change.')
    : !view.defended
      ? tr('② 点选「闪避」。消耗1行动获得3防御；行动不足时可结束回合积累行动。', '② Play Dodge: spend 1 AP for 3 block. End a turn to accumulate AP if needed.')
      : !view.endedTurn || view.turn === 1 || !view.playerTurn
        ? tr('③ 点击「结束回合」，观察巨石行动。防御会吸收攻击，剩余普通防御在你下次回合开始清除。', '③ End your turn and observe the enemy. Block absorbs attacks; the remainder clears at your next turn.')
        : tr('你已经学会基本操作。继续尝试连击：先用「连击」，下一次伤害翻倍。之后可以自由调整卡组。', 'Basics complete. Try Combo before an attack to double its damage. You can build your own deck in later battles.');

  function force(win: boolean) {
    const playerMax = hpRef.current.player;
    const oppMax = hpRef.current.opponent;
    gameRef.current?.dispose();
    setLine(null);
    setResult({
      score: win ? 1 : 0,
      turn: 1,
      totalTurns: 1,
      player: { hp: win ? playerMax : 0, maxHp: playerMax },
      opponent: { hp: win ? 0 : oppMax, maxHp: oppMax },
    });
  }

  useKeys((e) => {
    if (e.key === 'Escape') {
      if (!e.repeat && !loading && !pause) changePause('battle');
      return true;
    }
    if (pause) return false;
    if (line && (e.key === 'Enter' || e.key === ' ')) {
      setLine(null);
      return true;
    }
    if (result && (e.key === 'Enter' || e.key === ' ')) {
      if ((document.activeElement as HTMLElement)?.closest('.battle-result button')) return false;
      finish();
      return true;
    }
    // Keep native focus navigation and activation inside the battle; story shortcuts stay blocked.
    if (e.key === 'Tab' || e.key.startsWith('Arrow')) return false;
    if ((e.key === 'Enter' || e.key === ' ') && (document.activeElement as HTMLElement)?.closest('.battle-layer button, .battle-layer summary')) return false;
    // 战斗中屏蔽剧情快捷键
    return e.key !== 'F11';
  });

  return createPortal(
    <div class="battle-layer" data-scope>
      <div class={`battle-content ${pause === 'entry' ? 'is-entry' : ''}`} inert={pause !== null}>
        <div ref={host} class="battle-host" inert={!!line || !!result || error} />
        {!loading && <div class="battle-tools">
          <button ref={pauseButton} class="btn" onClick={() => changePause('battle')} title="Esc">{tr('暂停', 'Pause')}</button>
          {!line && !result && !error && <>
            <details><summary>{tr('战斗规则', 'Battle rules')}</summary><div><BattleRules /></div></details>
            {assistApplied && <span class="assist-badge">{tr('战斗辅助：生命+50%，每轮行动补充+1', 'Assist: +50% HP, +1 AP replenishment')}</span>}
          </>}
        </div>}
        {!loading && !line && !result && !error && <>
          {storyContext && view?.phase === 'play' && <aside class="battle-choice-context" aria-label={tr('选择带来的力量', 'Power earned through your choice')}>
            <strong>{storyContext.title}</strong><p>{storyContext.description}</p>
            <p class="muted">{tr('编入卡组后开局优先抽取；可自由调整。', 'Include the technique to draw it first. Your deck remains editable.')}</p>
          </aside>}
          {guide && view?.phase === 'play' && <aside class="battle-guide" aria-label={tr('首战教学', 'First battle tutorial')}>
            <strong>{tr('光泠 · 一起试试看', 'Elyra · Let’s try together')}</strong><p aria-live="polite">{lesson}</p>
            {learned ? <button class="btn primary" onClick={rememberTutorial}>{tr('完成教学，继续战斗', 'Finish tutorial')}</button>
              : <button class="btn small" onClick={() => { rememberTutorial(); setTutorialRun(false); }}>{tr('跳过教学，自由组牌', 'Skip tutorial and build a deck')}</button>}
          </aside>}
          {!!view?.log.length && <details class="battle-log"><summary>{tr('结算记录', 'Combat log')} ({view.log.length})</summary><ol>{view.log.map((message, i) => <li key={i}>{message}</li>)}</ol></details>}
        </>}
        {loading && !result && <div class="battle-loading">{t('battle.loading')}</div>}
        {error && <div class="battle-result"><h2>{tr('战斗未能载入', 'Battle could not load')}</h2><button class="btn primary" onClick={() => retry()}>{tr('重试载入', 'Retry loading')}</button></div>}
        {line && (
          <div class="battle-line" onClick={() => setLine(null)} role="dialog" aria-live="polite">
            <div class="dialog-box">
              {line.name && <div class="speaker">{line.name}</div>}
              <p class="line-text">{line.text}</p>
              <span class="hint">{t('game.clickToContinue')}</span>
            </div>
          </div>
        )}
        {dev && !result && !loading && !error && (
          <div class="battle-dev">
            <button type="button" class="btn primary" onClick={() => force(true)}>{t('battle.devWin')}</button>
            <button type="button" class="btn" onClick={() => force(false)}>{t('battle.devLose')}</button>
          </div>
        )}
        {result && !line && (
          <div class={`battle-result ${result.score > 0 ? 'win' : 'lose'}`} data-scope>
            <h2>{result.score > 0 ? t('battle.victory') : t('battle.defeat')}</h2>
            {result.score <= 0 && <>
              <p>{tr('重试或返回战前可以保留当前剧情位置。选择「继续」后，剧情将按战败结果推进。', 'Retry or return to battle entry to stay at this point. Continue to apply the defeat to the story.')}</p>
              {firstTrial && <p class="battle-defeat-tip">{tr('巨石初战提示：拳击不消耗行动点。巨石手里有攻击牌时，可以留 1 行动用闪避挡伤。', 'First trial tip: Punch costs no AP. When the Monolith is holding attacks, save 1 AP for Dodge to block damage.')}</p>}
              <button class="btn primary" onClick={() => retry()}>{tr('立即重试', 'Retry battle')}</button>
              <button class="btn" onClick={() => retry(true)}>{tr('调整卡组并重试', 'Edit deck and retry')}</button>
              <button class="btn" onClick={() => retry(true, true)}>{tr('返回战前', 'Back to battle entry')}</button>
              {!settings.value.battleAssist && <button class="btn" onClick={() => { updateSettings({ battleAssist: true }); retry(); }}>{tr('开启战斗辅助并重试', 'Enable assist and retry')}</button>}
            </>}
            <button class="btn primary" onClick={finish} autofocus>
              {t('battle.continue')}
            </button>
          </div>
        )}
      </div>
      {pause && <Modal
        key={panel}
        title={panel === 'settings' ? t('settings.title') : panel === 'rules' ? tr('战斗规则', 'Battle rules')
          : pause === 'entry' ? tr('战前', 'Battle entry') : tr('战斗暂停', 'Battle paused')}
        class={`battle-pause ${panel === 'settings' ? 'battle-pause-settings' : ''}`}
        onClose={() => {
          if (leaving.current) return;
          if (panel === 'menu') resume();
          else setPanel('menu');
        }}
      >
        {panel === 'menu' && <div class="battle-pause-actions">
          {pause === 'entry' && <p>{tr('你还在这场战斗的入口。可以重新进入选牌，也可以保存后离开。', 'You are at the battle entry. Return to deck selection or save and leave.')}</p>}
          <button class="btn primary" onClick={resume}>{pause === 'entry' ? tr('回到选牌', 'Back to deck selection') : tr('继续当前战斗', 'Resume battle')}</button>
          <button class="btn" onClick={() => setPanel('rules')}>{tr('战斗规则', 'Battle rules')}</button>
          <button class="btn" onClick={() => setPanel('settings')}>{t('settings.title')}</button>
          {pause === 'battle' && !error && <button class="btn" onClick={() => setPanel('restart')}>{tr('重开本战', 'Restart battle')}</button>}
          {!result && !error && <button class="btn danger" onClick={() => setPanel('surrender')} disabled={loading}>{tr('认输', 'Surrender')}</button>}
          <button class="btn" onClick={() => setPanel('exit')}>{tr('保存并返回标题', 'Save and return to title')}</button>
        </div>}
        {panel === 'rules' && <BattleRules />}
        {panel === 'settings' && <Suspense fallback={<p>{t('game.loading')}</p>}><SettingsPanel inBattle /></Suspense>}
        {(panel === 'restart' || panel === 'surrender' || panel === 'exit') && <>
          <p>{panel === 'restart'
            ? gameRef.current?.selectedDeck
              ? tr('当前回合进度会清除，使用本次卡组从本战开始处重来。', 'Your current turns will be reset. Start this battle again with the current deck.')
              : tr('返回本场选牌，清除未确认的卡组修改。', 'Return to deck selection and discard any unconfirmed changes.')
            : panel === 'surrender'
              ? tr('认输后进入战败结算，可以重试。选择继续剧情后，才会应用战败结果。', 'Surrender opens the defeat screen. You can retry or continue the story with a defeat.')
              : tr('保存战斗入口到自动存档后返回标题。下次继续会从本战开始处进入，当前回合和未确认的结算将清除。', 'Save the battle entry to an autosave and return to the title. Continue will restart this battle. Current turns and any unconfirmed outcome will be cleared.')}</p>
          {saveFailed && panel === 'exit' && <p role="alert">{tr('未能保存战前恢复点。战斗仍处于暂停状态。', 'The battle entry could not be saved. This battle is still paused.')}</p>}
          <div class="row end wrap">
            <button class="btn" disabled={saving} onClick={() => setPanel('menu')}>{t('common.back')}</button>
            {panel === 'restart' && <button class="btn primary" onClick={() => retry(!gameRef.current?.selectedDeck)}>{tr('确认重开', 'Confirm restart')}</button>}
            {panel === 'surrender' && <button class="btn danger" onClick={surrender}>{tr('确认认输', 'Confirm surrender')}</button>}
            {panel === 'exit' && <button class="btn primary" disabled={saving} onClick={() => void saveAndLeave()}>
              {saving ? tr('正在保存…', 'Saving…') : tr('保存并退出', 'Save and exit')}
            </button>}
          </div>
        </>}
      </Modal>}
    </div>,
    document.body,
  );
}
