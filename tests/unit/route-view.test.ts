import { describe, expect, it } from 'vitest';
import { sceneChart, sceneRoute, visitedScenes, branchHints, type RouteMap } from '../../src/story/route-view';

const map: RouteMap = {
  scenes: [
    { id: 'a', title: '甲', entry: 'a.start' },
    { id: 'b', title: '乙', entry: 'b.start' },
  ],
  blocks: [
    {
      id: 'a.start',
      scene: 'a',
      head: 'start',
      tail: 'ask',
      size: 3,
      title: '你来了。准备好了吗？',
      lines: ['你来了。', '准备好了吗？'],
      battle: false,
      video: false,
      outs: [
        { to: 'a.yes', label: '答应', end: false },
        { to: 'a.no', label: '拒绝', end: false },
      ],
    },
    {
      id: 'a.yes',
      scene: 'a',
      head: 'yes',
      tail: 'yes',
      size: 1,
      title: '你答应了',
      battle: false,
      video: false,
      outs: [{ to: 'b.start', label: null, end: false }],
    },
    {
      id: 'a.no',
      scene: 'a',
      head: 'no',
      tail: 'no_end',
      size: 2,
      title: '你拒绝了',
      battle: true,
      video: false,
      outs: [{ to: null, label: null, end: true }],
    },
    {
      id: 'a.loop',
      scene: 'a',
      head: 'loop',
      tail: 'loop',
      size: 1,
      title: '再看一次',
      battle: false,
      video: false,
      outs: [{ to: 'a.start', label: '回到开头', end: false }],
    },
    {
      id: 'b.start',
      scene: 'b',
      head: 'start',
      tail: 'start',
      size: 1,
      title: '另一处',
      battle: false,
      video: false,
      outs: [],
    },
  ],
};

describe('sceneRoute', () => {
  it('does not reveal unseen destinations or choices the player has not reached', () => {
    expect(branchHints(map, 'a', new Set(['a.start', 'a.yes']))).toEqual([]);
    const hints = branchHints(map, 'a', new Set(['a.start', 'a.ask', 'a.yes']));
    expect(hints).toHaveLength(1);
    expect(hints[0].options).toEqual(['拒绝']);
    expect(JSON.stringify(hints)).not.toContain('你拒绝了');
    expect(JSON.stringify(hints)).not.toContain('no_end');
  });
  it('只画出已经经过的分支，并连到别的场景', () => {
    const visited = new Set(['a.start', 'a.yes', 'b.start']);
    expect(visitedScenes(map, visited).map((s) => s.id)).toEqual(['a', 'b']);
    const route = sceneRoute(map, 'a', visited);
    expect(route.root?.block.id).toBe('a.start');
    expect(route.root?.branches.map((b) => b.label)).toEqual(['答应']);
    expect(route.root?.branches[0].node?.block.id).toBe('a.yes');
    expect(route.root?.branches[0].node?.branches[0].sceneId).toBe('b');
    expect(route.root?.branches[0].node?.branches[0].sceneTitle).toBe('乙');
    expect(route.extra).toEqual([]);
  });

  it('结局标记要等段落的最后一句也经过了才出现', () => {
    const early = sceneRoute(map, 'a', new Set(['a.start', 'a.no']));
    const no = early.root?.branches.find((b) => b.label === '拒绝');
    expect(no?.node?.block.id).toBe('a.no');
    expect(no?.node?.branches).toEqual([]);
    const done = sceneRoute(map, 'a', new Set(['a.start', 'a.no', 'a.no_end']));
    expect(done.root?.branches.find((b) => b.label === '拒绝')?.node?.branches[0].end).toBe(true);
  });

  it('回到已画出的段落时只留引用，不重复展开', () => {
    const route = sceneRoute(map, 'a', new Set(['a.start', 'a.loop']));
    expect(route.extra[0]?.branches[0].refId).toBe('a.start');
    expect(route.extra[0]?.branches[0].node).toBeNull();
  });

  it('流程图只留下选择、小游戏和关键事件', () => {
    const chart = sceneChart(map, 'a', new Set(['a.start', 'a.yes', 'a.no', 'a.no_end']));
    const kinds = chart.nodes.map((n) => `${n.kind}:${n.full}`);
    expect(kinds).toContain('choice:准备好了吗？');
    expect(kinds).toContain('option:答应');
    expect(kinds).toContain('option:拒绝');
    expect(chart.nodes.some((n) => n.kind === 'game' && n.jumpId === 'a.no')).toBe(true);
    expect(chart.nodes.some((n) => n.jumpId === 'a.yes' && n.kind !== 'option')).toBe(false);
    expect(chart.edges.some((e) => e.from === 'a.start' && e.to.startsWith('a.start#'))).toBe(true);
    const yes = chart.nodes.find((n) => n.full === '答应');
    expect(yes?.summary).toBe('');
    const game = chart.nodes.find((n) => n.kind === 'game');
    expect(game?.summary.startsWith('在这里迎战')).toBe(true);
  });
});
