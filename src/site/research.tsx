import { PAPERS } from '../content/papers';
import { useContent } from '../content/use-content';
import { responsive } from '../lib/img';
import { paperAnchor, workFor } from '../lib/papers';
import { paperHref, workHref } from '../lib/work-link';
import { Precision } from './precision';

export function Research() {
  const { works } = useContent();
  return (
    <section id="research" className="research" aria-labelledby="research-title" data-cover>
      <h2 id="research-title" data-rise>Research</h2>
      {PAPERS.map((paper) => {
        const work = workFor(paper, works);
        const photo = paper.photos?.[0];
        return (
          <article key={paper.slug} id={paperAnchor(paper)} className="paper">
            {photo ? <img {...responsive(photo.src, '(max-width: 900px) 92vw, 50vw')} alt={photo.alt} loading="lazy" decoding="async" data-rise /> : <Precision />}
            <div data-rise>
              <h3>{paper.question}</h3>
              <p className="paper-title"><a href={paperHref(paper.slug)}>{paper.title}</a></p>
              <p>{paper.summary}</p>
              <p>{paper.authors.join(', ')}, {paper.year}</p>
              <p className="links">
                {paper.url && <a href={paper.url} target="_blank" rel="noreferrer">Read the paper</a>}
                <a href={paper.repo} target="_blank" rel="noreferrer">See the code</a>
                {work && <a href={workHref(work.slug)}>Open the project</a>}
              </p>
            </div>
          </article>
        );
      })}
    </section>
  );
}
