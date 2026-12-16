import { memo, useEffect, useRef } from 'react';
import { asset } from '../../lib/asset';
import { img } from '../../lib/img';
import { MEDIA } from '../../lib/motion';

const START_AHEAD = '100% 0px';

export const SmartVideo = memo(function SmartVideo({
  src,
  poster,
  label,
  posterWidth = 800,
  active = true,
  controls = false,
  className = '',
}: {
  src: string;
  poster?: string;
  label: string;
  posterWidth?: number;
  active?: boolean;
  controls?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !active || matchMedia(MEDIA.reduceMotion).matches) return;
    const watcher = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) el.play().catch(() => undefined);
      else el.pause();
    }, { rootMargin: START_AHEAD });
    watcher.observe(el);
    return () => {
      watcher.disconnect();
      el.pause();
    };
  }, [src, active]);

  return (
    <video
      ref={ref}
      src={asset(src)}
      poster={img(poster, posterWidth)}
      aria-label={label}
      controls={controls}
      muted
      loop
      playsInline
      disablePictureInPicture={!controls}
      preload="none"
      className={className}
    />
  );
});
