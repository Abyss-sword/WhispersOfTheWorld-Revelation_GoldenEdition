const RELATIVE_BASE = `${import.meta.env.BASE_URL ?? './'}assets/`;
/**
 * 用绝对地址：相对地址写进 CSS 变量（如 --screen-bg）后，会按样式表所在目录而不是页面解析
 */
const BASE = typeof document !== 'undefined' ? new URL(RELATIVE_BASE, document.baseURI).href : RELATIVE_BASE;

export const assetUrl = (path: string) => BASE + path.replace(/^\/+/, '');

/** 剧本 #bg 的值相对于 images/background/ */
export const bgUrl = (name: string) => assetUrl(`images/background/${name}`);
/** 剧本 #left/#center/#right 的值相对于 images/sprite/ */
export const spriteUrl = (name: string) => assetUrl(`images/sprite/${name}`);
export const videoUrl = (name: string) => assetUrl(`video/${name}`);
export const imageUrl = (name: string) => assetUrl(`images/${name}`);

/** 音乐名可带或不带扩展名（战斗配置里不带） */
export function audioFile(name: string): string {
  const n = name.trim().toLowerCase();
  return /\.(mp3|ogg|wav|m4a)$/.test(n) ? n : `${n}.mp3`;
}
export const bgmUrl = (name: string) => assetUrl(`bgm/${audioFile(name)}`);

const preloaded = new Set<string>();

/** 预取图片（下一张背景/立绘），失败无所谓 */
export function preloadImage(url: string): void {
  if (preloaded.has(url) || typeof Image === 'undefined') return;
  preloaded.add(url);
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
}
