import { signal, effect } from '@preact/signals';
import { readDoc, writeDoc, type DocSpec } from './storage/doc';

export type Language = 'en' | 'zh';
export type MotionPref = 'system' | 'reduce' | 'full';

/** 设备级设置（同一台设备上所有玩家档案共享） */
export interface Settings {
  language: Language;
  volume: { master: number; bgm: number; sfx: number; ui: number };
  muteOnBlur: boolean;
  /** 文字速度：每秒字数，0 = 瞬间显示 */
  textSpeed: number;
  /** 自动播放：每句基础停顿（毫秒），另按字数追加 */
  autoDelay: number;
  /** 快进是否跳过未读文本 */
  skipUnread: boolean;
  /** 选项出现时停止快进/自动 */
  stopSkipAtChoice: boolean;
  fontScale: number;
  dialogOpacity: number;
  motion: MotionPref;
  colorblindSafe: boolean;
  battleAssist: boolean;
  /** 显示剧情节点 id 等调试信息（开发者选项） */
  debug: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  language: 'zh',
  volume: { master: 0.8, bgm: 0.7, sfx: 0.8, ui: 0.6 },
  muteOnBlur: true,
  textSpeed: 45,
  autoDelay: 1400,
  skipUnread: false,
  stopSkipAtChoice: true,
  fontScale: 1,
  dialogOpacity: 0.82,
  motion: 'system',
  colorblindSafe: false,
  battleAssist: false,
  debug: false,
};

const clamp = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);

export function normalizeSettings(raw: any): Settings {
  const d = DEFAULT_SETTINGS;
  const r = raw && typeof raw === 'object' ? raw : {};
  const vol = r.volume && typeof r.volume === 'object' ? r.volume : {};
  return {
    language: r.language === 'zh' || r.language === 'en' ? r.language : d.language,
    volume: {
      master: clamp(vol.master, 0, 1, d.volume.master),
      bgm: clamp(vol.bgm, 0, 1, d.volume.bgm),
      sfx: clamp(vol.sfx, 0, 1, d.volume.sfx),
      ui: clamp(vol.ui, 0, 1, d.volume.ui),
    },
    muteOnBlur: bool(r.muteOnBlur, d.muteOnBlur),
    textSpeed: clamp(r.textSpeed, 0, 200, d.textSpeed),
    autoDelay: clamp(r.autoDelay, 300, 6000, d.autoDelay),
    skipUnread: bool(r.skipUnread, d.skipUnread),
    stopSkipAtChoice: bool(r.stopSkipAtChoice, d.stopSkipAtChoice),
    fontScale: clamp(r.fontScale, 0.8, 1.6, d.fontScale),
    dialogOpacity: clamp(r.dialogOpacity, 0.2, 1, d.dialogOpacity),
    motion: r.motion === 'reduce' || r.motion === 'full' || r.motion === 'system' ? r.motion : d.motion,
    colorblindSafe: bool(r.colorblindSafe, d.colorblindSafe),
    battleAssist: bool(r.battleAssist, d.battleAssist),
    debug: bool(r.debug, d.debug),
  };
}

const SPEC: DocSpec<Settings> = { key: 'settings', version: 1, normalize: normalizeSettings };

export const settings = signal<Settings>(DEFAULT_SETTINGS);

let persisting = false;

/** 读取设置并开始自动持久化（应用启动时调用一次） */
export function initSettings(): void {
  settings.value = readDoc(SPEC) ?? DEFAULT_SETTINGS;
  if (persisting) return;
  persisting = true;
  effect(() => {
    try {
      writeDoc(SPEC, settings.value);
    } catch (e) {
      console.warn('[settings] 保存失败', e);
    }
  });
}

export function updateSettings(patch: Partial<Settings>): void {
  settings.value = normalizeSettings({ ...settings.value, ...patch });
}

export function updateVolume(patch: Partial<Settings['volume']>): void {
  updateSettings({ volume: { ...settings.value.volume, ...patch } });
}

export function resetSettings(): void {
  settings.value = { ...DEFAULT_SETTINGS, language: settings.value.language };
}

export function prefersReducedMotion(s: Settings = settings.value): boolean {
  if (s.motion === 'reduce') return true;
  if (s.motion === 'full') return false;
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}
