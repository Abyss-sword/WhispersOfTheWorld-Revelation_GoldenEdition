/**
 * 从序章实际跑一遍 Ink，确认结局 1–8 各自至少有一条能走通的路线。
 * 战斗和三维关卡按路线上的条件写入引擎变量，相当于玩家打赢或完成那次行动。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { StoryEngine, type StoryHost } from '../../src/engine/story/StoryEngine.ts';
import { loadStoryKnots, type StoryKnot } from './graph.ts';

const INK_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../src/story/ink');
const START = 'chapter_0_scene_0.node0';

export interface EndingRoute {
  id: string;
  stitch: string;
  steps: number;
  choices: string[];
}

interface Target {
  id: string;
  stitch: string;
  requires: string[];
}

class Trail {
  readonly cards = new Map<string, number>();
  readonly achievements = new Set<string>();

  hasCard(id: string): boolean {
    return (this.cards.get(id) ?? 0) > 0;
  }

  cardCount(id: string): number {
    return this.cards.get(id) ?? 0;
  }

  addCard(id: string, n: number): void {
    this.cards.set(id, (this.cards.get(id) ?? 0) + n);
  }

  removeCard(id: string, n: number): void {
    this.cards.set(id, Math.max(0, (this.cards.get(id) ?? 0) - n));
  }

  hasAchievement(id: string): boolean {
    return this.achievements.has(id);
  }

  unlockAchievement(id: string): void {
    this.achievements.add(id);
  }

  snap(): { cards: Map<string, number>; achievements: Set<string> } {
    return { cards: new Map(this.cards), achievements: new Set(this.achievements) };
  }

  restore(saved: { cards: Map<string, number>; achievements: Set<string> }): void {
    this.cards.clear();
    this.achievements.clear();
    for (const [id, count] of saved.cards) this.cards.set(id, count);
    for (const id of saved.achievements) this.achievements.add(id);
  }
}

class RouteBreak extends Error {
  constructor(readonly from: string, readonly to: string, message: string) {
    super(message);
  }
}

function endingTargets(): Target[] {
  const found: Target[] = [];
  for (const file of fs.readdirSync(INK_DIR).filter((name) => name.endsWith('.ink'))) {
    let knot = '';
    let stitch = '';
    const conds: string[] = [];
    for (const raw of fs.readFileSync(path.join(INK_DIR, file), 'utf8').split(/\r?\n/)) {
      const line = raw.trim();
      const knotName = line.match(/^===\s*(\w+)/);
      if (knotName) {
        knot = knotName[1];
        stitch = '';
        conds.length = 0;
        continue;
      }
      const stitchName = line.match(/^=\s*(\w+)/);
      if (stitchName) {
        stitch = stitchName[1];
        conds.length = 0;
        continue;
      }
      const opened = line.match(/^\{\s*(.+):\s*$/);
      if (opened) {
        conds.push(opened[1]);
        continue;
      }
      if (line === '}') {
        conds.pop();
        continue;
      }
      const achievement = line.match(/unlock_achievement\("(ending_[1-8])"\)/);
      if (!achievement || !knot || !stitch) continue;
      const requires = [...new Set([...conds.join(' ').matchAll(/has_achievement\(\s*"([^"]+)"\s*\)/g)].map((match) => match[1]))];
      found.push({ id: achievement[1], stitch: `${knot}.${stitch}`, requires });
    }
  }
  return found.sort((a, b) => a.id.localeCompare(b.id, 'en'));
}

function storyGrants(): { cards: Map<string, string[]>; achievements: Map<string, string[]> } {
  const cards = new Map<string, string[]>();
  const achievements = new Map<string, string[]>();
  const note = (map: Map<string, string[]>, key: string, id: string) => {
    const list = map.get(key) ?? [];
    if (!list.includes(id)) list.push(id);
    map.set(key, list);
  };
  for (const file of fs.readdirSync(INK_DIR).filter((name) => name.endsWith('.ink') && name !== 'main.ink')) {
    let knot = '';
    let stitch = '';
    for (const raw of fs.readFileSync(path.join(INK_DIR, file), 'utf8').split(/\r?\n/)) {
      const line = raw.trim();
      const knotName = line.match(/^===\s*(\w+)/);
      if (knotName) {
        knot = knotName[1];
        stitch = '';
        continue;
      }
      const stitchName = line.match(/^=\s*(\w+)/);
      if (stitchName) {
        stitch = stitchName[1];
        continue;
      }
      if (!knot || !stitch) continue;
      const id = `${knot}.${stitch}`;
      const card = line.match(/~\s*add_card\(\s*"([^"]+)"/);
      if (card) note(cards, card[1], id);
      const achievement = line.match(/~\s*unlock_achievement\(\s*"([^"]+)"\)/);
      if (achievement) note(achievements, achievement[1], id);
    }
  }
  return { cards, achievements };
}

function pointerOf(engine: StoryEngine): string | null {
  const state = engine.story.state as { currentPathString: string | null; previousPathString: string | null };
  return state.currentPathString || state.previousPathString;
}

function stitchOf(pointer: string | null, ids: Set<string>): string {
  if (!pointer) return '';
  const parts = pointer.split('.');
  for (let count = Math.min(parts.length, 3); count >= 1; count -= 1) {
    const id = parts.slice(0, count).join('.');
    if (ids.has(id)) return id;
  }
  return '';
}

function shortest(start: string, goal: string, knots: Map<string, StoryKnot>, ban: Set<string>): string[] | null {
  const previous = new Map<string, string | null>([[start, null]]);
  const queue = [start];
  while (queue.length) {
    const id = queue.shift();
    if (!id || id === goal) break;
    for (const edge of knots.get(id)?.out ?? []) {
      if (edge.to === 'END' || previous.has(edge.to) || ban.has(`${id}->${edge.to}`)) continue;
      previous.set(edge.to, id);
      queue.push(edge.to);
    }
  }
  if (!previous.has(goal)) return null;
  const path: string[] = [];
  for (let id: string | null = goal; id; id = previous.get(id) ?? null) path.push(id);
  return path.reverse();
}

function writeVar(engine: StoryEngine, name: string, value: string | number | boolean): void {
  const vars = engine.story.variablesState as unknown as Record<string, string | number | boolean>;
  vars[name] = value;
}

function comparisons(label: string): { name: string; op: string; value: string | number | boolean }[] {
  return [...label.matchAll(/([A-Za-z_]\w*)\s*(==|!=|>=|<=|>|<)\s*(?:"([^"]*)"|(-?\d+)|(true)|(false)|([A-Za-z_]\w*))/g)].map((match) => ({
    name: match[1],
    op: match[2],
    value: match[3] !== undefined ? match[3] : match[4] !== undefined ? Number(match[4]) : match[5] !== undefined ? true : match[6] !== undefined ? false : match[7],
  }));
}

function readVar(engine: StoryEngine, name: string): string | number | boolean {
  const vars = engine.story.variablesState as unknown as Record<string, string | number | boolean>;
  return vars[name];
}

function satisfy(engine: StoryEngine, comparison: { name: string; op: string; value: string | number | boolean }): void {
  const { name, op } = comparison;
  let { value } = comparison;
  if (typeof value === 'string' && !Number.isNaN(Number(readVar(engine, value)))) {
    const current = readVar(engine, value);
    const base = typeof current === 'number' && current > 1 ? current : 20;
    if (op === '==' || op === '>=' || op === '<=') {
      writeVar(engine, value, base);
      value = base;
    } else if (op === '>' || op === '<') {
      writeVar(engine, value, base);
      value = base;
    }
  }
  if (op === '==' || op === '>=') writeVar(engine, name, value);
  else if (op === '>') writeVar(engine, name, typeof value === 'number' ? value + 1 : 1);
  else if (op === '<=') writeVar(engine, name, value);
  else if (op === '<') writeVar(engine, name, typeof value === 'number' ? Math.max(0, value - 1) : 0);
  else if (typeof value === 'number') writeVar(engine, name, value + 1);
  else if (typeof value === 'boolean') writeVar(engine, name, !value);
  else writeVar(engine, name, '');
}

function falsify(engine: StoryEngine, comparison: { name: string; op: string; value: string | number | boolean }): void {
  const { name, op, value } = comparison;
  if (op === '==') {
    if (typeof value === 'number') writeVar(engine, name, value + 1);
    else if (typeof value === 'boolean') writeVar(engine, name, !value);
    else writeVar(engine, name, value === '' ? 'other' : '');
  } else if (op === '>' || op === '>=') writeVar(engine, name, typeof value === 'number' ? value - (op === '>=' ? 1 : 0) : 0);
  else if (op === '<' || op === '<=') writeVar(engine, name, typeof value === 'number' ? value + (op === '<=' ? 1 : 0) : 1);
}

function applyLabel(label: string, engine: StoryEngine): void {
  const condition = label.includes('⟨') ? label.slice(label.indexOf('⟨') + 1, label.lastIndexOf('⟩')) : label;
  if (condition === 'action_success') writeVar(engine, 'action_success', true);
  if (condition === 'action_evidence') writeVar(engine, 'action_evidence', true);
  for (const comparison of comparisons(condition)) satisfy(engine, comparison);
}

function applyElse(labels: string[], engine: StoryEngine): void {
  for (const label of labels) {
    if (label === 'action_success') writeVar(engine, 'action_success', false);
    if (label === 'action_evidence') writeVar(engine, 'action_evidence', false);
    const [comparison] = comparisons(label);
    if (comparison) falsify(engine, comparison);
  }
}

function visibleChoice(label: string | null): string {
  return (label ?? '').replace(/\s*⟨[^⟩]*⟩$/, '').trim();
}

function pickChoice(engine: StoryEngine, host: Trail, here: string, edge: { to: string; label: string | null } | null, path: string[], cursor: number, ids: Set<string>): string {
  const choices = engine.story.currentChoices;
  if (!choices.length) return '';
  const want = visibleChoice(edge?.label ?? null);
  const exact = want ? choices.find((choice) => choice.text.trim() === want) : null;
  if (exact) {
    engine.choose(exact.index);
    return exact.text.trim();
  }
  let best: { index: number; text: string; at: number } | null = null;
  for (const choice of choices) {
    const story = engine.saveState();
    const saved = host.snap();
    engine.choose(choice.index);
    let landed = here;
    for (let step = 0; step < 8 && engine.story.canContinue; step += 1) {
      engine.story.Continue();
      const next = stitchOf(pointerOf(engine), ids);
      if (next && next !== here) {
        landed = next;
        break;
      }
    }
    engine.loadState(story);
    host.restore(saved);
    const at = path.indexOf(landed, cursor + 1);
    if (at >= 0 && (!best || at < best.at)) best = { index: choice.index, text: choice.text.trim(), at };
  }
  if (best) {
    engine.choose(best.index);
    return best.text;
  }
  throw new RouteBreak(here, edge?.to ?? here, `选项对不上，期望「${want || '路线上的下一处'}」，看到 ${choices.map((choice) => choice.text.trim()).join(' / ')}`);
}

function probeLanding(engine: StoryEngine, host: Trail, here: string, choiceIndex: number, ids: Set<string>): string {
  const story = engine.saveState();
  const saved = host.snap();
  engine.choose(choiceIndex);
  let landed = here;
  for (let step = 0; step < 8 && engine.story.canContinue; step += 1) {
    engine.story.Continue();
    const next = stitchOf(pointerOf(engine), ids);
    if (next && next !== here) {
      landed = next;
      break;
    }
  }
  engine.loadState(story);
  host.restore(saved);
  return landed;
}

function pickRejoin(engine: StoryEngine, host: Trail, here: string, path: string[], cursor: number, rejoinAt: number, knots: Map<string, StoryKnot>, ids: Set<string>): string {
  const choices = engine.story.currentChoices;
  if (!choices.length) return '';
  let best: { index: number; text: string; at: number } | null = null;
  for (const choice of choices) {
    const landed = probeLanding(engine, host, here, choice.index, ids);
    const onPath = path.indexOf(landed, cursor + 1);
    const at = onPath >= 0 ? onPath : rejoin(landed, path, cursor, knots) === rejoinAt ? rejoinAt : -1;
    if (at >= 0 && (!best || at < best.at)) best = { index: choice.index, text: choice.text.trim(), at };
  }
  if (!best) {
    throw new RouteBreak(here, path[rejoinAt] ?? here, `岔路回不到 ${path[rejoinAt] ?? '原路线'}，看到 ${choices.map((choice) => choice.text.trim()).join(' / ')}`);
  }
  engine.choose(best.index);
  return best.text;
}

function walk(json: string, knots: Map<string, StoryKnot>, goal: string, goalStitch: string, path: string[]): { steps: number; choices: string[] } {
  const host = new Trail();
  const engine = new StoryEngine(json, host satisfies StoryHost);
  const ids = new Set(knots.keys());
  const choices: string[] = [];
  let cursor = 0;
  let rejoinAt = -1;
  let rejoinStitch = '';
  let rejoinBudget = 0;
  let steps = 0;
  for (let guard = 0; guard < 20000; guard += 1) {
    if (host.achievements.has(goal)) return { steps, choices };
    const here = stitchOf(pointerOf(engine), ids);
    if (here) {
      if (rejoinAt >= 0) {
        const back = path.indexOf(here, cursor);
        if (back >= 0) {
          cursor = back;
          rejoinAt = -1;
          rejoinBudget = 0;
        } else if (here !== rejoinStitch) {
          rejoinStitch = here;
          rejoinBudget += 1;
          if (rejoinBudget > 4) throw new RouteBreak(path[cursor] ?? START, path[rejoinAt] ?? here, `从 ${path[cursor] ?? START} 绕向 ${path[rejoinAt] ?? '?'}，停在 ${here}`);
        }
      } else {
        const found = path.indexOf(here, cursor);
        if (found < 0) {
          rejoinAt = rejoin(here, path, cursor, knots);
          if (rejoinAt < 0) throw new RouteBreak(path[cursor] ?? START, path[cursor + 1] ?? here, `从 ${path[cursor] ?? START} 期望 ${path[cursor + 1] ?? '?'}，落到 ${here}`);
          rejoinStitch = here;
          rejoinBudget = 1;
        } else cursor = found;
      }
      if (rejoinAt < 0) {
        const edge = hop(here, path, cursor, knots);
        if (edge?.label === '否则') {
          const siblings = (knots.get(here)?.out ?? []).filter((item) => item.label && item.label !== '否则').map((item) => item.label ?? '');
          applyElse(siblings, engine);
        } else if (edge?.label) applyLabel(edge.label, engine);
        const text = pickChoice(engine, host, here, edge, path, cursor, ids);
        if (text) choices.push(text);
      } else {
        const text = pickRejoin(engine, host, here, path, cursor, rejoinAt, knots, ids);
        if (text) choices.push(text);
      }
    }
    if (!here && engine.story.currentChoices.length) {
      throw new RouteBreak(START, START, `指针「${pointerOf(engine) ?? ''}」对不上节点，选项 ${engine.story.currentChoices.map((choice) => choice.text.trim()).join(' / ')}`);
    }
    if (!engine.story.canContinue && engine.story.currentChoices.length === 0) break;
    let beat;
    try {
      beat = engine.next();
    } catch (error) {
      const pointer = pointerOf(engine) ?? '';
      throw new RouteBreak(here || START, path[Math.min(path.length - 1, cursor + 1)] ?? goal, `${here || '空指针'} @ ${pointer}：${error instanceof Error ? error.message : String(error)}`);
    }
    steps += 1;
    if (beat.kind === 'end') break;
  }
  if (host.achievements.has(goal)) return { steps, choices };
  throw new RouteBreak(path[cursor] ?? START, goalStitch, `走了 ${steps} 步，没有解锁 ${goal}`);
}

function rejoin(landed: string, path: string[], cursor: number, knots: Map<string, StoryKnot>): number {
  const expected = path[cursor + 1] ?? '';
  const fromCurrent = (knots.get(path[cursor] ?? '')?.out ?? []).some((edge) => edge.to === landed);
  const fromExpected = (knots.get(expected)?.out ?? []).some((edge) => edge.to === landed);
  if (!fromCurrent && !fromExpected) return -1;
  const ahead = (knots.get(landed)?.out ?? []).map((edge) => path.indexOf(edge.to, cursor + 1)).filter((at) => at >= 0);
  if (ahead.length) return Math.min(...ahead);
  return path.indexOf(landed, cursor + 1);
}

function hop(here: string, path: string[], cursor: number, knots: Map<string, StoryKnot>): { to: string; label: string | null } | null {
  const node = knots.get(here);
  if (!node) return null;
  let best: { to: string; label: string | null } | null = null;
  let at = Number.POSITIVE_INFINITY;
  for (const edge of node.out) {
    const pos = path.indexOf(edge.to, cursor + 1);
    if (pos >= 0 && pos < at) {
      best = edge;
      at = pos;
    }
  }
  return best;
}

function throughAll(start: string, vias: string[], goal: string, knots: Map<string, StoryKnot>, ban: Set<string>): string[] | null {
  let cursor = start;
  let path = [start];
  for (const via of vias) {
    if (via === cursor) continue;
    const leg = shortest(cursor, via, knots, ban);
    if (!leg) return null;
    path = path.concat(leg.slice(1));
    cursor = via;
  }
  if (cursor === goal) return path;
  const tail = shortest(cursor, goal, knots, ban);
  if (!tail) return null;
  return path.concat(tail.slice(1));
}

function orders(items: string[]): string[][] {
  if (items.length <= 1) return [items];
  const out: string[][] = [];
  items.forEach((item, index) => {
    for (const rest of orders(items.filter((_, itemIndex) => itemIndex !== index))) out.push([item, ...rest]);
  });
  return out;
}

function visitGroups(ids: string[], places: Map<string, string[]>, extras: string[] = []): string[][] | null {
  const seen = new Set<string>();
  const groups: string[][] = [];
  for (const id of ids) {
    if (seen.has(id)) continue;
    seen.add(id);
    const list = (places.get(id) ?? []).slice(0, 3);
    if (!list.length) return null;
    groups.push(list);
  }
  for (const stitch of extras) {
    if (groups.some((group) => group.includes(stitch))) continue;
    groups.push([stitch]);
  }
  return groups;
}

function planVisits(groups: string[][], knots: Map<string, StoryKnot>, goal: string, ban: Set<string>): string[] | null {
  if (!groups.length || groups.some((list) => list.length === 0)) return null;
  let combos: string[][] = [[]];
  for (const list of groups) combos = combos.flatMap((prefix) => list.map((stitch) => [...prefix, stitch]));
  let best: string[] | null = null;
  let bestLength = Number.POSITIVE_INFINITY;
  for (const stops of combos) {
    for (const order of orders([...new Set(stops)])) {
      const path = throughAll(START, order, goal, knots, ban);
      if (path && path.length < bestLength) {
        best = order;
        bestLength = path.length;
      }
    }
  }
  return best;
}

/** 八个结局各返回一条从序章走到成就解锁的选择序列。走不通就抛出。 */
export function reachEndings(json: string): EndingRoute[] {
  const knots = new Map(loadStoryKnots().map((knot) => [knot.id, knot]));
  const grants = storyGrants();
  return endingTargets().map((goal) => {
    if (!knots.has(goal.stitch)) throw new Error(`${goal.id} 的节点 ${goal.stitch} 不在剧情图里`);
    const blocked = new Set<string>();
    const usedSuppliers = new Set<string>();
    const triedStops = new Set<string>();
    const prelude = visitGroups(goal.requires, grants.achievements);
    let forced: string[] | null = prelude ? planVisits(prelude, knots, goal.stitch, blocked) : null;
    let last = '没有候选路线';
    for (let attempt = 0; attempt < 24; attempt += 1) {
      const path = forced?.length ? throughAll(START, forced, goal.stitch, knots, blocked) : shortest(START, goal.stitch, knots, blocked);
      if (!path) {
        if (forced) {
          forced = null;
          continue;
        }
        break;
      }
      try {
        const walked = walk(json, knots, goal.id, goal.stitch, path);
        return { id: goal.id, stitch: goal.stitch, steps: walked.steps, choices: walked.choices };
      } catch (error) {
        last = error instanceof Error ? error.message : String(error);
        if (!(error instanceof RouteBreak)) throw error;
        const label = knots.get(error.from)?.out.find((edge) => edge.to === error.to)?.label ?? '';
        const achievements = [...new Set([...goal.requires, ...[...label.matchAll(/has_achievement\(\s*"([^"]+)"\s*\)/g)].map((match) => match[1])])];
        const needed = [...label.matchAll(/has_card\(\s*"([^"]+)"\s*\)/g)].map((match) => match[1]);
        const supplier = needed.flatMap((card) => grants.cards.get(card) ?? []).find((stitch) => !usedSuppliers.has(stitch));
        const groups = visitGroups(achievements, grants.achievements, supplier ? [supplier] : []);
        const stops = groups ? planVisits(groups, knots, goal.stitch, blocked) : null;
        const stopKey = stops?.join('>') ?? '';
        if (stops?.length && !triedStops.has(stopKey)) {
          if (supplier) usedSuppliers.add(supplier);
          triedStops.add(stopKey);
          forced = stops;
          continue;
        }
        if (supplier) usedSuppliers.add(supplier);
        blocked.add(`${error.from}->${error.to}`);
      }
    }
    throw new Error(`${goal.id} 没有走通的路线：${last}`);
  });
}
