import path from 'node:path';
import { probeScanVerdict, scanAssetScripts } from './probe.ts';

const args = process.argv.slice(2);
const expectProbe = args.includes('--expect-probe');
const rootArg = args.find((arg) => !arg.startsWith('--')) ?? 'dist';
const root = path.resolve(rootArg);

let scanned;
try {
  scanned = scanAssetScripts(path.join(root, 'assets'));
} catch (error) {
  console.error(error instanceof Error ? error.message : '扫描失败');
  process.exit(1);
}

const verdict = probeScanVerdict(scanned.hits, expectProbe);
if (!verdict.ok) {
  console.error(verdict.detail);
  console.error(`${root} 的行动探针检查没有通过`);
  process.exit(1);
}
console.log(`${root} 的 ${scanned.files} 个脚本${verdict.detail}`);
