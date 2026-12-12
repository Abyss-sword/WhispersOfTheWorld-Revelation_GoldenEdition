import { signal } from '@preact/signals';

export type ToastKind = 'info' | 'success' | 'warn' | 'error' | 'achievement' | 'card';

export interface Toast {
  id: number;
  kind: ToastKind;
  text: string;
}

export const toasts = signal<Toast[]>([]);
let seq = 0;

export function toast(text: string, kind: ToastKind = 'info', ms = kind === 'error' ? 6000 : 3200): void {
  const id = ++seq;
  // 同样的提示短时间内只显示一次（例如连续快存）
  toasts.value = [...toasts.value.filter((t) => t.text !== text), { id, kind, text }].slice(-5);
  setTimeout(() => {
    toasts.value = toasts.value.filter((t) => t.id !== id);
  }, ms);
}
