import { useEffect, useRef, useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import { t } from '../app/i18n';
import { navigate } from '../app/router';
import { audio } from '../engine/audio';
import { bgUrl, spriteUrl } from '../engine/assets';
import { profileStore } from '../engine/profiles';
import { settings } from '../engine/settings';
import { CAST, CG_GROUPS } from '../data/gallery';
import { experienceReady } from '../app/experience';
import { Screen, Segmented } from '../ui/kit';
import { useKeys } from '../app/input';
import { MusicPane } from './MusicRoom';
import { TITLE_BGM } from './Title';

type Tab = 'music' | 'cast' | 'cg';
type Fit = 'cover' | 'contain';

const MIN_ZOOM = 1;
const MAX_ZOOM = 8;

interface Zoom {
  s: number;
  x: number;
  y: number;
}

function fitted(frame: HTMLElement, img: HTMLImageElement) {
  const fw = frame.clientWidth;
  const fh = frame.clientHeight;
  const k = Math.min(fw / img.naturalWidth, fh / img.naturalHeight);
  return { w: img.naturalWidth * k, h: img.naturalHeight * k, fw, fh };
}

function clampZoom(frame: HTMLElement, img: HTMLImageElement, s: number, x: number, y: number): Zoom {
  const box = fitted(frame, img);
  const maxX = Math.max(0, (box.w * s - box.fw) / 2);
  const maxY = Math.max(0, (box.h * s - box.fh) / 2);
  return { s, x: Math.min(maxX, Math.max(-maxX, x)), y: Math.min(maxY, Math.max(-maxY, y)) };
}

function Viewer({ src, label, fit, onClose }: { src: string; label: string; fit: Fit; onClose: () => void }) {
  const frame = useRef<HTMLDivElement>(null);
  const zoomRef = useRef<Zoom>({ s: 1, x: 0, y: 0 });
  const drag = useRef<{ id: number; px: number; py: number; x: number; y: number } | null>(null);
  const [zoom, setZoom] = useState<Zoom>({ s: 1, x: 0, y: 0 });
  const resetZoom = () => {
    const next = { s: 1, x: 0, y: 0 };
    zoomRef.current = next;
    setZoom(next);
  };

  useKeys((e) => {
    if (e.key === 'Escape') {
      onClose();
      return true;
    }
  });

  useEffect(() => {
    const next = { s: 1, x: 0, y: 0 };
    zoomRef.current = next;
    setZoom(next);
  }, [src]);

  useEffect(() => {
    const el = frame.current;
    if (!el || fit !== 'contain') return;
    const apply = (s: number, x: number, y: number) => {
      const img = el.querySelector('img');
      if (!img?.naturalWidth) return;
      const next = clampZoom(el, img, s, x, y);
      zoomRef.current = next;
      setZoom(next);
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const img = el.querySelector('img');
      if (!img?.naturalWidth) return;
      const rect = el.getBoundingClientRect();
      const stageScale = rect.width / el.clientWidth || 1;
      const px = (e.clientX - rect.left - rect.width / 2) / stageScale;
      const py = (e.clientY - rect.top - rect.height / 2) / stageScale;
      const z = zoomRef.current;
      const s = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z.s * (e.deltaY < 0 ? 1.15 : 1 / 1.15)));
      const k = s / z.s;
      apply(s, px - (px - z.x) * k, py - (py - z.y) * k);
    };
    const observer = new ResizeObserver(() => {
      const z = zoomRef.current;
      apply(z.s, z.x, z.y);
    });
    el.addEventListener('wheel', onWheel, { passive: false });
    observer.observe(el);
    return () => {
      el.removeEventListener('wheel', onWheel);
      observer.disconnect();
    };
  }, [fit, src]);

  const stage = document.querySelector('.stage');
  if (!stage) return null;

  const step = (factor: number) => {
    const el = frame.current;
    const img = el?.querySelector('img');
    if (!el || !img?.naturalWidth) return;
    const z = zoomRef.current;
    const s = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z.s * factor));
    const next = clampZoom(el, img, s, z.x * (s / z.s), z.y * (s / z.s));
    zoomRef.current = next;
    setZoom(next);
  };

  return createPortal(
    <div class={`gallery-viewer ${fit}`} role="dialog" aria-label={label} onClick={onClose}>
      <div class="gallery-tools" onClick={(e) => e.stopPropagation()}>
        {fit === 'contain' && (
          <div class="gallery-zoom">
            <button type="button" class="btn" aria-label={t('gallery.zoomOut')} disabled={zoom.s <= MIN_ZOOM} onClick={() => step(1 / 1.25)}>−</button>
            <button type="button" class="btn" aria-label={t('gallery.fit')} onClick={resetZoom}>{t('gallery.fit')}</button>
            <button type="button" class="btn" aria-label={t('gallery.zoomIn')} disabled={zoom.s >= MAX_ZOOM} onClick={() => step(1.25)}>+</button>
          </div>
        )}
        <button class="btn" onClick={onClose}>{t('common.close')}</button>
      </div>
      <div
        class="gallery-frame"
        ref={frame}
        onClick={fit === 'contain' ? (e) => e.stopPropagation() : undefined}
        onDblClick={fit === 'contain' ? (e) => { e.stopPropagation(); resetZoom(); } : undefined}
        onPointerDown={fit === 'contain' ? (e) => {
          if (e.button !== 0) return;
          e.preventDefault();
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { id: e.pointerId, px: e.clientX, py: e.clientY, x: zoomRef.current.x, y: zoomRef.current.y };
        } : undefined}
        onPointerMove={fit === 'contain' ? (e) => {
          const d = drag.current;
          const el = frame.current;
          const img = el?.querySelector('img');
          if (!d || d.id !== e.pointerId || !el || !img?.naturalWidth) return;
          const rect = el.getBoundingClientRect();
          const stageScale = rect.width / el.clientWidth || 1;
          const next = clampZoom(el, img, zoomRef.current.s, d.x, d.y + (e.clientY - d.py) / stageScale);
          zoomRef.current = next;
          setZoom(next);
        } : undefined}
        onPointerUp={fit === 'contain' ? (e) => { if (drag.current?.id === e.pointerId) drag.current = null; } : undefined}
      >
        <img src={src} alt={label} draggable={false} style={fit === 'contain' ? { transform: `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.s})` } : undefined} />
      </div>
      <p>{label}</p>
    </div>,
    stage,
  );
}

export function Gallery() {
  const store = profileStore();
  void store?.revision.value;
  const debug = settings.value.debug;
  const ready = experienceReady.value;
  const [tab, setTab] = useState<Tab>('music');
  const [open, setOpen] = useState<{ src: string; label: string; fit: Fit } | null>(null);
  const seen = (key: string) => ready && (debug || !!store?.hasSeenImage(key));

  useEffect(() => { void import('../app/reconcile').then((m) => m.reconcileExperience()); }, []);
  useEffect(() => () => audio.playBgm(TITLE_BGM), []);

  return (
    <Screen title={t('music.title')} onBack={() => navigate('title')} bg={bgUrl('sc2.1/2-1-1.webp')} class="gallery-screen">
      <Segmented<Tab>
        label={t('gallery.section')}
        value={tab}
        onChange={(next) => {
          setOpen(null);
          setTab(next);
        }}
        options={[
          { value: 'music', label: t('gallery.music') },
          { value: 'cast', label: t('gallery.cast') },
          { value: 'cg', label: t('gallery.cg') },
        ]}
      />
      {tab === 'music' && <MusicPane />}
      {tab === 'cast' && (
        <div class="cast-list">
          {CAST.map((person) => {
            const known = person.variants.some((v) => seen(`sprite:${v.file}`));
            return (
              <section key={person.id} class="cast-block">
                <h2>{known ? person.name : t('common.locked')}</h2>
                <ul>
                  {person.variants.map((v) => {
                    const openVariant = seen(`sprite:${v.file}`);
                    return (
                      <li key={v.file}>
                        {openVariant ? (
                          <button type="button" class="sprite-card" onClick={() => setOpen({ src: spriteUrl(v.file), label: `${person.name} · ${v.label}`, fit: 'contain' })}>
                            <img src={spriteUrl(v.file)} alt="" />
                            <span>{v.label}</span>
                          </button>
                        ) : (
                          <button type="button" class="sprite-card is-locked" disabled>{t('common.locked')}</button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
      {tab === 'cg' && (
        <div class="cg-list">
          {CG_GROUPS.map((group) => {
            const known = group.files.some((file) => seen(group.kind === 'bg' ? `bg:${file}` : `sprite:${file}`));
            return (
              <section key={group.id} class="cg-block">
                <h2>{known ? group.title : t('common.locked')}</h2>
                <ul>
                  {group.files.map((file) => {
                    const key = group.kind === 'bg' ? `bg:${file}` : `sprite:${file}`;
                    const src = group.kind === 'bg' ? bgUrl(file) : spriteUrl(file);
                    const label = `${group.title} · ${file.split('/').pop()?.replace(/\.\w+$/, '') ?? file}`;
                    const openCg = seen(key);
                    return (
                      <li key={file}>
                        {openCg ? (
                          <button type="button" class="cg-card" aria-label={label} onClick={() => setOpen({ src, label, fit: group.kind === 'bg' ? 'cover' : 'contain' })}>
                            <img class={group.kind === 'bg' ? 'cg-cover' : 'cg-full'} src={src} alt="" />
                          </button>
                        ) : (
                          <button type="button" class="cg-card is-locked" disabled>{t('common.locked')}</button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
      {open && <Viewer src={open.src} label={open.label} fit={open.fit} onClose={() => setOpen(null)} />}
    </Screen>
  );
}
