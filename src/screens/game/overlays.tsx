import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { GameSession } from '../../engine/session';
import { CARD_TEMPLATES } from '../../minigames/card_game/data/CardData';
import { Modal } from '../../ui/kit';
import { t } from '../../app/i18n';
import { cardName } from '../../app/game';

export function Backlog({ session, onClose }: { session: GameSession; onClose: () => void }) {
  const list = session.backlog.value;
  const end = useRef<HTMLLIElement>(null);
  useEffect(() => end.current?.scrollIntoView({ block: 'end' }), []);
  return (
    <Modal title={t('log.title')} onClose={onClose} wide class="backlog">
      {list.length === 0 ? (
        <p class="muted">{t('log.empty')}</p>
      ) : (
        <ol class="log-list" tabIndex={0}>
          {list.map((e, i) => (
            <li key={i} class={`log-entry ${e.kind}`} ref={i === list.length - 1 ? end : undefined}>
              {e.kind === 'choice' ? (
                <span class="log-choice">
                  {t('log.choice')} ▸ {e.text}
                </span>
              ) : (
                <>
                  {e.speaker && <span class="log-speaker">{e.speaker}</span>}
                  <span class="log-text">{e.text}</span>
                </>
              )}
            </li>
          ))}
        </ol>
      )}
    </Modal>
  );
}

export type MenuAction = 'resume' | 'save' | 'load' | 'log' | 'settings' | 'help' | 'title';

export function GameMenu({ onAction }: { onAction: (a: MenuAction) => void }) {
  const items: [MenuAction, string][] = [
    ['resume', t('common.back')],
    ['save', t('game.save')],
    ['load', t('game.load')],
    ['log', t('game.log')],
    ['settings', t('game.settings')],
    ['help', t('keys.title')],
    ['title', t('game.title')],
  ];
  return (
    <Modal onClose={() => onAction('resume')} class="game-menu">
      <nav class="menu-col">
        {items.map(([a, label], i) => (
          <button key={a} class={`menu-item ${a === 'title' ? 'danger' : ''}`} onClick={() => onAction(a)} data-autofocus={i === 0 ? true : undefined}>
            {label}
          </button>
        ))}
      </nav>
    </Modal>
  );
}

export function Help({ onClose }: { onClose: () => void }) {
  const rows: [string, string, string][] = [
    [t('keys.advance'), 'Enter / Space / Click / Wheel ↓', 'A'],
    [t('keys.rollback'), 'Backspace / ← / PageUp', 'LB'],
    [t('keys.auto'), 'A', 'X'],
    [t('keys.skip'), 'Tab / Ctrl', 'RB'],
    [t('keys.log'), 'L / Wheel ↑', 'Y'],
    [t('keys.qsave'), 'F5', ''],
    [t('keys.qload'), 'F9', ''],
    [t('keys.hide'), 'H / Delete', 'Back'],
    [t('keys.menu'), 'Esc / Right click', 'Start / B'],
    [t('keys.choices'), '1 – 9 / ↑ ↓', 'D-pad'],
    [t('keys.fullscreen'), 'F11', ''],
    [t('keys.help'), 'F1 / ?', ''],
  ];
  return (
    <Modal title={t('keys.title')} onClose={onClose} class="help">
      <table class="keys">
        <thead>
          <tr>
            <th />
            <th>⌨</th>
            <th>🎮</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([what, kb, pad]) => (
            <tr key={what}>
              <th scope="row">{what}</th>
              <td>
                <kbd>{kb}</kbd>
              </td>
              <td>{pad && <kbd>{pad}</kbd>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Modal>
  );
}

export function DebugPanel({ session, onClose }: { session: GameSession; onClose: () => void }) {
  const scenes = session.engine.sceneIds();
  const v = session.visual.value;
  const b = session.beat.value;
  const [scene, setScene] = useState(v.sceneId ?? scenes[0]);
  const stitches = useMemo(() => session.engine.stitchesOf(scene), [scene]);
  const [node, setNode] = useState('');
  const [card, setCard] = useState(Object.keys(CARD_TEMPLATES)[0]);
  const inv = session.inventory.value;
  return (
    <Modal title={t('debug.title')} onClose={onClose} wide class="debug">
      <p class="mono">
        {t('debug.current')}: {v.sceneId}.{b.kind !== 'end' ? b.meta.id : 'END'} · {b.kind}
        {b.kind !== 'end' && b.meta.alias ? ` (alias ${b.meta.alias})` : ''}
      </p>
      <div class="row">
        <label>
          {t('debug.scene')}
          <select value={scene} onChange={(e) => (setScene((e.target as HTMLSelectElement).value), setNode(''))}>
            {scenes.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          {t('debug.node')}
          <input list="debug-stitches" value={node} onInput={(e) => setNode((e.target as HTMLInputElement).value)} placeholder={stitches[0]} />
          <datalist id="debug-stitches">
            {stitches.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </label>
        <button
          class="btn primary"
          onClick={() => {
            session.jump(node ? `${scene}.${node}` : scene);
            onClose();
          }}
        >
          {t('debug.jump')}
        </button>
      </div>
      <h3>{t('debug.inventory')}</h3>
      <ul class="debug-inv">
        {Object.entries(inv).map(([id, n]) => (
          <li key={id}>
            {cardName(id)} <code>{id}</code> ×{n}
            <button class="btn small ghost" onClick={() => session.removeCard(id, 1)}>
              −
            </button>
            <button class="btn small ghost" onClick={() => session.addCard(id, 1)}>
              +
            </button>
          </li>
        ))}
      </ul>
      <div class="row">
        <select value={card} onChange={(e) => setCard((e.target as HTMLSelectElement).value)}>
          {Object.keys(CARD_TEMPLATES).map((id) => (
            <option key={id} value={id}>
              {cardName(id)} ({id})
            </option>
          ))}
        </select>
        <button class="btn" onClick={() => session.addCard(card, 1)}>
          {t('debug.addCard')}
        </button>
      </div>
    </Modal>
  );
}
