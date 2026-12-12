import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { compileInk } from '../../tools/story/compile.ts';
import { reachEndings } from '../../tools/story/endings.ts';

const json = compileInk(path.resolve(import.meta.dirname, '../../src/story/ink/main.ink')).json;
if (!json) throw new Error('剧本没有编译成功');

describe('eight endings', () => {
  it('reaches every ending from the prologue by a legal route', () => {
    const routes = reachEndings(json);
    expect(routes.map((route) => route.id)).toEqual([
      'ending_1', 'ending_2', 'ending_3', 'ending_4', 'ending_5', 'ending_6', 'ending_7', 'ending_8',
    ]);
    for (const route of routes) {
      expect(route.steps).toBeGreaterThan(10);
      expect(route.choices.length).toBeGreaterThan(0);
    }
  }, 180_000);
});
