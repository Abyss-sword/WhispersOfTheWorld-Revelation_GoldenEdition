import { useEffect, useState } from 'preact/hooks';
import { t, tr, formatDate } from '../app/i18n';
import { confirm } from '../app/dialog';
import { navigate } from '../app/router';
import { recallRoute, restoreRouteReturn, session, latest } from '../app/game';
import { activeProfileId, profileStore } from '../engine/profiles';
import { readRoutePoint, readRouteReturn, routeRevision } from '../engine/route-checkpoints';
import { readSave } from '../engine/saves';
import { settings } from '../engine/settings';
import { toast } from '../app/toast';
import { bgUrl } from '../engine/assets';
import { FLOW_NODE_H, FLOW_NODE_W, sceneChart, visitedScenes, viewedNodes, branchHints, type ChartNode, type RouteMap, type SceneChart } from '../story/route-view';
import { Screen, uiClick } from '../ui/kit';
import { JourneySummary } from './game/JourneyPanel';
import './story-map.css';

function Flow({ chart, active, onPick, onJump }: { chart: SceneChart; active: string | null; onPick: (id: string | null) => void; onJump: (node: ChartNode) => void }) {
  const at = new Map(chart.nodes.map((n) => [n.id, n]));
  return (
    <div class="flow-board" style={{ width: `${chart.width}px`, height: `${chart.height}px` }}>
      <svg class="flow-arrows" width={chart.width} height={chart.height} aria-hidden="true">
        <defs>
          <marker id="flow-arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill="#e8cc96" />
          </marker>
        </defs>
        {chart.edges.map((e) => {
          const a = at.get(e.from);
          const b = at.get(e.to);
          if (!a || !b) return null;
          const x1 = a.left + FLOW_NODE_W / 2;
          const y1 = a.top + FLOW_NODE_H;
          const x2 = b.left + FLOW_NODE_W / 2;
          const y2 = b.top;
          const mid = y2 > y1 ? (y1 + y2) / 2 : y1 + 36;
          const d = y2 > y1
            ? `M ${x1} ${y1} C ${x1} ${mid}, ${x2} ${mid}, ${x2} ${y2 - 2}`
            : `M ${x1} ${y1} C ${x1 + 80} ${y1 + 40}, ${x2 + 80} ${y2 - 40}, ${x2} ${y2}`;
          return <path key={`${e.from}-${e.to}`} d={d} markerEnd="url(#flow-arrow)" />;
        })}
      </svg>
      {chart.nodes.map((n) => {
        return (
          <button
            key={n.id}
            type="button"
            class={`flow-pill ${n.kind}${active === n.id ? ' on' : ''}`}
            style={{ left: `${n.left}px`, top: `${n.top}px`, width: `${FLOW_NODE_W}px`, height: `${FLOW_NODE_H}px` }}
            aria-pressed={active === n.id}
            onFocus={() => onPick(n.id)}
            onClick={() => onPick(n.id)}
            onDblClick={() => onJump(n)}
          >
            <span class="flow-face">{n.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function Detail({ node, onScene, onJump }: { node: ChartNode | null; onScene: (id: string) => void; onJump: (node: ChartNode) => void }) {
  if (!node) return <p class="story-detail-empty">{tr('单击任意节点查看详情，再选择是否从这里继续。', 'Select a node to inspect it, then choose whether to continue from there.')}</p>;
  const pid = activeProfileId.value;
  const point = pid ? readRoutePoint(pid, node.jumpId) : null;
  return (
    <article class="story-detail-card" aria-live="polite">
      <h2>{node.full}</h2>
      <p>{node.summary || tr('这里记录了你已经到达的选择。', 'A choice you have already reached.')}</p>
      <p class="muted">{point ? tr(`恢复点：${formatDate(point.at)}。将恢复当时的剧情与背包。`, `Checkpoint: ${formatDate(point.at)}. Restores the story and inventory from that moment.`) : tr('此处没有完整检查点。可选择附近节点或读取已有存档。', 'No complete checkpoint here. Choose a nearby node or load a save.')}</p>
      <div class="story-detail-actions"><button class="btn primary" disabled={!point && !settings.value.debug} onClick={() => onJump(node)}>{t('story.jump')}</button></div>
      {node.sceneId && (
        <div class="story-detail-actions">
          <button class="btn" onClick={() => onScene(node.sceneId!)}>{t('story.gotoScene')}</button>
        </div>
      )}
    </article>
  );
}

export function StoryMap() {
  const store = profileStore();
  void store?.revision.value;
  void routeRevision.value;
  const walked = store?.experiencedNodes() ?? new Set<string>();
  const pid = activeProfileId.value;
  const last = latest();
  const snapshot = session.value?.snapshot() ?? (pid && last ? readSave(pid, last.slot) : null);
  const returnPoint = pid ? readRouteReturn(pid) : null;
  const [busy, setBusy] = useState(false);
  const [map, setMap] = useState<RouteMap | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void import('../story/route-map.json').then((m) => {
      if (live) setMap(m.default as RouteMap);
    });
    return () => {
      live = false;
    };
  }, []);

  const visited = map ? viewedNodes(map, walked, settings.value.debug) : walked;
  const scenes = map ? visitedScenes(map, visited).filter((scene) => sceneChart(map, scene.id, visited).nodes.length > 0) : [];
  const current = scenes.find((s) => s.id === picked)?.id ?? scenes.find((s) => s.id === snapshot?.visual.sceneId)?.id ?? scenes[0]?.id ?? null;
  const chart = map && current ? sceneChart(map, current, visited) : null;
  const selected = chart?.nodes.find((n) => n.id === active) ?? null;
  const hints = map && current ? branchHints(map, current, visited) : [];

  useEffect(() => {
    if (!chart || !map) return;
    const choice = snapshot?.backlog.filter((line) => line.kind === 'choice' && line.sceneId === current && line.id).at(-1);
    const block = choice ? map.blocks.find((b) => b.scene === current && b.tail === choice.id) : null;
    setActive(chart.nodes.find((n) => n.kind === 'choice' && n.jumpId === block?.id)?.id ?? null);
  }, [current, map]);

  async function jump(node: ChartNode) {
    if (busy) return;
    uiClick();
    const pid = activeProfileId.value;
    const saved = pid ? readRoutePoint(pid, node.jumpId) : null;
    if (!saved && !settings.value.debug) return;
    const note = tr(' 当前进度会另存为“回跳前的进度”，可以返回。', ' Your current progress will be preserved as a return point.');
    const ok = await confirm((saved ? t('story.confirm', { title: node.full }) : t('story.confirmFresh', { title: node.full })) + note, { confirmLabel: t('story.jump') });
    if (!ok) return;
    setBusy(true);
    try { await recallRoute(node.jumpId); }
    catch { toast(tr('无法保存恢复点，未执行回跳。请先导出备份或释放存储空间。', 'Could not preserve your return point. No jump was made. Export a backup or free storage first.'), 'error'); }
    finally { setBusy(false); }
  }

  return (
    <Screen title={t('story.title')} onBack={() => navigate(session.value ? 'game' : 'title')} bg={bgUrl('sc1.2/1-2-1.webp')} class="story-screen">
      {snapshot && <details class="story-recap"><summary>{tr('当前进度与旅程回顾', 'Current progress and recap')}</summary><JourneySummary snapshot={snapshot} /></details>}
      {returnPoint && <button class="btn small route-return" disabled={busy} onClick={async () => {
        if (await confirm(tr(`回到 ${formatDate(returnPoint.at)} 回跳前保存的进度？`, `Restore the return point saved at ${formatDate(returnPoint.at)}?`))) await restoreRouteReturn();
      }}>{tr('恢复回跳前的进度', 'Restore pre-jump progress')}</button>}
      {!map ? (
        <p class="story-empty">{t('game.loading')}</p>
      ) : scenes.length === 0 ? (
        <p class="story-empty">{t('story.empty')}</p>
      ) : (
        <>
          <p class="progress-line">{tr(`本章显示 ${chart?.nodes.length ?? 0} 个已走过的节点。单击查看，右侧按钮继续；双击也可快速进入确认。`, `${chart?.nodes.length ?? 0} visited nodes. Select one, then use Continue here. Double-click is also available.`)}</p>
          <div class="story-layout">
            <nav class="story-scenes" aria-label={t('story.scenes')}>
              {scenes.map((s) => (
                <button key={s.id} class={s.id === current ? 'on' : ''} onClick={() => setPicked(s.id)} aria-current={s.id === current ? 'true' : undefined}>
                  {s.title}
                </button>
              ))}
            </nav>
            <div class="story-flow">
              {chart && chart.nodes.length > 0 && <Flow chart={chart} active={active} onPick={setActive} onJump={(node) => void jump(node)} />}
            </div>
            <aside class="story-detail" aria-label={t('story.title')}>
              <Detail node={selected} onScene={setPicked} onJump={(node) => void jump(node)} />
              {!!hints.length && <details class="branch-hints" key={current}><summary>{tr('本章仍有另一种可能', 'There are other possibilities here')}</summary>
                <p>{tr('以下只提示你已经到达过的分歧，不展示未知结局。', 'These hints concern choices already reached, without revealing endings.')}</p>
                {hints.map((hint) => <details key={hint.id}><summary>{hint.prompt}</summary><p>{tr('尚未走过的选项（可能需要不同的持牌或剧情条件）：', 'Unexplored options (may require different cards or story conditions):')}</p><ul>{hint.options.map((option) => <li key={option}>{option}</li>)}</ul></details>)}
              </details>}
            </aside>
          </div>
        </>
      )}
    </Screen>
  );
}
