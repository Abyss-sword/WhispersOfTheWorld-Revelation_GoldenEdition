import { useEffect, useRef, useState } from 'preact/hooks';
import { SPRITE_SLOTS, type VisualState } from '../../engine/story/tags';
import { bgUrl, spriteUrl } from '../../engine/assets';

const FADE_MS = 500;

interface Frame {
  key: number;
  src: string | null;
}

/** 新图淡入盖在旧图上，淡入结束后移除旧图 */
function Crossfade({ src, class: cls, alt = '' }: { src: string | null; class: string; alt?: string }) {
  const [frames, setFrames] = useState<Frame[]>(() => [{ key: 0, src }]);
  const seq = useRef(0);
  useEffect(() => {
    setFrames((f) => (f[f.length - 1].src === src ? f : [...f.slice(-1), { key: ++seq.current, src }]));
  }, [src]);
  useEffect(() => {
    if (frames.length < 2) return;
    const id = setTimeout(() => setFrames((f) => f.slice(-1)), FADE_MS + 50);
    return () => clearTimeout(id);
  }, [frames]);
  return (
    <>
      {frames.map((f, i) =>
        f.src ? (
          <img key={f.key} class={`${cls} ${i === frames.length - 1 && frames.length > 1 ? 'fade-in' : ''}`} src={f.src} alt={alt} decoding="async" draggable={false} />
        ) : null,
      )}
    </>
  );
}

export function SceneLayers({ visual }: { visual: VisualState }) {
  return (
    <div class="scene-layers" aria-hidden="true">
      <div class="bg-layer">
        <Crossfade src={visual.bg ? bgUrl(visual.bg) : null} class="bg-img" />
      </div>
      <div class="sprite-layer">
        {SPRITE_SLOTS.map((slot) => (
          <div key={slot} class={`sprite-slot ${slot}`}>
            <Crossfade src={visual.sprites[slot] ? spriteUrl(visual.sprites[slot]!) : null} class="sprite-img" />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * 打字机效果。speed = 每秒字数，0 表示瞬间显示。
 * 返回已显示的字数；complete() 立刻显示全部。
 */
export function useTypewriter(text: string, speed: number, instant: boolean, resetKey: unknown) {
  const [count, setCount] = useState(instant || speed <= 0 ? text.length : 0);
  const done = count >= text.length;
  useEffect(() => {
    if (instant || speed <= 0) {
      setCount(text.length);
      return;
    }
    setCount(0);
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const n = Math.min(text.length, Math.floor(((now - start) / 1000) * speed) + 1);
      setCount(n);
      if (n < text.length) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [text, speed, instant, resetKey]);
  return { count: Math.min(count, text.length), done, complete: () => setCount(text.length) };
}
