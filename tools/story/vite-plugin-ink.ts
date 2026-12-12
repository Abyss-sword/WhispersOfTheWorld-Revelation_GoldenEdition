import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { compileInk } from './compile.ts';
import { collectAssets } from './assets.ts';
import { emitStoryGraph } from './graph.ts';

/**
 * 让 `import story, { assets } from './main.ink'` 得到编译后的 Ink JSON 字符串和各场景资源清单。
 * INCLUDE 的子文件会加入监听，改任何一个 .ink 都会触发热更新。
 */
export function inkPlugin(): Plugin {
  return {
    name: 'wotw-ink',
    // Generate before Vite reads the route-map JSON, including on the first build after editing Ink.
    buildStart() { emitStoryGraph(); },
    transform(_code, id) {
      if (!id.endsWith('.ink')) return null;
      const file = id.split('?')[0];
      const result = compileInk(file);
      for (const f of result.files) this.addWatchFile(f);
      for (const w of result.warnings) this.warn(w);
      if (result.errors.length || !result.json) {
        this.error(`Ink 编译失败:\n${result.errors.join('\n')}`);
      }
      const assets = collectAssets(result.files.map((f) => ({ file: f, text: fs.readFileSync(f, 'utf8') })));
      if (path.basename(file) === 'main.ink') emitStoryGraph();
      return { code: `export default ${JSON.stringify(result.json)};\nexport const assets = ${JSON.stringify(assets)};`, map: null };
    },
    handleHotUpdate(ctx) {
      if (!ctx.file.endsWith('.ink')) return;
      const mods = [...ctx.server.moduleGraph.idToModuleMap.values()].filter((m) => m.id?.endsWith('main.ink'));
      return mods.length ? mods : undefined;
    },
  };
}
