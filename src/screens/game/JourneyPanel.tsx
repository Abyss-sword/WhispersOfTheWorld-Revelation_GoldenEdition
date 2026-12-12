import type { GameSession, SessionSnapshot } from '../../engine/session';
import { chapterContext } from '../../story/journey';
import { tr } from '../../app/i18n';
import { ACHIEVEMENT_BY_ID } from '../../data/achievements';
import { navigate } from '../../app/router';
import { endSession } from '../../app/game';

export function JourneySummary({ snapshot }: { snapshot: SessionSnapshot }) {
  const context = chapterContext(snapshot.visual.sceneId);
  const choices = snapshot.backlog.filter((line) => line.kind === 'choice').slice(-3);
  if (!context) return null;
  return <div class="journey-summary">
    <strong>{tr('旅程回顾', 'Journey recap')}</strong><p>{context.recap}</p>
    <p><b>{tr('当前目标：', 'Current goal: ')}</b>{context.goal}</p>
    {!!choices.length && <details><summary>{tr('最近的选择', 'Recent choices')}</summary><ul>{choices.map((choice, i) => <li key={i}>{choice.text}</li>)}</ul></details>}
  </div>;
}

export function EndingCard({ s }: { s: GameSession }) {
  const ending = s.endingId ? ACHIEVEMENT_BY_ID.get(s.endingId) : null;
  const choices = s.backlog.value.filter((line) => line.kind === 'choice').slice(-5);
  return <div class="the-end"><article class="ending-card">
    <span>{ending ? tr('结局已收录', 'Ending recorded') : tr('旅程暂告一段落', 'This path has ended')}</span>
    <h2>{ending ? ending.name : tr('此路的终点', 'The end of this path')}</h2>
    {ending && <p>{ending.enName}</p>}
    {!!choices.length && <><h3>{tr('这段旅程中，你曾选择', 'Along this path, you chose')}</h3><ul>{choices.map((choice, i) => <li key={i}>{choice.text}</li>)}</ul></>}
    <p>{tr('可以在故事路线中返回已经到达的分歧点。未走过的道路由你决定何时揭开。', 'Return to a visited choice in Story to explore another path. Reveal hints only when you want them.')}</p>
    <div class="row"><button class="btn primary" autofocus onClick={() => navigate('story')}>{tr('返回分歧，探索其他道路', 'Explore another path')}</button>
      <button class="btn" onClick={() => { endSession(); navigate('title', { replace: true }); }}>{tr('回到标题', 'Return to title')}</button></div>
  </article></div>;
}
