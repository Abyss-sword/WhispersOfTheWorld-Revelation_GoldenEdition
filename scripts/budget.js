/**
 * 性能预算：npm run build 之后自动执行，超出预算时退出码为 1。
 * - 首屏：index.html 直接引用的 JS/CSS（含 modulepreload），按 gzip 计
 * - 单个按需加载的 chunk（剧本、卡牌战斗等）
 * - 全部 JS 合计
 * - 单张图片大小（只警告：原图压缩见 npm run assets:optimize）
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const KB = 1024;
const BUDGET = {
  initial: 90 * KB,
  chunk: 160 * KB,
  totalJs: 360 * KB,
  image: 900 * KB,
};

if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  console.error('dist/index.html 不存在，请先 vite build');
  process.exit(1);
}

const gz = (file) => zlib.gzipSync(fs.readFileSync(file), { level: 9 }).length;
const fmt = (n) => `${(n / KB).toFixed(1)} KB`;

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const html = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
const initialFiles = [...html.matchAll(/(?:src|href)="\.?\/?([^"]+\.(?:js|css))"/g)].map((m) => path.join(DIST, m[1]));
const files = walk(DIST);
const js = files.filter((f) => f.endsWith('.js'));

const problems = [];
const warnings = [];

const initial = initialFiles.reduce((n, f) => n + gz(f), 0);
if (initial > BUDGET.initial) problems.push(`首屏 JS/CSS ${fmt(initial)} 超出预算 ${fmt(BUDGET.initial)}`);

let totalJs = 0;
const rows = [];
for (const f of js) {
  const rel = path.relative(DIST, f).split(path.sep).join('/');
  const size = gz(f);
  totalJs += size;
  rows.push([rel, size]);
  if (!initialFiles.includes(f) && size > BUDGET.chunk) problems.push(`${path.basename(f)} ${fmt(size)} 超出单个 chunk 预算 ${fmt(BUDGET.chunk)}`);
}
if (totalJs > BUDGET.totalJs) problems.push(`JS 合计 ${fmt(totalJs)} 超出预算 ${fmt(BUDGET.totalJs)}`);

for (const f of files) {
  if (!/\.(png|jpe?g|webp|gif)$/i.test(f)) continue;
  const size = fs.statSync(f).size;
  if (size > BUDGET.image) warnings.push(`${path.relative(DIST, f)} ${fmt(size)}`);
}

console.log('\n性能预算（gzip）');
console.log(`  首屏 JS/CSS  ${fmt(initial).padStart(10)}  / ${fmt(BUDGET.initial)}`);
console.log(`  JS 合计      ${fmt(totalJs).padStart(10)}  / ${fmt(BUDGET.totalJs)}`);
for (const [name, size] of rows.sort((a, b) => b[1] - a[1])) console.log(`    ${fmt(size).padStart(10)}  ${name}`);
if (warnings.length) {
  console.log(`\n  ⚠ ${warnings.length} 张图片超过 ${fmt(BUDGET.image)}（建议运行 npm run assets:optimize）：`);
  for (const w of warnings.slice(0, 10)) console.log(`    ${w}`);
  if (warnings.length > 10) console.log(`    ……另有 ${warnings.length - 10} 张`);
}
if (problems.length) {
  console.error('\n✖ 超出预算：');
  for (const p of problems) console.error(`  ${p}`);
  process.exit(1);
}
console.log('\n✔ 预算内');
