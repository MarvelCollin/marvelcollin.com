import { useEffect, useMemo, useState } from 'react';
import { serviceForWork, serviceHref } from '../content/services';
import { WORK_TYPES } from '../content/work-types';
import { useContent } from '../content/use-content';
import { useModal } from '../hooks/use-modal';
import { navigate } from '../hooks/use-route';
import { asset } from '../lib/asset';
import { clientOf } from '../lib/client';
import { img, responsive } from '../lib/img';
import { newestFirst } from '../lib/newest';
import { workPeriod } from '../lib/period';
import { phoneVideo, videoOf } from '../lib/video';
import { workHref } from '../lib/work-link';
import type { Project } from '../types/content';
import { isMoving } from './motion';
import { craftOf } from './kinds';
import { plain } from './plain';

const safeLink = (url?: string) => (url && /^https?:\/\//i.test(url) ? url : null);

function Facts({ work }: { work: Project }) {
  const facts = [
    [work.tag === 'freelance' ? 'Client' : 'Made for', plain(clientOf(work) ?? '')],
    ['When', workPeriod(work.year, work.tag)],
    ['Role', plain(work.role)],
    ['Type', WORK_TYPES[work.slug] ? craftOf(work) : ''],
    ['Built with', plain(work.stack)],
    ['Outcome', plain(work.result)],
  ].filter(([, value]) => value);
  return (
    <dl className="facts">
      {facts.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

function Offer({ slug }: { slug: string }) {
  const service = serviceForWork(slug);
  if (!service) return null;
  return (
    <p className="project-offer">
      Want one like this? <a href={serviceHref(service.key)}>{service.name}</a>, {lower(service.price)}, {lower(service.time)}.
    </p>
  );
}

function captionsFor(stills: string[], pictures: number): string[] {
  if (stills.length === pictures) return stills;
  return stills.length === pictures + 1 ? stills.slice(1) : [];
}

function Still({ src, caption, name }: { src: string; caption?: string; name: string }) {
  const [broken, setBroken] = useState(false);
  if (broken) return null;
  return (
    <figure>
      <img {...responsive(src, '(max-width: 900px) 94vw, 47vw')} alt={caption ?? `${name}, another screen`} loading="lazy" decoding="async" onError={() => setBroken(true)} />
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

function Pictures({ work }: { work: Project }) {
  const video = videoOf(work);
  const gallery = (work.images ?? []).filter((src) => src && src !== work.cover && src !== video);
  const captions = captionsFor(work.stills, gallery.length);
  return (
    <div className="pictures">
      {video ? (
        <video key={video} poster={img(work.cover, 1600)} controls muted loop playsInline autoPlay={isMoving()} preload="metadata" aria-label={`Video tour of ${work.name}`}>
          <source src={asset(phoneVideo(video))} media="(max-width: 900px)" type="video/mp4" />
          <source src={asset(video)} type="video/mp4" />
        </video>
      ) : (
        work.cover && <img {...responsive(work.cover, '94vw', 1600)} alt={`${work.name}, main screen`} />
      )}
      {gallery.map((src, i) => (
        <Still key={src} src={src} caption={captions[i]} name={work.name} />
      ))}
    </div>
  );
}

export function ProjectPage({ slug, onClose }: { slug: string; onClose: () => void }) {
  const { works, loading, error, refresh } = useContent();
  const box = useModal<HTMLDivElement>(onClose);
  const newest = useMemo(() => newestFirst(works), [works]);
  const index = newest.findIndex((entry) => entry.slug === slug);
  const work = newest[index];
  const next = work && newest[(index + 1) % newest.length];
  const live = safeLink(work?.live);
  const repo = safeLink(work?.repo);

  useEffect(() => {
    const { documentElement } = document;
    documentElement.toggleAttribute('data-reading', true);
    return () => documentElement.removeAttribute('data-reading');
  }, []);

  useEffect(() => {
    box.current?.scrollTo(0, 0);
  }, [slug, box]);

  return (
    <div ref={box} className="project" role="dialog" aria-modal="true" aria-label={work?.name ?? 'Project'} tabIndex={-1}>
      <div className="project-bar">
        <button type="button" className="button" onClick={onClose}>Close</button>
      </div>
      {!work && (
        <div className="project-missing" role="status">
          {loading && <p>Loading the project.</p>}
          {!loading && !error && <p>This project is not on the site.</p>}
          {!loading && error && (
            <>
              <p>The project did not load.</p>
              <button type="button" className="button" onClick={() => void refresh()}>Try again</button>
            </>
          )}
        </div>
      )}
      {work && (
        <article key={work.slug}>
          <header className="project-head">
            <h2>{work.name}</h2>
            <p>{work.brief}</p>
            {(live || repo) && (
              <p className="links">
                {live && <a href={live} target="_blank" rel="noreferrer">Open the live site</a>}
                {repo && <a href={repo} target="_blank" rel="noreferrer">See the code</a>}
              </p>
            )}
          </header>
          <Pictures work={work} />
          <div className="project-story">
            <div>
              {work.body.map((text) => (
                <p key={text}>{text}</p>
              ))}
            </div>
            <Facts work={work} />
          </div>
          <Offer slug={work.slug} />
          {next && next !== work && (
            <a
              className="project-next"
              href={workHref(next.slug)}
              onClick={(event) => {
                if (event.ctrlKey || event.metaKey || event.shiftKey) return;
                event.preventDefault();
                navigate(workHref(next.slug), { replace: true });
                box.current?.focus();
              }}
            >
              <span>Next project</span>
              <strong>{next.name}</strong>
            </a>
          )}
        </article>
      )}
    </div>
  );
}
