import { SPRITE_SLOTS, type VisualState } from '../engine/story/tags';
import type { Beat } from '../engine/story/StoryEngine';
import { bgUrl, spriteUrl } from '../engine/assets';

const W = 384;
const H = 216;

function load(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/**
 * 按画面状态重新绘制一张缩略图（背景 + 立绘），而不是截屏：
 * 不依赖额外库，也不受界面覆盖层影响。JPEG 约 10–20 KB。
 */
export async function captureThumbnail(visual: VisualState, _beat: Beat): Promise<string | undefined> {
  if (typeof document === 'undefined') return undefined;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return undefined;
  ctx.fillStyle = '#0b0e12';
  ctx.fillRect(0, 0, W, H);

  const [bg, ...sprites] = await Promise.all([
    visual.bg ? load(bgUrl(visual.bg)) : Promise.resolve(null),
    ...SPRITE_SLOTS.map((slot) => (visual.sprites[slot] ? load(spriteUrl(visual.sprites[slot]!)) : Promise.resolve(null))),
  ]);
  if (bg) {
    const s = Math.max(W / bg.naturalWidth, H / bg.naturalHeight);
    const w = bg.naturalWidth * s;
    const h = bg.naturalHeight * s;
    ctx.drawImage(bg, (W - w) / 2, (H - h) / 2, w, h);
  }
  SPRITE_SLOTS.forEach((slot, i) => {
    const img = sprites[i];
    if (!img) return;
    const h = H * 0.92;
    const w = (img.naturalWidth / img.naturalHeight) * h;
    const cx = { left: 0.22, center: 0.5, right: 0.78 }[slot] * W;
    ctx.drawImage(img, cx - w / 2, H - h, w, h);
  });
  try {
    return canvas.toDataURL('image/jpeg', 0.72);
  } catch {
    return undefined;
  }
}
