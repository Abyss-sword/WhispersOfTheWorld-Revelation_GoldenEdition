#!/usr/bin/env node
/**
 * 把 public/assets/images 下的 PNG/JPG 转成 WebP，并改写剧本与代码里的引用。
 *
 *   npm run assets:optimize            转换并改写
 *   npm run assets:optimize -- --dry   只报告，不改文件
 *
 * 依赖 ffmpeg（需带 libwebp）。找不到时用环境变量 FFMPEG 指定路径。
 * about_us/ 不处理：团队静态页直接引用这些文件名。
 * 转换后体积没变小的图片保留原格式。
 */
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const IMAGES = join(ROOT, 'public', 'assets', 'images');
const DRY = process.argv.includes('--dry');
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const MAX_WIDTH = 1920;
const SKIP_DIRS = new Set(['about_us']);
const SOURCE_EXT = /\.(png|jpe?g)$/i;

const posix = (p) => p.split(sep).join('/');

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      if (dir === IMAGES && SKIP_DIRS.has(name)) continue;
      walk(full, out);
    } else if (SOURCE_EXT.test(name)) out.push(full);
  }
  return out;
}

/** 同目录下 a.png 与 a.jpg 并存时，目标名带上原扩展名以免冲突 */
function targetFor(file, all) {
  const ext = extname(file);
  const stem = file.slice(0, -ext.length);
  const clash = all.some((o) => o !== file && o.slice(0, -extname(o).length).toLowerCase() === stem.toLowerCase());
  return clash ? `${stem}-${ext.slice(1).toLowerCase()}.webp` : `${stem}.webp`;
}

function run(args) {
  return new Promise((ok, fail) => {
    const p = spawn(FFMPEG, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => (err += d));
    p.on('error', fail);
    p.on('close', (code) => (code === 0 ? ok() : fail(new Error(err.split('\n').slice(-4).join('\n')))));
  });
}

async function convert(file, target) {
  const rel = posix(relative(IMAGES, file));
  const isSprite = rel.startsWith('sprite/');
  const hasAlpha = /\.png$/i.test(file);
  const args = ['-y', '-v', 'error', '-i', file];
  if (!isSprite) args.push('-vf', `scale='min(${MAX_WIDTH},iw)':-2`);
  args.push('-c:v', 'libwebp', '-quality', isSprite ? '88' : '82', '-compression_level', '6');
  args.push('-pix_fmt', hasAlpha ? 'yuva420p' : 'yuv420p', target);
  await run(args);
  const before = statSync(file).size;
  const after = statSync(target).size;
  if (after >= before) {
    unlinkSync(target);
    return { rel, before, after: before, kept: true };
  }
  unlinkSync(file);
  return { rel, before, after, kept: false };
}

async function pool(items, limit, fn) {
  const results = [];
  let i = 0;
  await Promise.all(
    Array.from({ length: limit }, async () => {
      while (i < items.length) {
        const idx = i++;
        results[idx] = await fn(items[idx]);
      }
    }),
  );
  return results;
}

function textFiles() {
  const out = [join(ROOT, 'index.html')];
  const visit = (dir) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) visit(full);
      else if (/\.(ts|tsx|ink|css)$/.test(name)) out.push(full);
    }
  };
  visit(join(ROOT, 'src'));
  return out;
}

/** 把 old→new（相对 images/）的映射套到所有以引号包起来的图片路径上 */
function rewrite(mapping) {
  const keys = [...mapping.keys()];
  const lookup = (literal) => {
    const lit = literal.replace(/^\.?\//, '');
    return keys.find((k) => k === lit || k.endsWith(`/${lit}`) || lit.endsWith(`/${k}`));
  };
  const swap = (literal, key) => {
    const oldName = key.slice(key.lastIndexOf('/') + 1);
    const newKey = mapping.get(key);
    return literal.slice(0, literal.length - oldName.length) + newKey.slice(newKey.lastIndexOf('/') + 1);
  };
  let changed = 0;
  for (const file of textFiles()) {
    const src = readFileSync(file, 'utf8');
    let next;
    if (file.endsWith('.ink')) {
      next = src.replace(/(#\s*(bg|left|center|right)\s*:\s*)([^\s#]+\.(?:png|jpe?g))/gi, (m, head, kind, value) => {
        const key = lookup(`${kind === 'bg' ? 'background' : 'sprite'}/${value}`);
        return key ? head + swap(value, key) : m;
      });
    } else {
      next = src.replace(/(['"])([^'"\n]+?\.(?:png|jpe?g))\1/gi, (m, q, value) => {
        const key = lookup(value);
        return key ? q + swap(value, key) + q : m;
      });
    }
    if (next !== src) {
      changed++;
      console.log(`  改写引用 ${posix(relative(ROOT, file))}`);
      if (!DRY) writeFileSync(file, next);
    }
  }
  return changed;
}

const kb = (n) => `${(n / 1024).toFixed(0)}KB`;

async function main() {
  if (!existsSync(IMAGES)) throw new Error(`找不到 ${IMAGES}`);
  const files = walk(IMAGES);
  if (!files.length) {
    console.log('没有需要转换的 PNG/JPG。');
    return;
  }
  console.log(`待处理 ${files.length} 张图片${DRY ? '（--dry，只报告）' : ''}`);
  if (DRY) {
    for (const f of files) console.log(`  ${posix(relative(IMAGES, f))} → ${posix(relative(IMAGES, targetFor(f, files)))}`);
    return;
  }
  try {
    await run(['-hide_banner', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=2x2', '-frames:v', '1', '-c:v', 'libwebp', '-f', 'null', '-']);
  } catch (e) {
    throw new Error(`ffmpeg 不可用或缺少 libwebp（${e.message}）。可用环境变量 FFMPEG 指定 ffmpeg 路径。`, { cause: e });
  }

  const targets = new Map(files.map((f) => [f, targetFor(f, files)]));
  const results = await pool(files, Math.max(2, cpus().length - 1), (f) => convert(f, targets.get(f)));

  const mapping = new Map();
  let before = 0;
  let after = 0;
  for (const [i, r] of results.entries()) {
    before += r.before;
    after += r.after;
    if (r.kept) console.log(`  保留原图 ${r.rel}（WebP 未更小）`);
    else mapping.set(r.rel, posix(relative(IMAGES, targets.get(files[i]))));
  }
  console.log(`图片 ${kb(before)} → ${kb(after)}（-${(100 - (after / before) * 100).toFixed(1)}%），转换 ${mapping.size} 张`);
  const changed = rewrite(mapping);
  console.log(`改写了 ${changed} 个文件。请运行 npm run story:lint 确认引用完整。`);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
