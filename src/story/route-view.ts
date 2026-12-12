/** 玩家路线图的数据结构，与 tools/story/graph.ts 写出的 route-map.json 一致 */

export interface RouteBlock {
  id: string;
  scene: string;
  head: string;
  tail: string;
  size: number;
  title: string;
  /** 这一段里的几句对白，路线图不再直接引用 */
  lines?: string[];
  /** 剧本 #memory 标出的短名和一句简介 */
  memory?: { label: string; summary: string };
  battle: boolean;
  video: boolean;
  outs: { to: string | null; label: string | null; end: boolean }[];
}

export interface RouteMap {
  scenes: { id: string; title: string; entry: string }[];
  blocks: RouteBlock[];
}

export interface RouteBranch {
  label: string | null;
  end: boolean;
  /** 已经在图上展开过（汇合或回路） */
  refId: string | null;
  refTitle: string | null;
  sceneId: string | null;
  sceneTitle: string | null;
  node: RouteNode | null;
}

export interface RouteNode {
  block: RouteBlock;
  branches: RouteBranch[];
}

export interface SceneRoute {
  root: RouteNode | null;
  extra: RouteNode[];
}

const emptyBranch = (label: string | null, patch: Partial<RouteBranch>): RouteBranch => ({
  label,
  end: false,
  refId: null,
  refTitle: null,
  sceneId: null,
  sceneTitle: null,
  node: null,
  ...patch,
});

/** 多个场景共用的节点名。这类名字必须带场景前缀才算经过，避免一幕点亮另一幕 */
function ambiguousStitches(map: RouteMap): Set<string> {
  const counts = new Map<string, number>();
  const bump = (name: string) => counts.set(name, (counts.get(name) ?? 0) + 1);
  for (const b of map.blocks) {
    bump(b.head);
    if (b.tail !== b.head) bump(b.tail);
  }
  return new Set([...counts].filter(([, n]) => n > 1).map(([name]) => name));
}

function seen(visited: ReadonlySet<string>, scene: string, stitch: string, ambiguous: ReadonlySet<string>): boolean {
  if (visited.has(`${scene}.${stitch}`)) return true;
  return !ambiguous.has(stitch) && visited.has(stitch);
}

/**
 * 一个场景里，玩家已经经过的段落。
 * 没走过的分支不出现；汇合到已画出的段落时只留一个引用，避免回路无限展开。
 */
export function sceneRoute(map: RouteMap, sceneId: string, visited: ReadonlySet<string>): SceneRoute {
  const scene = map.scenes.find((s) => s.id === sceneId);
  const byId = new Map(map.blocks.map((b) => [b.id, b]));
  const ambiguous = ambiguousStitches(map);
  const passed = (block: RouteBlock, stitch: string) => seen(visited, block.scene, stitch, ambiguous);
  const shown = new Set<string>();

  function walk(id: string): RouteNode | null {
    const block = byId.get(id);
    if (!block || block.scene !== sceneId || !passed(block, block.head) || shown.has(id)) return null;
    shown.add(id);
    const branches: RouteBranch[] = [];
    for (const e of block.outs) {
      if (e.end || !e.to) {
        if (e.end && passed(block, block.tail)) branches.push(emptyBranch(e.label, { end: true }));
        continue;
      }
      const target = byId.get(e.to);
      if (!target || !passed(target, target.head)) continue;
      if (target.scene !== sceneId) {
        const title = map.scenes.find((s) => s.id === target.scene)?.title ?? target.scene;
        branches.push(emptyBranch(e.label, { sceneId: target.scene, sceneTitle: title }));
        continue;
      }
      if (shown.has(target.id)) {
        branches.push(emptyBranch(e.label, { refId: target.id, refTitle: target.title || target.head }));
        continue;
      }
      const node = walk(target.id);
      if (node) branches.push(emptyBranch(e.label, { node }));
    }
    return { block, branches };
  }

  const root = scene ? walk(scene.entry) : null;
  const extra: RouteNode[] = [];
  for (const b of map.blocks) {
    if (b.scene !== sceneId || !passed(b, b.head) || shown.has(b.id)) continue;
    const node = walk(b.id);
    if (node) extra.push(node);
  }
  return { root, extra };
}

export function visitedScenes(map: RouteMap, visited: ReadonlySet<string>): { id: string; title: string }[] {
  const ambiguous = ambiguousStitches(map);
  const seenIds = new Set<string>();
  for (const b of map.blocks) if (seen(visited, b.scene, b.head, ambiguous)) seenIds.add(b.scene);
  return map.scenes.filter((s) => seenIds.has(s.id)).map(({ id, title }) => ({ id, title }));
}

/** 开发者透镜：只在画面上把全部路线画出来，不写进档案。 */
export function viewedNodes(map: RouteMap, walked: ReadonlySet<string>, revealAll: boolean): Set<string> {
  if (!revealAll) return new Set(walked);
  const all = new Set(walked);
  for (const scene of map.scenes) all.add(scene.id);
  for (const block of map.blocks) {
    all.add(block.scene);
    all.add(block.head);
    all.add(block.tail);
    all.add(block.id);
  }
  return all;
}

export type FlowKind = 'choice' | 'option' | 'game' | 'event';
/** Hints expose reached choices, never unseen destination content. */
export function branchHints(map: RouteMap, sceneId: string, visited: ReadonlySet<string>): { id: string; prompt: string; options: string[] }[] {
  const ambiguous = ambiguousStitches(map);
  const byId = new Map(map.blocks.map((block) => [block.id, block]));
  return map.blocks.filter((block) => block.scene === sceneId && seen(visited, block.scene, block.head, ambiguous) && seen(visited, block.scene, block.tail, ambiguous)).flatMap((block) => {
    if (block.outs.filter((edge) => edge.label && !SYSTEM_CHOICE.test(edge.label)).length < 2) return [];
    const options = block.outs.filter((edge) => {
      const target = edge.to ? byId.get(edge.to) : null;
      return edge.label && !SYSTEM_CHOICE.test(edge.label) && target && !seen(visited, target.scene, target.head, ambiguous);
    }).map((edge) => edge.label!);
    return options.length ? [{ id: block.id, prompt: plain(block.lines?.at(-1) ?? block.title), options }] : [];
  });
}

export interface ChartNode {
  id: string;
  kind: FlowKind;
  /** 流程图上的短标题 */
  label: string;
  /** 右侧标题，用完整说法 */
  full: string;
  summary: string;
  jumpId: string;
  sceneId: string | null;
  left: number;
  top: number;
}

export interface SceneChart {
  nodes: ChartNode[];
  edges: { from: string; to: string }[];
  width: number;
  height: number;
}

const SYSTEM_CHOICE = /重新挑战|重新战斗|重新接受|请重新|开挂|YOU ARE DEAD|退出游戏|再次挑战|回到终章/;
const COL_W = 304;
const ROW_H = 132;
export const FLOW_NODE_W = 268;
export const FLOW_NODE_H = 58;

function plain(line: string): string {
  return line.replace(/^[^：]{1,12}：/, '').trim();
}

function clip(text: string, n: number): string {
  const s = text.replace(/\s+/g, ' ').replace(/[。！？…]+$/g, '').trim();
  const chars = [...s];
  return chars.length <= n ? s : `${chars.slice(0, n - 1).join('')}…`;
}

function gameLabel(block: RouteBlock): string {
  const named: Record<string, string> = {
    'chapter_0_scene_1_0.test_game1': '巨石的考验',
    'chapter_0_scene_1_0.test_game2': '巨石的终极考验',
    'chapter_0_scene_2_0.test_game3': '巫婆的考验',
    'chapter_0_scene_2_1.test_game1': '遭遇追兵',
    'chapter_0_scene_2_1.test_game4': '国王',
    'chapter_0_scene_3_0.test_game4': '梅菲斯特',
    'chapter_0_scene_3_0.test_game5': '恶鬼',
    'chapter_0_scene_3_0.test_game6': '恶魂',
    'chapter_0_scene_4_0.test_game8': '灾厄之主',
    'chapter_0_scene_4_0.ending_32_5': '灾厄之主',
  };
  return named[block.id] ?? clip(block.title || '小游戏', 12);
}

function designedChoices(block: RouteBlock): { to: string | null; label: string; end: boolean }[] {
  return block.outs.filter((o): o is { to: string | null; label: string; end: boolean } => !!o.label && !SYSTEM_CHOICE.test(o.label));
}

function storyBranches(node: RouteNode): RouteBranch[] {
  return node.branches.filter((b) => b.label && !SYSTEM_CHOICE.test(b.label));
}

function kindOf(node: RouteNode): 'choice' | 'game' | 'event' | null {
  if (node.block.battle) return 'game';
  const designed = designedChoices(node.block);
  if (designed.length >= 2 && storyBranches(node).length > 0) return 'choice';
  if (node.block.memory) return 'event';
  return null;
}

interface Draft {
  id: string;
  kind: FlowKind;
  label: string;
  full: string;
  summary: string;
  jumpId: string;
  sceneId: string | null;
}

/**
 * 一章里玩家已经走过的流程图。
 * 直线对白收进节点的陈述；图上只留选择、小游戏和关键事件。
 */
export function sceneChart(map: RouteMap, sceneId: string, visited: ReadonlySet<string>): SceneChart {
  const route = sceneRoute(map, sceneId, visited);
  const drafts: Draft[] = [];
  const edges: { from: string; to: string }[] = [];
  const owner = new Map<string, string>();
  const emitted = new Set<string>();

  function push(d: Draft, absorbed: string[]): void {
    drafts.push(d);
    emitted.add(d.id);
    owner.set(d.jumpId, d.id);
    for (const id of absorbed) owner.set(id, d.id);
  }

  function resolve(blockId: string): string | null {
    if (emitted.has(blockId)) return blockId;
    return owner.get(blockId) ?? null;
  }

  function link(from: string | null, to: string): void {
    if (from) edges.push({ from, to });
  }

  function walk(start: RouteNode | null, from: string | null): void {
    let cur = start;
    let pending: string[] = [];
    let absorbed: string[] = [];
    let incoming = from;
    const guard = new Set<string>();
    while (cur) {
      if (guard.has(cur.block.id)) return;
      guard.add(cur.block.id);
      const known = resolve(cur.block.id);
      if (known && known !== incoming) {
        link(incoming, known);
        return;
      }
      const kind = kindOf(cur);
      if (!kind) {
        absorbed.push(cur.block.id);
        pending.push(...(cur.block.lines ?? []));
        const next = linearNext(cur);
        if (next) {
          cur = next;
          continue;
        }
        const gate = cur.branches.find((b) => b.sceneId || b.end || b.refId);
        if (pending.length || gate) emitTail(cur, pending, absorbed, incoming, gate ?? null);
        return;
      }
      if (kind === 'choice') {
        emitChoice(cur, absorbed, incoming);
        return;
      }
      const id = cur.block.id;
      const brief = kind === 'game' ? gameBrief(cur.block) : eventBrief(cur);
      if (!brief) return;
      push({
        id,
        kind,
        label: clip(brief.label, 12),
        full: brief.label,
        summary: brief.summary,
        jumpId: id,
        sceneId: null,
      }, absorbed);
      link(incoming, id);
      pending = [];
      absorbed = [];
      incoming = id;
      const forks = cur.branches.filter((b) => b.node || b.sceneId || b.end || b.refId);
      if (forks.length === 1 && forks[0].node && !forks[0].sceneId && !forks[0].end && !forks[0].refId) {
        cur = forks[0].node;
        continue;
      }
      for (const b of forks) {
        if (b.node && !b.refId) walk(b.node, incoming);
        else connectBranch(b, id);
      }
      return;
    }
  }

  function linearNext(node: RouteNode): RouteNode | null {
    const nexts = node.branches.filter((b) => b.node && !b.refId);
    const gates = node.branches.some((b) => b.sceneId || b.end || b.refId);
    if (nexts.length === 1 && !gates) return nexts[0].node;
    return null;
  }

  function emitTail(node: RouteNode, pending: string[], absorbed: string[], from: string | null, gate: RouteBranch | null): void {
    if (gate?.refId) {
      const to = resolve(gate.refId);
      if (to) link(from, to);
      return;
    }
    if (!pending.length && !gate) return;
    const sceneTitle = gate?.sceneTitle ?? '';
    const brief = eventBrief(node);
    const chapter = !!(gate?.end || gate?.sceneId);
    if (!brief && !chapter) return;
    const id = `${node.block.id}:tail`;
    const label = gate?.end ? '结局' : gate?.sceneId ? clip(sceneTitle || '下一章', 12) : brief!.label;
    push({
      id,
      kind: 'event',
      label,
      full: gate?.end ? '结局' : gate?.sceneId ? sceneTitle : brief!.label,
      summary: gate?.end ? '故事在这里结束。' : gate?.sceneId ? (sceneTitle ? `故事走向${sceneTitle}。` : '进入下一章。') : brief!.summary,
      jumpId: gate?.sceneId ? (map.scenes.find((s) => s.id === gate.sceneId)?.entry ?? node.block.id) : node.block.id,
      sceneId: gate?.sceneId ?? null,
    }, absorbed);
    link(from, id);
  }

  function emitChoice(node: RouteNode, absorbed: string[], from: string | null): void {
    const id = node.block.id;
    const asked = choiceText(node.block);
    const full = asked === '选择' ? '选择' : asked;
    push({
      id,
      kind: 'choice',
      label: clip(asked, 14),
      full,
      summary: '',
      jumpId: id,
      sceneId: null,
    }, absorbed);
    link(from, id);
    storyBranches(node).forEach((br, i) => {
      const optId = `${id}#${i}`;
      const optAbsorbed: string[] = [];
      let next = br.node;
      const seen = new Set<string>();
      while (next && !seen.has(next.block.id) && !kindOf(next) && !next.branches.some((b) => b.sceneId || b.end || b.refId || (b.label && !SYSTEM_CHOICE.test(b.label)))) {
        seen.add(next.block.id);
        optAbsorbed.push(next.block.id);
        const step = linearNext(next);
        if (!step) break;
        next = step;
      }
      if (next && !kindOf(next) && !optAbsorbed.includes(next.block.id)) {
        optAbsorbed.push(next.block.id);
      }
      push({
        id: optId,
        kind: 'option',
        label: clip((br.label ?? '').replace(/^[.。…·\s]+/, '') || br.label || '', 14),
        full: br.label ?? '',
        summary: '',
        jumpId: br.node?.block.id ?? id,
        sceneId: null,
      }, optAbsorbed);
      link(id, optId);
      if (next && kindOf(next)) walk(next, optId);
      else if (next) {
        const gate = next.branches.find((b) => b.refId || b.end || (b.sceneId && !b.node));
        if (gate) connectBranch(gate, optId);
        else {
          for (const b of next.branches) {
            if (b.node) walk(b.node, optId);
            else connectBranch(b, optId);
          }
        }
      } else connectBranch(br, optId);
    });
  }

  function connectBranch(br: RouteBranch, from: string): void {
    if (br.refId) {
      const to = resolve(br.refId);
      if (to && to !== from) link(from, to);
      return;
    }
    if (br.end) {
      if (drafts.some((d) => d.id === from && d.full === '结局')) return;
      const id = `${from}:end`;
      push({ id, kind: 'event', label: '结局', full: '结局', summary: '故事在这里结束。', jumpId: from.split('#')[0], sceneId: null }, []);
      link(from, id);
      return;
    }
    if (br.sceneId && !br.node) {
      const title = br.sceneTitle ?? '';
      const id = `${from}:scene`;
      push({
        id,
        kind: 'event',
        label: clip(title || '下一章', 12),
        full: title,
        summary: title ? `接下来的路通往${title}。` : '进入下一章。',
        jumpId: map.scenes.find((s) => s.id === br.sceneId)?.entry ?? from,
        sceneId: br.sceneId,
      }, []);
      link(from, id);
    }
  }

  function gameBrief(block: RouteBlock): { label: string; summary: string } {
    const label = gameLabel(block);
    return { label, summary: `在这里迎战「${label}」。胜负会分开后面的路。` };
  }

  function eventBrief(node: RouteNode): { label: string; summary: string } | null {
    if (node.block.memory) return node.block.memory;
    if (node.branches.some((b) => b.end)) return { label: '结局', summary: '故事在这里结束。' };
    const blob = `${node.block.title}\n${(node.block.lines ?? []).join('\n')}`;
    if (/死亡结局/.test(blob)) return { label: '死亡', summary: '这条路走向死亡。' };
    return null;
  }

  function choiceText(block: RouteBlock): string {
    const lines = block.lines ?? [];
    const ask = [...lines].reverse().map(plain).find((l) => /[吗？?]$/.test(l) && [...l].length <= 18);
    if (ask) {
      const tail = ask.split(/[，,]/).pop()?.trim() ?? ask;
      return [...tail].length >= 4 ? tail : ask;
    }
    return '选择';
  }

  if (route.root) walk(route.root, null);
  for (const extra of route.extra) walk(extra, null);
  return layout(drafts, edges);
}

function layout(drafts: Draft[], edges: { from: string; to: string }[]): SceneChart {
  const byId = new Map(drafts.map((d) => [d.id, d]));
  const incoming = new Map<string, string[]>();
  const outgoing = new Map<string, string[]>();
  const uniq = edges.filter((e, i) => byId.has(e.from) && byId.has(e.to) && e.from !== e.to && edges.findIndex((o) => o.from === e.from && o.to === e.to) === i);
  for (const e of uniq) {
    outgoing.set(e.from, [...(outgoing.get(e.from) ?? []), e.to]);
    incoming.set(e.to, [...(incoming.get(e.to) ?? []), e.from]);
  }
  const y = new Map<string, number>();
  const depth = (id: string, stack: Set<string>): number => {
    const known = y.get(id);
    if (known !== undefined) return known;
    if (stack.has(id)) return 0;
    stack.add(id);
    const parents = incoming.get(id) ?? [];
    const d = parents.length ? Math.max(...parents.map((p) => depth(p, stack))) + 1 : 0;
    stack.delete(id);
    y.set(id, d);
    return d;
  };
  for (const d of drafts) depth(d.id, new Set());

  const x = new Map<string, number>();
  let leaf = 0;
  const placed = new Set<string>();
  const place = (id: string): number => {
    if (placed.has(id)) return x.get(id) ?? 0;
    placed.add(id);
    const kids = (outgoing.get(id) ?? []).filter((k) => (y.get(k) ?? 0) > (y.get(id) ?? 0));
    if (!kids.length) {
      x.set(id, leaf);
      return leaf++;
    }
    const xs = kids.map(place);
    const avg = xs.reduce((a, b) => a + b, 0) / xs.length;
    x.set(id, avg);
    return avg;
  };
  for (const d of drafts) if (!(incoming.get(d.id)?.length)) place(d.id);
  for (const d of drafts) if (!placed.has(d.id)) place(d.id);

  const rows = new Map<number, string[]>();
  for (const d of drafts) {
    const row = y.get(d.id) ?? 0;
    rows.set(row, [...(rows.get(row) ?? []), d.id]);
  }
  for (const ids of rows.values()) {
    ids.sort((a, b) => (x.get(a) ?? 0) - (x.get(b) ?? 0));
    let prev = -Infinity;
    for (const id of ids) {
      let px = x.get(id) ?? 0;
      if (px < prev + 1) px = prev + 1;
      x.set(id, px);
      prev = px;
    }
  }

  let minX = Infinity;
  let maxX = 0;
  let maxY = 0;
  for (const d of drafts) {
    minX = Math.min(minX, x.get(d.id) ?? 0);
    maxX = Math.max(maxX, x.get(d.id) ?? 0);
    maxY = Math.max(maxY, y.get(d.id) ?? 0);
  }
  if (!Number.isFinite(minX)) minX = 0;
  const nodes: ChartNode[] = drafts.map((d) => ({
    ...d,
    left: ((x.get(d.id) ?? 0) - minX) * COL_W,
    top: (y.get(d.id) ?? 0) * ROW_H,
  }));
  return {
    nodes,
    edges: uniq,
    width: drafts.length ? (maxX - minX) * COL_W + FLOW_NODE_W : 0,
    height: drafts.length ? maxY * ROW_H + FLOW_NODE_H : 0,
  };
}
