import { useEffect, useRef, useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import { navigate } from '../app/router';
import { t, tr } from '../app/i18n';
import { useKeys } from '../app/input';
import { settings } from '../engine/settings';
import { profileStore } from '../engine/profiles';
import { resetBattleFlags } from '../engine/battles';
import { assistedConfig } from '../minigames/card_game/experience';
import { endlessFoe } from '../minigames/card_game/endless';
import { CARD_TEMPLATES } from '../minigames/card_game/data/CardData';
import type { CardGame } from '../minigames/card_game/CardGame';
import type { CardGameEventData } from '../minigames/types';

const BASICS = ['punch', 'dodge', 'parry', 'hook', 'combo'];

function pool(): Record<string, number> {
  const ids = new Set(profileStore()?.unlockedCards() ?? []);
  for (const id of BASICS) ids.add(id);
  const deck: Record<string, number> = {};
  for (const id of ids) if (CARD_TEMPLATES[id]) deck[id] = 2;
  return deck;
}

/** 主界面进入的无尽战斗。敌人倒下就换下一层，直到玩家倒下。 */
export function Endless() {
  const host = useRef<HTMLDivElement>(null);
  const gameRef = useRef<CardGame | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [result, setResult] = useState<CardGameEventData | null>(null);

  useEffect(() => {
    let game: CardGame | null = null;
    let cancelled = false;
    setLoading(true);
    setError(false);
    setResult(null);
    const first = endlessFoe(1);
    void import('../minigames/card_game/CardGame').then(({ CardGame }) => {
      if (cancelled || !host.current) return;
      host.current.innerHTML = CardGame.HTML_TEMPLATE;
      resetBattleFlags();
      const config = assistedConfig({
        endless: true,
        bgm: 'caidan',
        backgroundImage: 'sc0.1/caidan.webp',
        deckSelection: { minDeckSize: 8, maxDeckSize: 14 },
        player: { name: '你', hp: 40, maxHp: 40, actionPoints: 3, drawCount: 2, initialDrawCount: 4, deck: pool() },
        opponent: {
          name: first.name,
          hp: first.hp,
          maxHp: first.maxHp,
          actionPoints: first.actionPoints,
          drawCount: first.drawCount,
          initialDrawCount: first.initialDrawCount,
          deck: first.deck,
        },
      }, settings.value.battleAssist);
      game = new CardGame((data) => { if (!cancelled) setResult(data); }, config, [], () => navigate('title'));
      gameRef.current = game;
      game.start();
      setLoading(false);
    }).catch((e) => {
      console.error('[endless]', e);
      if (!cancelled) { setError(true); setLoading(false); }
    });
    return () => {
      cancelled = true;
      game?.dispose();
      gameRef.current = null;
      resetBattleFlags();
    };
  }, [attempt]);

  useKeys((e) => {
    if (e.key === 'Escape' && !result) {
      gameRef.current?.dispose();
      navigate('title');
      return true;
    }
    return false;
  });

  const cleared = result?.layersCleared ?? 0;
  return createPortal(
    <div class="battle-layer" data-scope>
      <div class="battle-content">
        <div ref={host} class="battle-host" inert={!!result || error} />
        {loading && !result && <div class="battle-loading">{t('battle.loading')}</div>}
        {error && (
          <div class="battle-result">
            <h2>{tr('战斗未能载入', 'Battle could not load')}</h2>
            <button class="btn primary" onClick={() => setAttempt((n) => n + 1)}>{tr('重试载入', 'Retry loading')}</button>
          </div>
        )}
        {result && (
          <div class="battle-result lose" data-scope>
            <h2>{tr('你倒下了', 'You fell')}</h2>
            <p>{tr(`这一次突破了 ${cleared} 层。下一层会更强，挑战没有尽头。`, `You broke through ${cleared} layers. The next one is stronger, and there is no last layer.`)}</p>
            <button class="btn primary" onClick={() => setAttempt((n) => n + 1)}>{tr('再来一次', 'Try again')}</button>
            <button class="btn" onClick={() => navigate('title')}>{tr('回到主界面', 'Back to the title')}</button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
