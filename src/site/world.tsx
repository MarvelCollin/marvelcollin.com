import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Lab, Scenery } from '../lab';
import { SERVICES_PATH } from '../content/services';
import { workHref } from '../lib/work-link';
import { Clip } from './clip';
import { Contact } from './contact';
import { FLAGSHIPS } from './flagships';
import { prefersMotion, rememberMotion } from './motion';
import { toned } from './tone';

type State = 'waiting' | 'ready' | 'flat';

const CHEER = 1600;

function Flagships() {
  return (
    <section id="work" className="works" aria-label="Selected work">
      {FLAGSHIPS.map(({ slug, name, line, made, cover, video, shape, tone }, i) => (
        <article key={slug} className="work" data-shape={shape} data-tone={tone} data-side={i % 2 ? 'left' : 'right'} style={toned(tone)}>
          <div className="work-words">
            <h2>{name}</h2>
            <p>{line}</p>
            <a className="work-shot" href={workHref(slug)}>
              <Clip cover={cover} video={video} sizes="(max-width: 700px) 92vw, 34vw" alt="" />
              <span className="work-open">
                <span>Open {name}</span>
                <span>{made}</span>
              </span>
            </a>
          </div>
        </article>
      ))}
    </section>
  );
}

function stage(world: HTMLElement | null, height: number): Scenery {
  const box = (selector: string) => world?.querySelector(selector)?.getBoundingClientRect();
  const away = -(world?.getBoundingClientRect().top ?? 0) / height;
  const contact = box('.contact');
  const covers = Array.from(world?.querySelectorAll('[data-cover]') ?? [], (element) => element.getBoundingClientRect());
  const shown = Array.from(world?.querySelectorAll<HTMLElement>('[data-shape]') ?? []).find((element) => {
    const { top, bottom } = element.getBoundingClientRect();
    return top <= height / 2 && bottom > height / 2;
  });
  const tones = Array.from(world?.querySelectorAll<HTMLElement>('[data-tone]') ?? [], (element) => ({ element, box: element.getBoundingClientRect() }));
  const toned = tones.find(({ box: { top, bottom } }) => top <= height / 2 && bottom > height / 2) ?? tones.find(({ box: { top, bottom } }) => top < height && bottom > 0);
  return {
    away,
    tone: toned?.element.dataset.tone ?? FLAGSHIPS[0].tone,
    shape: shown?.dataset.shape ?? null,
    flipped: shown?.dataset.side === 'left',
    covered: document.documentElement.hasAttribute('data-reading') || covers.some(({ top, bottom }) => top <= 0 && bottom >= height),
    finale: contact ? contact.top < height : false,
  };
}

export function World({ children }: { children: ReactNode }) {
  const world = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const label = useRef<HTMLDivElement>(null);
  const reading = useRef<HTMLOutputElement>(null);
  const lab = useRef<Lab | null>(null);
  const [state, setState] = useState<State>('waiting');
  const [moving, setMoving] = useState(prefersMotion);

  useEffect(() => {
    let gone = false;
    let lost = false;
    const surface = canvas.current;
    const frame = surface?.parentElement;
    if (!surface || !frame) return;

    const scene = (): Scenery => {
      const scenery = stage(world.current, frame.clientHeight || 1);
      world.current?.toggleAttribute('data-away', scenery.away > 0.04);
      if (scenery.away > 0.04) world.current?.setAttribute('data-met', '');
      world.current?.toggleAttribute('data-pool', scenery.away > 0.5);
      return scenery;
    };

    const flatten = () => {
      if (gone || lost) return;
      lost = true;
      lab.current?.dispose();
      lab.current = null;
      scene();
      window.addEventListener('scroll', scene, { passive: true });
      setState('flat');
    };

    const height = () => frame.clientHeight || 1;
    const hidden = () => stage(world.current, height()).covered;
    const boot = () => import('../lab')
      .then(({ createLab }) => {
        if (gone) return null;
        return createLab(surface, {
          calm: !prefersMotion(),
          scene,
          shapes: () => Array.from(world.current?.querySelectorAll<HTMLElement>('[data-shape]') ?? [], ({ dataset }) => (dataset.shapes ?? dataset.shape ?? '').split(' ')).flat(),
          onReady: () => !gone && !lost && setState('ready'),
          onLost: flatten,
          onForce: (force) => {
            if (reading.current) reading.current.textContent = force > 0 ? `${force.toFixed(1)} kN` : '';
          },
          onLabel: (x, y) => {
            label.current?.style.setProperty('--x', `${x}px`);
            label.current?.style.setProperty('--y', `${y}px`);
          },
        });
      })
      .then((created) => {
        if (gone || lost) {
          created?.dispose();
          return;
        }
        lab.current = created;
        created?.calm(!prefersMotion());
      })
      .catch((error: unknown) => {
        console.error(error);
        flatten();
      });

    let started = false;
    const pages = new MutationObserver(() => wake());
    const wake = () => {
      if (started || gone || hidden()) return;
      started = true;
      window.removeEventListener('scroll', wake);
      pages.disconnect();
      void boot();
    };
    window.addEventListener('scroll', wake, { passive: true });
    pages.observe(document.documentElement, { attributes: true, attributeFilter: ['data-reading'] });
    const idle = window.requestIdleCallback ?? ((run: () => void) => setTimeout(run, 200));
    const settled = () => idle(wake, { timeout: 1500 });
    if (document.readyState === 'complete') settled();
    else window.addEventListener('load', settled, { once: true });
    return () => {
      gone = true;
      window.removeEventListener('load', settled);
      window.removeEventListener('scroll', wake);
      pages.disconnect();
      window.removeEventListener('scroll', scene);
      lab.current?.dispose();
      lab.current = null;
    };
  }, []);

  const toggleMotion = () => {
    lab.current?.calm(moving);
    rememberMotion(!moving);
    setMoving(!moving);
  };

  const press = (on: boolean) => lab.current?.press(on);

  const cheer = () => {
    press(true);
    setTimeout(() => press(false), CHEER);
  };

  return (
    <div ref={world} className="world" data-state={state}>
      <div className="world-frame">
        <canvas ref={canvas} className="world-lab" aria-hidden="true" />
      </div>
      <section className="opening" aria-labelledby="name">
        <h1 id="name" className="opening-name">
          <span>Marvel</span> <span>Collin</span>
        </h1>
        <div className="opening-intro">
          <p>Full-stack engineer. I design, build and run web platforms, from the first screen to the Linux server.</p>
          <div className="opening-actions">
            <a className="button" href="#work">See the work</a>
            <a className="text-button" href={SERVICES_PATH}>Services and prices</a>
            {state !== 'flat' && (
              <button type="button" className="text-button" onClick={toggleMotion}>
                {moving ? 'Pause motion' : 'Play motion'}
              </button>
            )}
          </div>
        </div>
        <div ref={label} className="part-label">
          <a className="part-name" href={workHref('hollin')}>Hollin</a>
          <p className="part-kind">3D spring test</p>
          <button
            type="button"
            className="text-button part-press"
            onPointerDown={() => press(true)}
            onPointerUp={() => press(false)}
            onPointerLeave={() => press(false)}
            onPointerCancel={() => press(false)}
            onKeyDown={(event) => {
              if (event.key !== ' ' && event.key !== 'Enter') return;
              event.preventDefault();
              press(true);
            }}
            onKeyUp={() => press(false)}
            onBlur={() => press(false)}
            onContextMenu={(event) => event.preventDefault()}
          >
            Press it
          </button>
          <output ref={reading} aria-label="Load on the spring" aria-live="off" />
        </div>
      </section>
      <Flagships />
      {children}
      <Contact onFocus={(target) => lab.current?.watch(target)} onSent={cheer} />
    </div>
  );
}
