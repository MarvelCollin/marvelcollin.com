import { useEffect, useMemo, useRef } from 'react';
import { useContent } from '../content/use-content';
import { freelanceClients, SITE_CLIENTS } from '../lib/clients';
import { responsive } from '../lib/img';
import { workHref } from '../lib/work-link';

const REVIEW = {
  quote:
    'Marvel is a very professional freelancer, always thinking ahead what is best for the customer. He finished all tasks in time and even eliminated security risks that were not on my task list. He is the first freelancer here I trust fully and I recommend him for any work.',
  name: 'Thomas Kasal',
  where: 'JOINENJOY, Berlin, Germany',
};

const [REVIEWER] = SITE_CLIENTS;
const WORDS = REVIEW.quote.split(' ');

function Review() {
  const quote = useRef<HTMLQuoteElement>(null);

  useEffect(() => {
    const element = quote.current;
    if (!element) return;
    const read = () => {
      const { top, height } = element.getBoundingClientRect();
      const start = innerHeight * 0.85;
      const share = (start - top) / (height + innerHeight * 0.3);
      Array.from(element.children).forEach((word, i) => word.toggleAttribute('data-read', share * WORDS.length > i));
    };
    read();
    window.addEventListener('scroll', read, { passive: true });
    return () => window.removeEventListener('scroll', read);
  }, []);

  return (
    <figure className="review">
      <blockquote ref={quote}>
        {WORDS.map((word, i) => (
          <span key={i}>{word} </span>
        ))}
      </blockquote>
      <figcaption>
        {REVIEWER.logo && <img src={REVIEWER.logo} alt="" width={72} height={72} loading="lazy" decoding="async" />}
        <strong>{REVIEW.name}</strong>
        <span>{REVIEW.where}</span>
        <span>Rated 5 out of 5, November 2026</span>
        <span className="review-services">{REVIEWER.services?.join(', ')}</span>
      </figcaption>
    </figure>
  );
}

export function Clients() {
  const { works } = useContent();
  const clients = useMemo(() => freelanceClients(works).map((client) => ({ ...client, front: client.works.find(({ live }) => live) ?? client.works[0] })), [works]);

  return (
    <section id="clients" className="clients" aria-labelledby="clients-title" data-cover>
      <h2 id="clients-title" data-rise>Clients</h2>
      <Review />
      <ul className="client-list">
        {clients.map(({ key, name, place, logo, works: built, front }) => (
          <li key={key} data-rise>
            <a className="client-shot" href={workHref(front.slug)} tabIndex={-1} aria-hidden="true">
              <img {...responsive(front.cover, '(max-width: 900px) 92vw, 54vw', 1600)} alt="" loading="lazy" decoding="async" />
            </a>
            <div className="client-words">
              {logo && <img src={logo} alt="" width={64} height={64} loading="lazy" decoding="async" />}
              <div>
                <h3>{name}</h3>
                <p>{place}</p>
                <p className="links">
                  {built.map((work) => (
                    <a key={work.slug} href={workHref(work.slug)} aria-label={work.name === name ? `See the project, ${name}` : undefined}>{work.name === name ? 'See the project' : work.name}</a>
                  ))}
                </p>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
