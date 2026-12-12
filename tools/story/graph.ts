/**
 * 剧情结构图：npm run story:graph → docs/story-graph.md（Mermaid，GitHub/VS Code 可直接预览）
 *
 * - 总览：场景之间的跳转（含次数）
 * - 每个场景一张流程图：只连着一条线往下走的句子合并成一个方块（显示首尾节点 id 与句数），
 *   保留选项、条件分支、战斗与结局，便于检查分支是否都有去处。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const INK_DIR = path.join(ROOT, 'src/story/ink');
const OUT = path.join(ROOT, 'docs/story-graph.md');

interface Node {
  id: string; // knot.stitch
  knot: string;
  stitch: string;
  title: string;
  /** 对白或旁白，带说话人；路线图用来写简短陈述 */
  lines: string[];
  /** 剧本标明的关键事件短名和一句简介 */
  memory: { label: string; summary: string } | null;
  battle: string | null;
  video: boolean;
  out: Edge[];
  inCount: number;
}
interface Edge {
  to: string; // knot.stitch 或 END
  label: string | null;
}

const nodes = new Map<string, Node>();
const knotStart = new Map<string, string>();
const knotTitle = new Map<string, string>();

/** 对白行。选项、跳转、赋值和条件都不是陈述。 */
function isSpoken(t: string): boolean {
  return !t.startsWith('~') && !t.startsWith('#') && !t.startsWith('+') && !t.startsWith('{') && !t.startsWith('}') && !t.startsWith('-') && !t.startsWith('->') && !t.startsWith('=');
}

function spokenMeaning(line: string): string {
  return line.replace(/^[^：]{1,12}：/, '').trim();
}

function isMeaningful(line: string): boolean {
  const s = spokenMeaning(line);
  if (!s || /^[.。…·\s]+$/.test(s)) return false;
  if (s.startsWith('（点击或者空格') || s.startsWith('播放视频')) return false;
  return true;
}

/** 一段直线的开头几句和最后一句，供路线图写成短陈述 */
function blockLines(head: Node, tail: Node): string[] {
  const all: string[] = [];
  let n: Node | undefined = head;
  const guard = new Set<string>();
  while (n && !guard.has(n.id)) {
    guard.add(n.id);
    all.push(...n.lines);
    if (n.id === tail.id) break;
    const step: Node | undefined = n.out.length === 1 && !n.out[0].label ? nodes.get(n.out[0].to) : undefined;
    if (!step || step.knot !== n.knot) break;
    n = step;
  }
  const clean = all.filter(isMeaningful);
  if (clean.length <= 6) return clean;
  return [...clean.slice(0, 5), clean[clean.length - 1]];
}

function blockMemory(head: Node, tail: Node): { label: string; summary: string } | null {
  let n: Node | undefined = head;
  const guard = new Set<string>();
  while (n && !guard.has(n.id)) {
    guard.add(n.id);
    if (n.memory) return n.memory;
    if (n.id === tail.id) break;
    const step: Node | undefined = n.out.length === 1 && !n.out[0].label ? nodes.get(n.out[0].to) : undefined;
    if (!step || step.knot !== n.knot) break;
    n = step;
  }
  return null;
}

function parse(file: string): void {
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  let knot = '';
  let cur: Node | null = null;
  let choice: string | null = null;
  const conds: string[] = [];

  const resolve = (target: string): string => {
    if (target === 'END' || target === 'DONE') return 'END';
    if (target.includes('.')) return target;
    if (knotTitle.has(target) || /^chapter_/.test(target)) return `${target}.`;
    return `${knot}.${target}`;
  };

  for (const raw of lines) {
    const line = raw.replace(/\/\/.*$/, '').trimEnd();
    const t = line.trim();
    if (!t) continue;
    let m: RegExpMatchArray | null;
    if ((m = t.match(/^===\s*(\w+)\s*===/))) {
      knot = m[1];
      knotTitle.set(knot, knot);
      cur = null;
      continue;
    }
    if ((m = t.match(/^#title:(.*)$/)) && knot && !cur) {
      knotTitle.set(knot, m[1].trim().replace(/[:：]$/, ''));
      continue;
    }
    if ((m = t.match(/^=\s*(\w+)/))) {
      cur = { id: `${knot}.${m[1]}`, knot, stitch: m[1], title: '', lines: [], memory: null, battle: null, video: false, out: [], inCount: 0 };
      nodes.set(cur.id, cur);
      if (!knotStart.has(knot)) knotStart.set(knot, cur.id);
      choice = null;
      conds.length = 0;
      continue;
    }
    if ((m = t.match(/^->\s*([\w.]+)/)) && knot && !cur) {
      // knot 顶部的入口跳转
      knotStart.set(knot, resolve(m[1]));
      continue;
    }
    if (!cur) continue;
    if ((m = t.match(/^\+\s*(?:\{([^}]*)\}\s*)?\[(.*)\]/))) {
      choice = m[2].trim() + (m[1] ? ` ⟨${m[1].trim()}⟩` : '');
      continue;
    }
    if ((m = t.match(/^\{\s*(.+?):\s*$/))) {
      conds.push(m[1].trim());
      continue;
    }
    if (t === '}') {
      conds.pop();
      continue;
    }
    if (/^-\s*else\b/.test(t)) {
      const label = '否则';
      if (conds.length) conds[conds.length - 1] = label;
      else conds.push(label);
      continue;
    }
    if ((m = t.match(/->\s*([\w.]+)/))) {
      cur.out.push({ to: resolve(m[1]), label: choice ?? (conds.length ? conds[conds.length - 1] : null) });
      choice = null;
      continue;
    }
    if (!cur.title && !t.startsWith('~')) cur.title = t.replace(/\s#.*$/, '');
    if (isSpoken(t) && cur.lines.length < 48) {
      const text = t.replace(/\s#.*$/, '').trim();
      const speaker = t.match(/#speaker:(\S+)/)?.[1];
      if (text) cur.lines.push(speaker && speaker !== '旁白' ? `${speaker}：${text}` : text);
    }
    if ((m = t.match(/#game:(\S+)/))) cur.battle = m[1];
    if (/#video:/.test(t)) cur.video = true;
    if ((m = t.match(/#memory:([^#]+)/))) {
      const [label, summary] = m[1].split('::');
      const name = label.trim();
      if (name) cur.memory = { label: name, summary: (summary ?? name).trim() };
    }
  }
}

const MAP_JSON = path.join(ROOT, 'src/story/route-map.json');
const HEADS_TS = path.join(ROOT, 'src/story/route-heads.ts');

/** 选项原文留给玩家；条件表达式（如 game_score > 0）不写进路线图 */
function playerLabel(label: string | null): string | null {
  if (!label) return null;
  const text = label.replace(/\s*⟨[^⟩]*⟩$/, '').trim();
  if (!text || text === '否则' || /[_<>=()]/.test(text)) return null;
  return [...text].slice(0, 42).join('');
}

function writeIfChanged(file: string, text: string): void {
  if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === text) return;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

export interface StoryGraphStats {
  scenes: number;
  nodes: number;
  blocks: number;
}

export interface StoryKnot {
  id: string;
  out: { to: string; label: string | null }[];
}

/** 读入全部场景并整理跳转。路线图和结局可达性共用这一步。 */
export function loadStoryKnots(): StoryKnot[] {
  prepareStoryGraph();
  return [...nodes.values()].map((n) => ({
    id: n.id,
    out: n.out.map((e) => ({ to: e.to, label: e.label })),
  }));
}

function prepareStoryGraph(): void {
  nodes.clear();
  knotStart.clear();
  knotTitle.clear();
  for (const f of fs.readdirSync(INK_DIR).filter((name) => name.endsWith('.ink') && name !== 'main.ink')) {
    parse(path.join(INK_DIR, f));
  }
  for (const n of nodes.values()) {
    for (const e of n.out) if (e.to.endsWith('.')) e.to = knotStart.get(e.to.slice(0, -1)) ?? 'END';
    const seen = new Set<string>();
    n.out = n.out.filter((e) => {
      const k = `${e.to}|${e.label ?? ''}`;
      if (seen.has(k) || (!e.label && n.out.some((o) => o.label && o.to === e.to))) return false;
      seen.add(k);
      return true;
    });
  }
  for (const n of nodes.values()) for (const e of n.out) if (e.to !== 'END') {
    const target = nodes.get(e.to);
    if (target) target.inCount++;
  }
}

/** 重新读取全部 .ink，写出玩家路线图。markdown 为 true 时同时更新 docs/story-graph.md */
export function emitStoryGraph({ markdown = false } = {}): StoryGraphStats {
  prepareStoryGraph();

// ───── 总览 ─────
const sceneEdges = new Map<string, number>();
for (const n of nodes.values()) {
  for (const e of n.out) {
    const to = e.to === 'END' ? 'END' : e.to.split('.')[0];
    if (to === n.knot) continue;
    const k = `${n.knot}→${to}`;
    sceneEdges.set(k, (sceneEdges.get(k) ?? 0) + 1);
  }
}

const safe = (s: string) => s.replace(/[^\w]/g, '_');
const esc = (s: string) => s.replace(/"/g, '#quot;').replace(/[[\]{}<>|]/g, ' ');
const short = (s: string, n = 18) => ([...s].length > n ? [...s].slice(0, n).join('') + '…' : s);

const out: string[] = [];
out.push('# 剧情结构图', '', '> 由 `npm run story:graph` 根据 `src/story/ink/*.ink` 生成，请勿手改。', '');
out.push('## 场景总览', '', '```mermaid', 'flowchart LR');
for (const k of knotTitle.keys()) out.push(`  ${safe(k)}["${esc(knotTitle.get(k)!)}<br/><small>${k}</small>"]`);
out.push('  END((结束))');
for (const [k, n] of sceneEdges) {
  const [a, b] = k.split('→');
  out.push(`  ${safe(a)} -->|${n}| ${b === 'END' ? 'END' : safe(b)}`);
}
out.push('```', '');

// ───── 每个场景：合并直线段 ─────
let totalBlocks = 0;
const blockOfAll = new Map<string, string>();
const pendingBlocks: { head: Node; tail: Node; size: number; battle: string | null; video: boolean }[] = [];
for (const knot of knotTitle.keys()) {
  const list = [...nodes.values()].filter((n) => n.knot === knot);
  const isChainLink = (n: Node) => n.out.length === 1 && !n.out[0].label && !n.battle && n.out[0].to !== 'END';
  const blockOf = new Map<string, string>();
  const blocks: { head: Node; tail: Node; size: number; battle: string | null; video: boolean }[] = [];
  for (const n of list) {
    if (blockOf.has(n.id)) continue;
    // 只从「块头」开始：没有前驱，或前驱不是可合并的直线
    const preds = list.filter((p) => p.out.some((e) => e.to === n.id));
    if (preds.length === 1 && isChainLink(preds[0]) && n.inCount === 1 && n !== list[0]) continue;
    let tail = n;
    let size = 1;
    let video = n.video;
    blockOf.set(n.id, n.id);
    while (isChainLink(tail)) {
      const next = nodes.get(tail.out[0].to);
      if (!next || next.knot !== knot || next.inCount !== 1 || blockOf.has(next.id) || next.battle) break;
      blockOf.set(next.id, n.id);
      video ||= next.video;
      tail = next;
      size++;
    }
    blocks.push({ head: n, tail, size, battle: tail.battle ?? n.battle, video });
  }
  // 漏网的节点（环里的）单独成块
  for (const n of list) {
    if (!blockOf.has(n.id)) {
      blockOf.set(n.id, n.id);
      blocks.push({ head: n, tail: n, size: 1, battle: n.battle, video: n.video });
    }
  }
  totalBlocks += blocks.length;
  for (const [k, v] of blockOf) blockOfAll.set(k, v);
  for (const b of blocks) pendingBlocks.push(b);

  out.push(`## ${knotTitle.get(knot)}（${knot}）`, '', `${list.length} 个节点，合并后 ${blocks.length} 块。`, '', '```mermaid', 'flowchart TD');
  const ext = new Set<string>();
  let ends = 0;
  for (const b of blocks) {
    const id = safe(b.head.stitch);
    const label = `${b.head.stitch}${b.size > 1 ? ` … ${b.tail.stitch}<br/>(${b.size} 句)` : ''}<br/><small>${esc(short(b.head.title))}</small>`;
    if (b.battle) out.push(`  ${id}[["⚔ ${label}"]]`);
    else if (b.video) out.push(`  ${id}(["🎬 ${label}"])`);
    else out.push(`  ${id}["${label}"]`);
    for (const e of b.tail.out) {
      const lbl = e.label ? `|"${esc(short(e.label, 24))}"|` : '';
      if (e.to === 'END') {
        const endId = `END_${ends++}`;
        out.push(`  ${endId}((结束))`, `  ${id} -->${lbl} ${endId}`);
        continue;
      }
      const [tk, ts] = e.to.split('.');
      if (tk !== knot) {
        const xid = `X_${safe(tk)}_${safe(ts)}`;
        if (!ext.has(xid)) out.push(`  ${xid}>"→ ${esc(knotTitle.get(tk) ?? tk)}<br/><small>${ts}</small>"]`);
        ext.add(xid);
        out.push(`  ${id} -->${lbl} ${xid}`);
        continue;
      }
      const target = blockOf.get(e.to);
      out.push(`  ${id} -->${lbl} ${target ? safe(target.split('.')[1]) : `MISSING_${safe(ts)}`}`);
    }
  }
  out.push('```', '');
}

const routeBlocks = pendingBlocks.map((b) => {
  const memory = blockMemory(b.head, b.tail);
  return {
  id: b.head.id,
  scene: b.head.knot,
  head: b.head.stitch,
  tail: b.tail.stitch,
  size: b.size,
  title: [...b.head.title].slice(0, 80).join(''),
  lines: blockLines(b.head, b.tail),
  ...(memory ? { memory } : {}),
  battle: !!b.battle,
  video: b.video,
  outs: b.tail.out.flatMap((e): { to: string | null; label: string | null; end: boolean }[] => {
    if (e.to === 'END') return [{ to: null, label: playerLabel(e.label), end: true }];
    const to = blockOfAll.get(e.to);
    return to ? [{ to, label: playerLabel(e.label), end: false }] : [];
  }),
  };
});
const routeScenes = [...knotTitle.keys()].map((knot) => ({
  id: knot,
  title: knotTitle.get(knot) ?? knot,
  entry: blockOfAll.get(knotStart.get(knot) ?? '') ?? pendingBlocks.find((b) => b.head.knot === knot)?.head.id ?? '',
}));
writeIfChanged(MAP_JSON, `${JSON.stringify({ scenes: routeScenes, blocks: routeBlocks }, null, 2)}\n`);
writeIfChanged(
  HEADS_TS,
  `/** 由 npm run story:graph 生成，请勿手改。路线图可跳转的段落起点（场景.节点）。 */\nexport const ROUTE_HEADS: ReadonlySet<string> = new Set([\n${routeBlocks.map((b) => `  ${JSON.stringify(b.id)},`).join('\n')}\n]);\n`,
);

if (markdown) {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, `${out.join('\n').trimEnd()}\n`);
}
return { scenes: knotTitle.size, nodes: nodes.size, blocks: totalBlocks };
}

const isCli = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isCli) {
  const stats = emitStoryGraph({ markdown: true });
  console.log(`已生成 ${path.relative(ROOT, OUT)}：${stats.scenes} 个场景，${stats.nodes} 个节点，合并为 ${stats.blocks} 块`);
}
