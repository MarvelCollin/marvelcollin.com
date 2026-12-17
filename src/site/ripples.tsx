import { useEffect, useRef, useState } from 'react';
import { createRipplePicture, type RipplePicture } from '../lab/ripple';
import { asset } from '../lib/asset';
import { cardVideo } from '../lib/video';
import { isMoving, onMotionChange } from './motion';

const BLANK = [223, 230, 233, 255];

interface RipplesProps {
  cover: string;
  video?: string;
}

export function Ripples({ cover, video }: RipplesProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const picture = useRef<RipplePicture | null>(null);
  const film = useRef<HTMLVideoElement | null>(null);
  const seen = useRef(false);
  const [plain, setPlain] = useState(false);

  useEffect(() => {
    const surface = canvas.current;
    if (!surface) return;
    const made = createRipplePicture(surface);
    if (!made) {
      setPlain(true);
      return;
    }
    picture.current = made;
    const stop = new AbortController();
    let frame = 0;
    let last = 0;
    let shown = 0;
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      const playing = film.current;
      if (playing && playing.readyState > 2 && playing.currentTime !== shown) {
        shown = playing.currentTime;
        made.refresh(playing, playing.videoWidth, playing.videoHeight);
      }
      made.step(isMoving() ? Math.min((now - last) / 1000, 0.05) : 9);
      last = now;
    };
    const sizes = new ResizeObserver(() => {
      const ratio = Math.min(devicePixelRatio, 2);
      made.resize(Math.round(surface.clientWidth * ratio), Math.round(surface.clientHeight * ratio));
    });
    sizes.observe(surface);
    const play = () => {
      if (seen.current && isMoving()) film.current?.play().catch(() => undefined);
      else film.current?.pause();
    };
    const sight = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      seen.current = entry.isIntersecting;
      if (seen.current) frame = requestAnimationFrame(draw);
      play();
    });
    sight.observe(surface);
    const forget = onMotionChange(play);
    surface.addEventListener('pointermove', (event) => {
      if (!isMoving()) return;
      const box = surface.getBoundingClientRect();
      const speed = Math.min(1, Math.hypot(event.movementX, event.movementY) / 30);
      made.touch((event.clientX - box.left) / box.width, 1 - (event.clientY - box.top) / box.height, 0.16 + speed * 0.5);
    }, { signal: stop.signal, passive: true });
    return () => {
      stop.abort();
      forget();
      cancelAnimationFrame(frame);
      sizes.disconnect();
      sight.disconnect();
      made.dispose();
      picture.current = null;
    };
  }, []);

  useEffect(() => {
    let gone = false;
    const still = new Image();
    still.crossOrigin = 'anonymous';
    still.onload = () => {
      if (gone) return;
      picture.current?.show(still, still.naturalWidth, still.naturalHeight);
      if (isMoving()) picture.current?.touch(0.5, 0.5, 1.5);
      if (!video) return;
      const player = document.createElement('video');
      player.muted = true;
      player.loop = true;
      player.playsInline = true;
      player.preload = 'none';
      player.src = asset(cardVideo(video));
      film.current = player;
      if (seen.current && isMoving()) player.play().catch(() => undefined);
    };
    still.onerror = () => {
      if (!gone) picture.current?.show(new ImageData(new Uint8ClampedArray(BLANK), 1, 1), 1, 1);
    };
    still.src = cover;
    return () => {
      gone = true;
      film.current?.pause();
      film.current = null;
    };
  }, [cover, video]);

  return plain ? <img className="ripples" src={cover} alt="" /> : <canvas ref={canvas} className="ripples" />;
}
