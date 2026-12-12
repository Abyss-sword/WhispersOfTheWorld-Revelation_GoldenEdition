import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '../app/i18n';
import { profileStore } from '../engine/profiles';
import { experienceReady } from '../app/experience';
import { audio } from '../engine/audio';
import { prefersReducedMotion } from '../engine/settings';
import { TRACKS, type Track } from '../data/music';

const LIST = TRACKS.filter((tr) => tr.kind !== 'se');

const mmss = (s: number) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '--:--');

function Visualizer() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const an = audio.analyser();
    if (!canvas || !an || prefersReducedMotion()) return;
    const g = canvas.getContext('2d')!;
    const data = new Uint8Array(an.frequencyBinCount);
    const bars = 48;
    let raf = 0;
    const draw = () => {
      an.getByteFrequencyData(data);
      g.clearRect(0, 0, canvas.width, canvas.height);
      const w = canvas.width / bars;
      for (let i = 0; i < bars; i++) {
        const v = data[Math.floor((i / bars) * data.length * 0.75)] / 255;
        const h = Math.max(2, v * canvas.height);
        g.fillStyle = `rgba(232, 204, 150, ${0.35 + v * 0.65})`;
        g.fillRect(i * w + 1, canvas.height - h, w - 2, h);
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas class="visualizer" ref={ref} width={640} height={120} aria-hidden="true" />;
}

function Progress() {
  const [pos, setPos] = useState({ t: 0, d: NaN });
  useEffect(() => {
    const id = window.setInterval(() => {
      const el = audio.bgmElement;
      if (el) setPos({ t: el.currentTime, d: el.duration });
    }, 250);
    return () => clearInterval(id);
  }, []);
  const seek = (e: Event) => {
    const el = audio.bgmElement;
    if (el && Number.isFinite(el.duration)) el.currentTime = Number((e.target as HTMLInputElement).value);
  };
  return (
    <div class="music-progress">
      <span>{mmss(pos.t)}</span>
      <input type="range" min={0} max={Number.isFinite(pos.d) ? pos.d : 1} step={0.1} value={pos.t} onInput={seek} aria-label={t('music.nowPlaying')} />
      <span>{mmss(pos.d)}</span>
    </div>
  );
}

export function MusicPane() {
  const store = profileStore();
  void store?.revision.value;
  const ready = experienceReady.value;
  const playing = audio.currentBgm.value;
  const isOpen = (tr: Track) => ready && !!store?.hasHeard(tr.file);
  const n = LIST.filter(isOpen).length;
  const current = LIST.find((tr) => tr.file === playing);

  return (
    <div class="music-layout">
        <div class="music-player">
          <p class="progress-line">
            {t('music.progress', { n, total: LIST.length })}
            <progress max={LIST.length} value={n} />
          </p>
          <Visualizer />
          <div class="now-playing" aria-live="polite">
            <small>{t('music.nowPlaying')}</small>
            <strong>{current?.title ?? '—'}</strong>
            <span>{current?.artist}</span>
          </div>
          <Progress />
          <button class="btn" onClick={() => audio.playBgm(null)} disabled={!playing}>
            {t('music.stop')}
          </button>
        </div>
        {!ready ? <p class="story-empty">{t('game.loading')}</p> : null}
        <ol class="track-list">
          {LIST.map((tr) => {
            const open = isOpen(tr);
            return (
              <li key={tr.file}>
                <button
                  class={`track ${tr.file === playing ? 'on' : ''}`}
                  disabled={!open}
                  title={open ? undefined : t('music.lockedHint')}
                  aria-current={tr.file === playing}
                  onClick={() => audio.playBgm(tr.file, 400, false)}
                >
                  <span class="track-kind">{t(`music.kind.${tr.kind}`)}</span>
                  <span class="track-title">{open ? tr.title : t('common.locked')}</span>
                  <span class="track-artist">{open ? tr.artist : ''}</span>
                </button>
              </li>
            );
          })}
        </ol>
    </div>
  );
}
