import { useEffect } from 'react';
import { PAPERS } from '../content/papers';
import { useContent } from '../content/use-content';
import { useModal } from '../hooks/use-modal';
import { responsive } from '../lib/img';
import { workFor } from '../lib/papers';
import { workHref } from '../lib/work-link';

export function PaperPage({ slug, onClose }: { slug: string; onClose: () => void }) {
  const { works } = useContent();
  const box = useModal<HTMLDivElement>(onClose);
  const paper = PAPERS.find((entry) => entry.slug === slug);
  const work = paper && workFor(paper, works);

  useEffect(() => {
    const { documentElement } = document;
    documentElement.toggleAttribute('data-reading', true);
    return () => documentElement.removeAttribute('data-reading');
  }, []);

  return (
    <div ref={box} className="project" role="dialog" aria-modal="true" aria-labelledby={paper ? 'paper-dialog-title' : undefined} aria-label={paper ? undefined : 'Paper'} tabIndex={-1}>
      <div className="project-bar">
        <button type="button" className="button" onClick={onClose}>Close</button>
      </div>
      {!paper && (
        <div className="project-missing" role="status">
          <p>This paper is not on the site.</p>
        </div>
      )}
      {paper && (
        <article>
          <header className="project-head">
            <h2 id="paper-dialog-title">{paper.question}</h2>
            <p>{paper.title}</p>
            <p className="links">
              {paper.url && <a href={paper.url} target="_blank" rel="noreferrer">Read the paper</a>}
              <a href={paper.repo} target="_blank" rel="noreferrer">See the code</a>
              {work && <a href={workHref(work.slug)}>Open the project</a>}
            </p>
          </header>
          {paper.photos?.length ? (
            <div className="pictures">
              {paper.photos.map((photo) => (
                <figure key={photo.src}>
                  <img {...responsive(photo.src, '(max-width: 900px) 94vw, 47vw')} alt={photo.alt} decoding="async" />
                </figure>
              ))}
            </div>
          ) : null}
          <div className="project-story">
            <div>
              <p>{paper.summary}</p>
            </div>
            <dl className="facts">
              <div>
                <dt>Authors</dt>
                <dd>{paper.authors.join(', ')}</dd>
              </div>
              <div>
                <dt>Year</dt>
                <dd>{paper.year}</dd>
              </div>
              <div>
                <dt>Topics</dt>
                <dd>{paper.tags.join(', ')}</dd>
              </div>
            </dl>
          </div>
        </article>
      )}
    </div>
  );
}
