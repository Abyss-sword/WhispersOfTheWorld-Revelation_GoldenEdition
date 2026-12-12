/** 从 .ink 源码里收集每个场景引用的资源（标签），供运行时预加载与剧本检查使用 */
export interface SceneAssets {
  bg: string[];
  sprite: string[];
  bgm: string[];
  sfx: string[];
  video: string[];
  game: string[];
  action: string[];
}

const TAG = /#(bg|left|center|right|bgm|sfx|video|game|action):([^#\r\n]+?)(?=\s*(?:#|$))/gm;
const KNOT = /^===\s*(\w+)\s*===/m;

export function collectAssets(sources: { file: string; text: string }[]): Record<string, SceneAssets> {
  const out: Record<string, SceneAssets> = {};
  for (const { text } of sources) {
    const knot = KNOT.exec(text)?.[1];
    if (!knot) continue;
    const sets = { bg: new Set<string>(), sprite: new Set<string>(), bgm: new Set<string>(), sfx: new Set<string>(), video: new Set<string>(), game: new Set<string>(), action: new Set<string>() };
    for (const line of text.split(/\r?\n/)) {
      if (line.trimStart().startsWith('//')) continue;
      for (const m of line.matchAll(TAG)) {
        const v = m[2].trim();
        if (!v || v === 'none' || v === 'null') continue;
        const kind = m[1] === 'left' || m[1] === 'center' || m[1] === 'right' ? 'sprite' : (m[1] as keyof typeof sets);
        sets[kind].add(v);
      }
    }
    out[knot] = Object.fromEntries(Object.entries(sets).map(([k, s]) => [k, [...s].sort()])) as unknown as SceneAssets;
  }
  return out;
}
