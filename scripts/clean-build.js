import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const allowed = new Set(['dist', 'dist-e2e']);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const name = process.argv[2] || 'dist';
if (!allowed.has(name)) throw new Error(`只能清理 dist、dist-e2e 或 dist-action3d，当前是 ${name}`);
const output = path.join(root, name);
if (path.dirname(output) !== root || path.basename(output) !== name) throw new Error('Invalid build output directory');
function removeDirectory(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory() && !entry.isSymbolicLink()) removeDirectory(target);
    else fs.unlinkSync(target);
  }
  fs.rmdirSync(directory);
}
if (fs.existsSync(output)) {
  if (fs.realpathSync(output) !== path.join(fs.realpathSync(root), name)) throw new Error('Build output points outside the workspace');
  removeDirectory(output);
}
