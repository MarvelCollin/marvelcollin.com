import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useContent } from '../content/use-content';
import { videoOf } from '../lib/video';
import { Clip } from './clip';
import { place } from './place';

const PEEK_ID = 'peek';
const OPEN_DELAY = 120;
const CLOSE_DELAY = 140;

const linkAt = (target: EventTarget | null) => (target instanceof Element ? target.closest<HTMLAnchorElement>('a[data-peek]') : null);

const sentence = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1).replace(/\.$/, '')}.`;

export function Peek() {
  const { works } = useContent();
  const [link, setLink] = useState<HTMLAnchorElement | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const work = link ? works.find((entry) => entry.slug === link.dataset.peek) : undefined;

  useEffect(() => {
    let timer = 0;
    const show = (next: HTMLAnchorElement | null, delay: number) => {
      clearTimeout(timer);
      timer = window.setTimeout(() => setLink(next), delay);
    };
    const onOver = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const next = linkAt(event.target);
      if (next) show(next, OPEN_DELAY);
      else if (event.target instanceof Node && card.current?.contains(event.target)) clearTimeout(timer);
    };
    const onOut = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const leaving = linkAt(event.target) ?? (event.target instanceof Node && card.current?.contains(event.target));
      if (leaving) show(null, CLOSE_DELAY);
    };
    const onFocus = (event: FocusEvent) => {
      const next = linkAt(event.target);
      if (next?.matches(':focus-visible')) show(next, 0);
    };
    const onBlur = (event: FocusEvent) => {
      if (linkAt(event.target)) show(null, 0);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') show(null, 0);
    };
    const onClick = () => show(null, 0);
    document.addEventListener('pointerover', onOver);
    document.addEventListener('pointerout', onOut);
    document.addEventListener('focusin', onFocus);
    document.addEventListener('focusout', onBlur);
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('pointerover', onOver);
      document.removeEventListener('pointerout', onOut);
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('focusout', onBlur);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onClick);
    };
  }, []);

  useLayoutEffect(() => {
    const element = card.current;
    if (!link || !element) return;
    const update = () => {
      const spot = place(link.getBoundingClientRect(), { width: element.offsetWidth, height: element.offsetHeight }, { width: document.documentElement.clientWidth, height: innerHeight });
      element.style.visibility = spot ? 'visible' : 'hidden';
      if (!spot) return;
      element.style.left = `${spot.left}px`;
      element.style.top = `${spot.top}px`;
    };
    update();
    link.setAttribute('aria-describedby', PEEK_ID);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      link.removeAttribute('aria-describedby');
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [link, work]);

  if (!work?.cover) return null;
  return (
    <div ref={card} id={PEEK_ID} className="peek" role="tooltip">
      <Clip key={work.slug} cover={work.cover} video={videoOf(work)} sizes="20rem" alt="" eager />
      <strong>{work.name}</strong>
      <span>{sentence(work.desc)}</span>
    </div>
  );
}
