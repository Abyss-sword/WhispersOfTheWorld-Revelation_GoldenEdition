import { signal, effect } from '@preact/signals';
import { settings } from './settings';
import { bgmUrl, audioFile } from './assets';

export type SfxChannel = 'sfx' | 'ui';

const DEFAULT_FADE = 900;

/**
 * 全局音频：背景音乐双轨交叉淡化，音效/界面音分通道，音量来自设置。
 * 所有声音都经过 Web Audio 图（便于统一调音量、做可视化）；
 * AudioContext 在首次用户手势后才能真正出声，见 unlock()。
 */
class AudioEngine {
  /** 当前（或正在淡入的）背景音乐文件名，小写带扩展名；null 为静音 */
  readonly currentBgm = signal<string | null>(null);
  /** 为 false 时，这次播放不记入音乐图鉴（图鉴里点未听过的曲） */
  readonly recordHear = signal(true);
  readonly unlocked = signal(false);

  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private buses!: Record<'bgm' | SfxChannel, GainNode>;
  private analyserNode: AnalyserNode | null = null;
  private decks: { el: HTMLAudioElement; gain: GainNode }[] = [];
  private active = 0;
  private fadeTimers = new Map<GainNode, number>();
  private sfxBuffers = new Map<string, Promise<AudioBuffer | null>>();
  private blurred = false;

  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const Ctor = globalThis.AudioContext ?? (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor || typeof document === 'undefined') return null;
    const ctx = new Ctor();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.connect(ctx.destination);
    const bus = () => {
      const g = ctx.createGain();
      g.connect(this.master);
      return g;
    };
    this.buses = { bgm: bus(), sfx: bus(), ui: bus() };
    for (let i = 0; i < 2; i++) {
      const el = document.createElement('audio');
      el.loop = true;
      el.preload = 'auto';
      el.crossOrigin = 'anonymous';
      const gain = ctx.createGain();
      gain.gain.value = 0;
      ctx.createMediaElementSource(el).connect(gain);
      gain.connect(this.buses.bgm);
      this.decks.push({ el, gain });
    }
    effect(() => this.applyVolumes());
    if (typeof window !== 'undefined') {
      const onFocus = (blurred: boolean) => {
        this.blurred = blurred;
        this.applyVolumes();
      };
      window.addEventListener('blur', () => onFocus(true));
      window.addEventListener('focus', () => onFocus(false));
      document.addEventListener('visibilitychange', () => onFocus(document.hidden));
    }
    return ctx;
  }

  private applyVolumes(): void {
    if (!this.ctx) return;
    const { volume, muteOnBlur } = settings.value;
    const now = this.ctx.currentTime;
    const master = this.blurred && muteOnBlur ? 0 : volume.master;
    this.master.gain.setTargetAtTime(master, now, 0.05);
    this.buses.bgm.gain.setTargetAtTime(volume.bgm, now, 0.05);
    this.buses.sfx.gain.setTargetAtTime(volume.sfx, now, 0.05);
    this.buses.ui.gain.setTargetAtTime(volume.ui, now, 0.05);
  }

  /** 在用户手势回调里调用一次，解除浏览器自动播放限制 */
  unlock(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    if (!this.unlocked.value) {
      this.unlocked.value = true;
      const cur = this.decks[this.active];
      if (this.currentBgm.value && cur.el.paused) void cur.el.play().catch(() => {});
    }
  }

  /** 切换背景音乐（同名则不打断）；null 淡出静音 */
  playBgm(name: string | null, fadeMs = DEFAULT_FADE, record = true): void {
    const file = name ? audioFile(name) : null;
    if (file === this.currentBgm.value) return;
    this.recordHear.value = record && !!file;
    this.currentBgm.value = file;
    if (!this.ensure()) return;
    const from = this.decks[this.active];
    this.fade(from.gain, 0, fadeMs, () => from.el.pause());
    if (!file) return;
    this.active = 1 - this.active;
    const to = this.decks[this.active];
    to.el.src = bgmUrl(file);
    to.el.currentTime = 0;
    to.gain.gain.value = 0;
    if (this.unlocked.value) void to.el.play().catch(() => {});
    this.fade(to.gain, 1, fadeMs);
  }

  private fade(g: GainNode, target: number, ms: number, done?: () => void): void {
    const ctx = this.ctx!;
    clearTimeout(this.fadeTimers.get(g));
    g.gain.cancelScheduledValues(ctx.currentTime);
    g.gain.setValueAtTime(g.gain.value, ctx.currentTime);
    g.gain.linearRampToValueAtTime(target, ctx.currentTime + ms / 1000);
    if (done) this.fadeTimers.set(g, window.setTimeout(done, ms + 50));
  }

  /** 短音效：解码缓存后用 BufferSource 播放，可叠加 */
  playSfx(name: string, channel: SfxChannel = 'sfx'): void {
    const ctx = this.ensure();
    if (!ctx || !this.unlocked.value) return;
    const file = audioFile(name);
    let buf = this.sfxBuffers.get(file);
    if (!buf) {
      buf = fetch(bgmUrl(file))
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.statusText))))
        .then((b) => ctx.decodeAudioData(b))
        .catch(() => null);
      this.sfxBuffers.set(file, buf);
    }
    void buf.then((b) => {
      if (!b) return;
      const src = ctx.createBufferSource();
      src.buffer = b;
      src.connect(this.buses[channel]);
      src.start();
    });
  }

  /** 供可视化使用（音乐库、战斗界面）；接在总线之后，反映实际听到的声音 */
  analyser(): AnalyserNode | null {
    const ctx = this.ensure();
    if (!ctx) return null;
    if (!this.analyserNode) {
      this.analyserNode = ctx.createAnalyser();
      this.analyserNode.fftSize = 256;
      this.master.connect(this.analyserNode);
    }
    return this.analyserNode;
  }

  /** 音乐库试听：直接控制当前曲目的播放位置 */
  get bgmElement(): HTMLAudioElement | null {
    return this.decks[this.active]?.el ?? null;
  }
}

export const audio = new AudioEngine();
