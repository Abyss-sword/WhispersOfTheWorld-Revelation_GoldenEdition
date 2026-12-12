import type { ButtonHTMLAttributes, ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { useKeys } from '../app/input';
import { confirmRequest } from '../app/dialog';
import { toasts } from '../app/toast';
import { t } from '../app/i18n';
import { audio } from '../engine/audio';
import { signal } from '@preact/signals';

/** 打开中的模态框数量；游戏画面据此暂停按键推进 */
export const openModals = signal(0);

export const uiClick = () => audio.playSfx('card_hover', 'ui');

/** 打开时把焦点放进来，方便键盘/手柄直接操作 */
function useAutoFocus(ref: { current: HTMLElement | null }) {
  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>('[autofocus], [data-autofocus], button, input');
    el?.focus({ preventScroll: true });
  }, []);
}

/** 全屏菜单页：标题栏 + 返回 + 内容。Esc 返回 */
export function Screen(props: { title: string; onBack: () => void; class?: string; actions?: ComponentChildren; children: ComponentChildren; bg?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useAutoFocus(ref);
  useKeys((e) => {
    if (e.key === 'Escape') {
      props.onBack();
      return true;
    }
  });
  return (
    <section class={`screen ${props.class ?? ''}`} ref={ref} data-scope style={props.bg ? { '--screen-bg': `url("${props.bg}")` } : undefined}>
      <header class="screen-head">
        <button class="btn ghost back" onClick={props.onBack} aria-label={t('common.back')}>
          <span aria-hidden="true">←</span> {t('common.back')}
        </button>
        <h1>{props.title}</h1>
        <div class="screen-actions">{props.actions}</div>
      </header>
      <div class="screen-body">{props.children}</div>
    </section>
  );
}

export function Modal(props: { title?: string; onClose: () => void; class?: string; children: ComponentChildren; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useAutoFocus(ref);
  useEffect(() => {
    openModals.value++;
    return () => void openModals.value--;
  }, []);
  useKeys((e) => {
    if (e.key === 'Escape') {
      props.onClose();
      return true;
    }
    return false;
  });
  return (
    <div class="modal-backdrop" onClick={(e) => e.target === e.currentTarget && props.onClose()}>
      <div class={`modal ${props.wide ? 'wide' : ''} ${props.class ?? ''}`} role="dialog" aria-modal="true" aria-label={props.title} ref={ref} data-scope>
        {props.title && (
          <header class="modal-head">
            <h2>{props.title}</h2>
            <button class="btn icon" onClick={props.onClose} aria-label={t('common.close')}>
              ✕
            </button>
          </header>
        )}
        {props.children}
      </div>
    </div>
  );
}

export function ConfirmHost() {
  const req = confirmRequest.value;
  if (!req) return null;
  return (
    <Modal onClose={() => req.resolve(false)} class="confirm">
      <p class="confirm-msg">{req.message}</p>
      <div class="row end">
        <button class="btn" onClick={() => req.resolve(false)}>
          {t('common.cancel')}
        </button>
        <button class={`btn ${req.danger ? 'danger' : 'primary'}`} onClick={() => req.resolve(true)} data-autofocus>
          {req.confirmLabel ?? t('common.confirm')}
        </button>
      </div>
    </Modal>
  );
}

export function Toasts() {
  return (
    <div class="toasts" role="status" aria-live="polite">
      {toasts.value.map((x) => (
        <div key={x.id} class={`toast ${x.kind}`}>
          {x.text}
        </div>
      ))}
    </div>
  );
}

export function Slider(props: { label: string; value: number; min: number; max: number; step?: number; format?: (v: number) => string; onInput: (v: number) => void }) {
  const id = `s-${props.label}`;
  return (
    <div class="field slider">
      <label for={id}>{props.label}</label>
      <input
        id={id}
        type="range"
        min={props.min}
        max={props.max}
        step={props.step ?? 1}
        value={props.value}
        onInput={(e) => props.onInput(Number((e.target as HTMLInputElement).value))}
      />
      <output for={id}>{props.format ? props.format(props.value) : props.value}</output>
    </div>
  );
}

export function Toggle(props: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label class="field toggle">
      <span class="field-label">
        {props.label}
        {props.hint && <small>{props.hint}</small>}
      </span>
      <input type="checkbox" role="switch" checked={props.checked} onChange={(e) => props.onChange((e.target as HTMLInputElement).checked)} />
      <span class="switch" aria-hidden="true" />
    </label>
  );
}

export function Segmented<T extends string>(props: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div class="field segmented" role="radiogroup" aria-label={props.label}>
      <span class="field-label">{props.label}</span>
      <div class="seg">
        {props.options.map((o) => (
          <button
            key={o.value}
            role="radio"
            aria-checked={o.value === props.value}
            class={o.value === props.value ? 'on' : ''}
            onClick={() => props.onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function IconButton(props: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; hotkey?: string; active?: boolean }) {
  const { label, hotkey, active, class: cls, children, ...rest } = props;
  return (
    <button {...rest} class={`qbtn ${active ? 'on' : ''} ${cls ?? ''}`} title={hotkey ? `${label} (${hotkey})` : label} aria-pressed={active}>
      {children ?? label}
    </button>
  );
}
