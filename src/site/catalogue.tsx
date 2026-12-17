import { useEffect, useMemo, useRef, useState } from 'react';
import { useWide } from './use-wide';
import { useContent } from '../content/use-content';
import { img, responsive } from '../lib/img';
import { newestFirst } from '../lib/newest';
import { workPeriod } from '../lib/period';
import { videoOf } from '../lib/video';
import { workHref } from '../lib/work-link';
import { Ripples } from './ripples';
import { craftOf, KINDS } from './kinds';

export function Catalogue() {
  const { works, loading } = useContent();
  const [kind, setKind] = useState(KINDS[0]);
  const wide = useWide();
  const [pointed, setPointed] = useState<string | null>(null);
  const rows = useRef<HTMLUListElement>(null);

  const newest = useMemo(() => newestFirst(works), [works]);
  const shown = newest.filter(kind.holds);
  const front = shown.find((work) => work.slug === pointed) ?? shown[0];
  const filters = useMemo(() => KINDS.map((entry) => ({ entry, count: works.filter(entry.holds).length })), [works]);

  useEffect(() => {
    const list = rows.current;
    if (!wide || !list) return;
    let wait = 0;
    const middle = new IntersectionObserver((entries) => {
      const row = entries.find((entry) => entry.isIntersecting)?.target;
      if (!(row instanceof HTMLElement)) return;
      clearTimeout(wait);
      wait = window.setTimeout(() => {
        if (!list.matches(':hover') && !list.querySelector(':focus-visible')) setPointed(row.dataset.slug ?? null);
      }, 120);
    }, { rootMargin: '-50% 0px -50% 0px' });
    for (const row of list.children) middle.observe(row);
    return () => {
      clearTimeout(wait);
      middle.disconnect();
    };
  }, [wide, kind, newest]);

  return (
    <section id="projects" className="catalogue" data-cover aria-labelledby="projects-title">
      <header className="catalogue-head" data-rise>
        <h2 id="projects-title">Every project</h2>
        <div className="filters" role="group" aria-label="Filter projects">
          {filters.map(({ entry, count }) => (
            <button key={entry.key} type="button" aria-pressed={kind === entry} onClick={() => setKind(entry)}>
              {entry.label} {count > 0 && <span>{count}</span>}
            </button>
          ))}
        </div>
      </header>
      <div className="catalogue-body">
        <ul ref={rows} className="rows" aria-busy={loading}>
          {shown.map((work) => (
            <li key={work.slug} data-slug={work.slug}>
              <a
                className="row"
                href={workHref(work.slug)}
                data-front={work.slug === front?.slug || undefined}
                onPointerEnter={() => setPointed(work.slug)}
                onFocus={() => setPointed(work.slug)}
              >
                <span className="row-thumb">
                  {work.cover && <img {...responsive(work.cover, '9rem', 400)} alt="" loading="lazy" decoding="async" />}
                </span>
                <span className="row-words">
                  <span className="row-name">{work.name}</span>
                  <span className="row-kind">{craftOf(work)}</span>
                </span>
                <span className="row-when">{workPeriod(work.year, work.tag, true)}</span>
              </a>
            </li>
          ))}
        </ul>
        {wide && front?.cover && (
          <aside className="preview" aria-hidden="true">
            <Ripples cover={img(front.cover, 1600) ?? front.cover} video={videoOf(front)} />
            <p key={front.slug}>{front.brief}</p>
          </aside>
        )}
      </div>
    </section>
  );
}
