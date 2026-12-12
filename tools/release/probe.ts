import fs from 'node:fs';
import path from 'node:path';

/** 正式包里不能留下这些名字。bladeId 只出现在行动测试探针里。 */
export const PROBE_MARKERS = ['__wotwFactory', '__wotwAssetLoad', 'bladeId'] as const;

export function probeMarkersIn(source: string): string[] {
  return PROBE_MARKERS.filter((marker) => source.includes(marker));
}

export function scanAssetScripts(directory: string): { files: number; hits: { file: string; markers: string[] }[] } {
  if (!fs.existsSync(directory)) throw new Error(`没有找到 ${directory}`);
  const names = fs.readdirSync(directory).filter((name) => name.endsWith('.js'));
  if (names.length === 0) throw new Error(`${directory} 里没有 js`);
  const hits: { file: string; markers: string[] }[] = [];
  for (const name of names) {
    const markers = probeMarkersIn(fs.readFileSync(path.join(directory, name), 'utf8'));
    if (markers.length > 0) hits.push({ file: name, markers });
  }
  return { files: names.length, hits };
}

export function probeScanVerdict(
  hits: readonly { file: string; markers: readonly string[] }[],
  expectProbe: boolean,
): { ok: boolean; detail: string } {
  const found = new Set(hits.flatMap((hit) => hit.markers));
  if (expectProbe) {
    const missing = PROBE_MARKERS.filter((marker) => !found.has(marker));
    if (missing.length > 0) return { ok: false, detail: `测试包缺少 ${missing.join('、')}` };
    return { ok: true, detail: '保留了行动测试探针' };
  }
  if (hits.length > 0) {
    return {
      ok: false,
      detail: hits.map((hit) => `${hit.file}: ${hit.markers.join(', ')}`).join('\n'),
    };
  }
  return { ok: true, detail: '没有行动测试探针' };
}
