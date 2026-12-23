import { useEffect, useMemo, useRef, useState } from 'react';
import { useContent } from '../content/use-content';
import { freelanceClients, SITE_CLIENTS } from '../lib/clients';
import { responsive } from '../lib/img';
import { workHref } from '../lib/work-link';
import { isMoving } from './motion';

interface ClientReview {
  quote: string;
  name: string;
  where: string;
  when: string;
  logo: string | null;
  services: string[];
}

const [JOINENJOY] = SITE_CLIENTS;

const REVIEWS: ClientReview[] = [
  {
    quote:
      'Marvel is a very professional freelancer, always thinking ahead what is best for the customer. He finished all tasks in time and even eliminated security risks that were not on my task list. He is the first freelancer here I trust fully and I recommend him for any work.',
    name: 'Thomas Kasal',
    where: 'JOINENJOY, Berlin, Germany',
    when: 'November 2026',
    logo: JOINENJOY.logo,
    services: JOINENJOY.services ?? [],
  },
  {
    quote:
      'Marvel did exceptionally well on this project. He was Detail Oriented and Accountable for Outcomes. I found his approach to be Solution Oriented and he was a Clear Communicator. As someone proven to be Committed to Quality, I will certainly hire him again.',
    name: 'Igor',
    where: 'MaverickMaven, United States',
    when: 'December 2026',
    logo: null,
    services: ['WordPress migration'],
  },
];

function Review({ review }: { review: ClientReview }) {
  const quote = useRef<HTMLQuoteElement>(null);
  const words = review.quote.split(' ');

  useEffect(() => {
    const element = quote.current;
    if (!element) return;
    const read = () => {
      const { top, height } = element.getBoundingClientRect();
      const start = innerHeight * 0.85;
      const share = (start - top) / (height + innerHeight * 0.3);
      Array.from(element.children).forEach((word, i, all) => word.toggleAttribute('data-read', share * all.length > i));
    };
    read();
    window.addEventListener('scroll', read, { passive: true });
    return () => window.removeEventListener('scroll', read);
  }, []);

  return (
    <figure className="review">
      <blockquote ref={quote}>
        {words.map((word, i) => (
          <span key={i}>{word} </span>
        ))}
      </blockquote>
      <figcaption>
        {review.logo && <img src={review.logo} alt="" width={72} height={72} loading="lazy" decoding="async" />}
        <strong>{review.name}</strong>
        <span>{review.where}</span>
        <span>Rated 5 out of 5, {review.when}</span>
        <span className="review-services">{review.services.join(', ')}</span>
      </figcaption>
    </figure>
  );
}

function Reviews() {
  const track = useRef<HTMLUListElement>(null);
  const [shown, setShown] = useState(0);

  const follow = () => {
    const element = track.current;
    if (element) setShown(Math.round((element.scrollLeft / element.scrollWidth) * REVIEWS.length));
  };

  const step = (by: 1 | -1) => {
    const element = track.current;
    if (!element) return;
    const next = (shown + by + REVIEWS.length) % REVIEWS.length;
    element.scrollTo({ left: (element.children[next] as HTMLElement).offsetLeft - (element.children[0] as HTMLElement).offsetLeft, behavior: isMoving() ? 'smooth' : 'instant' });
  };

  return (
    <div className="reviews" role="group" aria-roledescription="carousel" aria-label="Client reviews">
      <ul ref={track} className="review-track" tabIndex={0} aria-label="Client reviews" onScroll={follow}>
        {REVIEWS.map((review) => (
          <li key={review.name}>
            <Review review={review} />
          </li>
        ))}
      </ul>
      <div className="review-steps">
        <button type="button" onClick={() => step(-1)} aria-label="Previous review">
          <svg viewBox="0 0 24 24" width={24} height={24} aria-hidden="true"><path d="M20 12H5M11 5l-7 7 7 7" /></svg>
        </button>
        <button type="button" onClick={() => step(1)} aria-label="Next review">
          <svg viewBox="0 0 24 24" width={24} height={24} aria-hidden="true"><path d="M4 12h15M13 5l7 7-7 7" /></svg>
        </button>
        <p aria-live="polite">{shown + 1} of {REVIEWS.length}</p>
      </div>
    </div>
  );
}

export function Clients() {
  const { works } = useContent();
  const clients = useMemo(() => freelanceClients(works).map((client) => ({ ...client, front: client.works.find(({ live }) => live) ?? client.works[0] })), [works]);

  return (
    <section id="clients" className="clients" aria-labelledby="clients-title" data-cover>
      <h2 id="clients-title" data-rise>Clients</h2>
      <Reviews />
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
