import { useEffect, useRef } from 'preact/hooks';
import { videoUrl } from '../../engine/assets';
import { settings } from '../../engine/settings';
import { t } from '../../app/i18n';

/** 全屏过场视频；播完、出错或跳过都会调用 onDone */
export function VideoLayer({ file, onDone }: { file: string; onDone: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const finished = useRef(false);
  const done = () => {
    if (finished.current) return;
    finished.current = true;
    onDone();
  };
  useEffect(() => {
    finished.current = false;
    const v = ref.current;
    if (!v) return;
    const { master, bgm } = settings.value.volume;
    v.volume = Math.min(1, master * bgm);
    v.play().catch(() => {
      // 自动播放被拒（极少见）时静音重试
      v.muted = true;
      v.play().catch(done);
    });
  }, [file]);

  return (
    <div class="video-layer" onClick={done}>
      <video ref={ref} src={videoUrl(file)} playsInline preload="auto" onEnded={done} onError={done} />
      <button
        class="btn ghost video-skip"
        onClick={(e) => {
          e.stopPropagation();
          done();
        }}
      >
        {t('game.videoSkip')}
      </button>
    </div>
  );
}
