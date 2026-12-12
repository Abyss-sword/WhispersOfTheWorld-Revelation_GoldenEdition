import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { signal } from '@preact/signals';

export const STAGE_W = 1920;
export const STAGE_H = 1080;

/** 舞台缩放比例（舞台像素 → 屏幕像素），供需要换算坐标的组件使用 */
export const stageScale = signal(1);

/**
 * 固定 1920×1080 的设计画布，等比缩放后居中；多余区域用当前背景的模糊版填充（而不是黑边）。
 * 所有界面都按 1920×1080 写尺寸，任何窗口比例都保持同一构图。
 */
export function Stage({ backdrop, children }: { backdrop?: string | null; children: ComponentChildren }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current!;
    const fit = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const s = Math.min(vw / STAGE_W, vh / STAGE_H);
      stageScale.value = s;
      el.style.setProperty('--stage-scale', String(s));
      el.style.transform = `translate(${(vw - STAGE_W * s) / 2}px, ${(vh - STAGE_H * s) / 2}px) scale(${s})`;
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  return (
    <div class="viewport">
      <div class="letterbox" style={backdrop ? { backgroundImage: `url("${backdrop}")` } : undefined} aria-hidden="true" />
      <div class="stage" ref={ref}>
        {children}
      </div>
    </div>
  );
}
