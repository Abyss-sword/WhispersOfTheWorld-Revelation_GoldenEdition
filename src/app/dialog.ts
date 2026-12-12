import { signal } from '@preact/signals';

export interface ConfirmRequest {
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  resolve: (ok: boolean) => void;
}

export const confirmRequest = signal<ConfirmRequest | null>(null);

/** 应用内确认框（替代 window.confirm，可用键盘/手柄操作且样式统一） */
export function confirm(message: string, opts: { confirmLabel?: string; danger?: boolean } = {}): Promise<boolean> {
  confirmRequest.value?.resolve(false);
  return new Promise((resolve) => {
    confirmRequest.value = {
      message,
      ...opts,
      resolve: (ok) => {
        confirmRequest.value = null;
        resolve(ok);
      },
    };
  });
}
