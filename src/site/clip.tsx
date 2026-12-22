import { useEffect, useRef } from 'react';
import { asset } from '../lib/asset';
import { responsive } from '../lib/img';
import { cardVideo, phoneVideo } from '../lib/video';
import { isMoving, onMotionChange } from './motion';

interface ClipProps {
  cover: string;
  video?: string;
  sizes: string;
  alt: string;
  eager?: boolean;
  whole?: boolean;
}

export function Clip({ cover, video, sizes, alt, eager = false, whole = false }: ClipProps) {
  const player = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const element = player.current;
    if (!element) return;
    let seen = false;
    const update = () => {
      if (seen && isMoving()) element.play().catch(() => undefined);
      else element.pause();
    };
    const watcher = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      update();
    }, { threshold: 0.35 });
    watcher.observe(element);
    const forget = onMotionChange(update);
    return () => {
      forget();
      watcher.disconnect();
    };
  }, [video]);

  return (
    <span className="clip" data-video={video ? true : undefined}>
      <img {...responsive(cover, sizes)} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" />
      {video && <video ref={player} src={asset(whole ? phoneVideo(video) : cardVideo(video))} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} />}
    </span>
  );
}
