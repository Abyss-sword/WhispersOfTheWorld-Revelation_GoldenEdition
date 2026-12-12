import { useEffect, useRef } from 'preact/hooks';

/** 返回 true 表示已处理，不再交给下层 */
export type KeyHandler = (e: KeyboardEvent) => boolean | void;

interface Layer {
  down: KeyHandler;
  up?: KeyHandler;
}

const stack: Layer[] = [];

function typingTarget(e: KeyboardEvent): boolean {
  const el = e.target as HTMLElement | null;
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable) && (el as HTMLInputElement).type !== 'range';
}

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select, [tabindex]:not([tabindex="-1"])';

/** 方向键在最上层的 [data-scope] 内移动焦点（键盘与手柄方向键共用） */
function moveFocus(dir: 1 | -1): boolean {
  const scopes = document.querySelectorAll<HTMLElement>('[data-scope]');
  const scope = scopes[scopes.length - 1];
  if (!scope) return false;
  const items = [...scope.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
  if (!items.length) return false;
  const i = items.indexOf(document.activeElement as HTMLElement);
  const next = items[i < 0 ? (dir > 0 ? 0 : items.length - 1) : (i + dir + items.length) % items.length];
  next.focus();
  return true;
}

function onKeyDown(e: KeyboardEvent): void {
  if (typingTarget(e) && e.key !== 'Escape') return;
  for (let i = stack.length - 1; i >= 0; i--) {
    if (stack[i].down(e)) {
      e.preventDefault();
      return;
    }
  }
  if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
    if (moveFocus(1)) e.preventDefault();
  } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
    if (moveFocus(-1)) e.preventDefault();
  }
}

function onKeyUp(e: KeyboardEvent): void {
  for (let i = stack.length - 1; i >= 0; i--) if (stack[i].up?.(e)) return;
}

if (typeof window !== 'undefined') {
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
}

/** 注册一层按键处理；组件卸载时自动移除。后注册的优先 */
export function useKeys(down: KeyHandler, up?: KeyHandler): void {
  const ref = useRef<Layer>({ down, up });
  ref.current.down = down;
  ref.current.up = up;
  useEffect(() => {
    const layer: Layer = { down: (e) => ref.current.down(e), up: (e) => ref.current.up?.(e) };
    stack.push(layer);
    return () => {
      const i = stack.indexOf(layer);
      if (i >= 0) stack.splice(i, 1);
    };
  }, []);
}

// ───── 手柄：映射成键盘事件，界面只需处理键盘 ─────

const PAD_KEYS: Record<number, string> = {
  1: 'Escape', // B
  2: 'a', // X：自动
  3: 'l', // Y：回看
  4: 'Backspace', // LB：回退
  5: 'Control', // RB：按住快进
  8: 'h', // Back：隐藏界面
  9: 'Escape', // Start：菜单
  12: 'ArrowUp',
  13: 'ArrowDown',
  14: 'ArrowLeft',
  15: 'ArrowRight',
};

function synth(type: 'keydown' | 'keyup', key: string): void {
  window.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true }));
}

let padFrame = 0;
const pressed = new Map<string, boolean>();

function pollPads(): void {
  padFrame = requestAnimationFrame(pollPads);
  const pads = navigator.getGamepads?.() ?? [];
  for (const pad of pads) {
    if (!pad) continue;
    pad.buttons.forEach((b, i) => {
      const id = `${pad.index}:${i}`;
      const was = pressed.get(id) ?? false;
      if (b.pressed === was) return;
      pressed.set(id, b.pressed);
      if (i === 0) {
        // A：有焦点按钮就点击它，否则相当于回车（推进剧情）
        if (!b.pressed) return;
        const el = document.activeElement as HTMLElement | null;
        if (el && el !== document.body && el.matches(FOCUSABLE)) el.click();
        else synth('keydown', 'Enter');
        return;
      }
      const key = PAD_KEYS[i];
      if (key) synth(b.pressed ? 'keydown' : 'keyup', key);
    });
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('gamepadconnected', () => {
    if (!padFrame) pollPads();
  });
  window.addEventListener('gamepaddisconnected', () => {
    if (!(navigator.getGamepads?.() ?? []).some(Boolean)) {
      cancelAnimationFrame(padFrame);
      padFrame = 0;
    }
  });
}

export async function toggleFullscreen(): Promise<void> {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
  } catch {
    /* 浏览器拒绝（如 iframe 内）时忽略 */
  }
}
