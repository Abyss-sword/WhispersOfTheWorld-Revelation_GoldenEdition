/**
 * 构建浏览器测试包到 dist-e2e，不覆盖玩家用的 dist。
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const vite = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js');
const clean = path.join(root, 'scripts', 'clean-build.js');

console.log('构建测试包 dist-e2e');
const wiped = spawnSync(process.execPath, [clean, 'dist-e2e'], { cwd: root, stdio: 'inherit' });
if (wiped.status !== 0) process.exit(wiped.status === null ? 1 : wiped.status);
const build = spawnSync(process.execPath, [vite, 'build', '--outDir', 'dist-e2e', '--emptyOutDir'], {
  cwd: root,
  stdio: 'inherit',
});
process.exit(build.status === null ? 1 : build.status);
