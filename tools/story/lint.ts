/**
 * 剧本与资源一致性检查：npm run story:lint
 * 错误（退出码 1）：编译失败、引用的资源不存在（区分大小写）、未知战斗/成就/卡牌、图鉴规则指向不存在的节点。
 * 警告：剧本里的 MISSING-TARGET、未被使用的战斗/成就、音乐鉴赏数据与剧本不一致。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileInk } from './compile.ts';
import { collectAssets } from './assets.ts';
import { BATTLES } from '../../src/story/battles.ts';
import { ACHIEVEMENTS } from '../../src/data/achievements.ts';
import { CARD_UNLOCK_RULES } from '../../src/data/cardUnlocks.ts';
import { TRACKS } from '../../src/data/music.ts';
import { TEAM } from '../../src/data/team.ts';
import { CARD_TEMPLATES } from '../../src/minigames/card_game/data/CardData.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const INK = path.join(ROOT, 'src/story/ink/main.ink');
const ASSETS = path.join(ROOT, 'public/assets');

const errors: string[] = [];
const warnings: string[] = [];

function listFiles(dir: string, base = dir, out = new Set<string>()): Set<string> {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) listFiles(p, base, out);
    else out.add(path.relative(base, p).split(path.sep).join('/'));
  }
  return out;
}

const files = listFiles(ASSETS);
const has = (rel: string) => files.has(rel);
const audioFile = (n: string) => (/\.(mp3|ogg|wav|m4a)$/i.test(n) ? n : `${n}.mp3`);

// 1. 编译
const compiled = compileInk(INK);
for (const e of compiled.errors) errors.push(`Ink: ${e}`);
for (const w of compiled.warnings) warnings.push(`Ink: ${w}`);

const sources = compiled.files.map((f) => ({ file: f, text: fs.readFileSync(f, 'utf8') }));
const scenes = collectAssets(sources);
const allText = sources.map((s) => s.text.split(/\r?\n/).filter((l) => !l.trimStart().startsWith('//')).join('\n')).join('\n');

function readCode(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist') continue;
      readCode(full, out);
    } else if (/\.tsx?$/.test(entry.name)) out.push(fs.readFileSync(full, 'utf8'));
  }
  return out;
}

const codeText = readCode(path.join(ROOT, 'src')).join('\n');

// 2. 资源存在性
const refBgm = new Set<string>();
for (const [scene, a] of Object.entries(scenes)) {
  for (const v of a.bg) if (!has(`images/background/${v}`)) errors.push(`${scene}: 背景不存在 images/background/${v}`);
  for (const v of a.sprite) if (!has(`images/sprite/${v}`)) errors.push(`${scene}: 立绘不存在 images/sprite/${v}`);
  for (const v of a.video) if (!has(`video/${v}`)) errors.push(`${scene}: 视频不存在 video/${v}`);
  for (const v of [...a.bgm, ...a.sfx]) {
    const f = audioFile(v);
    refBgm.add(f);
    if (!has(`bgm/${f}`)) errors.push(`${scene}: 音频不存在 bgm/${f}`);
  }
}

// 3. 战斗
const usedBattles = new Set(Object.values(scenes).flatMap((a) => a.game));
for (const key of usedBattles) if (!BATTLES[key]) errors.push(`剧本引用了未定义的战斗 #game:${key}`);
for (const [key, spec] of Object.entries(BATTLES)) {
  if (!usedBattles.has(key)) warnings.push(`战斗 ${key} 未被剧本使用`);
  const c = spec.config;
  for (const id of c.featuredCards ?? []) if (!CARD_TEMPLATES[id]) errors.push(`战斗 ${key}: 未知剧情战技 ${id}`);
  if (c.backgroundImage && !has(`images/background/${c.backgroundImage}`)) errors.push(`战斗 ${key}: 背景不存在 ${c.backgroundImage}`);
  const bgms = [c.bgm ?? 'bgm9', c.disasterLordBgm?.phase1, c.disasterLordBgm?.phase2, c.disasterLordBgm?.phase3].filter((x): x is string => !!x);
  for (const b of bgms) {
    const f = audioFile(b.toLowerCase());
    refBgm.add(f);
    if (!has(`bgm/${f}`)) errors.push(`战斗 ${key}: 音乐不存在 bgm/${f}`);
  }
  const decks = [c.player?.deck, c.opponent?.deck].filter((d): d is Record<string, number> => !!d && typeof d === 'object');
  for (const d of decks) for (const id of Object.keys(d)) if (!CARD_TEMPLATES[id]) errors.push(`战斗 ${key}: 未知卡牌 ${id}`);
}

// 4. 成就与卡牌引用
const achIds = new Set(ACHIEVEMENTS.map((a) => a.id));
const usedAch = new Set([...allText.matchAll(/(?:unlock|has)_achievement\("([^"]+)"\)/g)].map((m) => m[1]));
for (const match of codeText.matchAll(/unlockAchievement\(\s*['"]([^'"]+)['"]\s*\)/g)) usedAch.add(match[1]);
for (const id of usedAch) if (!achIds.has(id)) errors.push(`剧本引用了未定义的成就 "${id}"`);
for (const a of ACHIEVEMENTS) {
  if (a.unavailable && usedAch.has(a.id)) warnings.push(`成就 ${a.id} 已可在剧本中获得，应去掉 unavailable 标记`);
  if (!a.unavailable && !usedAch.has(a.id)) errors.push(`成就 ${a.id} 在剧本中无法获得（若确实未实装，请标记 unavailable）`);
}
for (const m of allText.matchAll(/(?:add_card|remove_card|has_card|card_count)\("([^"]+)"/g)) {
  if (!CARD_TEMPLATES[m[1]]) errors.push(`剧本引用了未知卡牌 "${m[1]}"`);
}

// 5. 图鉴解锁规则
const nodeIds = new Set([...allText.matchAll(/#(?:id|alias):(\S+)/g)].map((m) => m[1]));
const sceneIds = new Set(Object.keys(scenes));
for (const r of CARD_UNLOCK_RULES) {
  if (!CARD_TEMPLATES[r.cardId]) errors.push(`图鉴规则：未知卡牌 ${r.cardId}`);
  if (r.node && !nodeIds.has(r.node)) errors.push(`图鉴规则 ${r.cardId}：节点 ${r.node} 不存在`);
  if (r.scene && !sceneIds.has(r.scene)) errors.push(`图鉴规则 ${r.cardId}：场景 ${r.scene} 不存在`);
}

// 6. 剧本里的断链
for (const m of allText.matchAll(/MISSING-TARGET: (\S+?) ?\*\//g)) warnings.push(`剧本跳转目标不存在（运行时视为结局）：${m[1]}`);

// 7. 代码里直接指定的曲目，例如无尽模式。音乐目录本身不算引用。
for (const name of codeText.matchAll(/\bbgm\s*:\s*['"]([^'"]+)['"]/g)) {
  const f = audioFile(name[1].toLowerCase());
  refBgm.add(f);
  if (!has(`bgm/${f}`)) errors.push(`代码引用了不存在的音乐 bgm/${f}`);
}

// 8. 音乐鉴赏
for (const tr of TRACKS) {
  if (!has(`bgm/${tr.file}`)) errors.push(`音乐鉴赏：文件不存在 bgm/${tr.file}`);
  if (tr.kind === 'se') continue;
  const referenced = refBgm.has(tr.file) || tr.file === 'bgm_main.mp3';
  if (tr.free && referenced) warnings.push(`音乐鉴赏：${tr.file} 剧情中会播放，不必标记 free`);
  if (!tr.free && !referenced) errors.push(`音乐鉴赏：${tr.file} 剧情中从不播放，应标记 free 否则永远无法解锁`);
}
const listed = new Set(TRACKS.map((t) => t.file));
for (const f of refBgm) if (!listed.has(f) && !/^card_/.test(f)) warnings.push(`音乐鉴赏缺少剧情中使用的曲目 ${f}`);
for (const f of files) {
  if (f.startsWith('bgm/') && !listed.has(f.slice(4))) warnings.push(`音频文件 ${f} 未列入音乐鉴赏`);
}

// 8. 团队头像
for (const m of TEAM) if (!has(`images/about_us/detail/${m.photo}`)) errors.push(`团队头像不存在 ${m.photo}`);

const total = Object.values(scenes).reduce((n, a) => n + a.bg.length + a.sprite.length, 0);
console.log(`剧本检查：${sceneIds.size} 个场景，${nodeIds.size} 个节点 id，${Object.keys(BATTLES).length} 场战斗，${total} 处图像引用`);
for (const w of warnings) console.warn(`  ⚠ ${w}`);
for (const e of errors) console.error(`  ✖ ${e}`);
console.log(errors.length ? `✖ ${errors.length} 个错误，${warnings.length} 个警告` : `✔ 无错误，${warnings.length} 个警告`);
process.exitCode = errors.length ? 1 : 0;
