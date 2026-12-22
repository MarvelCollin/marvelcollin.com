import { useState } from 'react';
import { QUESTIONS, SERVICES, serviceId, STEPS, type Findings, type Media, type Service, type Showcase, type Tier } from '../content/services';
import { useContent } from '../content/use-content';
import { responsive } from '../lib/img';
import { videoOf } from '../lib/video';
import { workHref } from '../lib/work-link';
import { Clip } from './clip';
import { Peek } from './peek';
import { pickService } from './pick';

const REVIEW = {
  quote: 'He finished all tasks in time and even eliminated security risks that were not on my task list.',
  name: 'Thomas Kasal',
  where: 'JOINENJOY, Berlin',
};

function Report({ media }: { media: Findings }) {
  return (
    <figure className="report">
      <figcaption>
        {media.label && <span className="report-name">{media.label}</span>}
        {media.title}
      </figcaption>
      <ol>
        {media.findings.map(({ level, tone, problem, fix }) => (
          <li key={problem} data-level={tone}>
            <span className="report-level">{level}</span>
            <p className="report-problem">{problem}</p>
            <p className="report-fix"><span className={tone === 'plain' ? 'report-fixed' : 'unseen'}>Fixed: </span>{fix}</p>
          </li>
        ))}
      </ol>
      <p className="report-note">
        {media.note}
        {media.source && (
          <>
            {' '}
            <a href={media.source.href} target="_blank" rel="noreferrer">{media.source.label}</a>
          </>
        )}
      </p>
    </figure>
  );
}

function Shot({ slug, caption }: { slug: string; caption?: string }) {
  const { works } = useContent();
  const work = works.find((entry) => entry.slug === slug);
  if (!work?.cover) return null;
  return (
    <figure className="service-shot">
      <a href={workHref(slug)} tabIndex={-1} aria-hidden="true">
        <Clip cover={work.cover} video={videoOf(work)} sizes="(max-width: 900px) 92vw, 52vw" alt="" />
      </a>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

function More({ slug, name, caption }: { slug: string; name: string; caption: string }) {
  const { works } = useContent();
  const work = works.find((entry) => entry.slug === slug);
  if (!work?.cover) return null;
  return (
    <li>
      <a href={workHref(slug)}>
        <Clip cover={work.cover} video={videoOf(work)} sizes="(max-width: 640px) 92vw, 31vw" alt="" />
        <strong>{name}</strong>
      </a>
      <p>{caption}</p>
    </li>
  );
}

function Build({ media }: { media: Showcase }) {
  const { works } = useContent();
  const [picked, setPicked] = useState<string | null>(null);
  const work = works.find((entry) => entry.slug === media.slug);
  const shot = media.shots.find(({ src }) => src === picked);
  const video = work && videoOf(work);
  const cover = work?.cover ?? media.shots[0].src;
  const views = [...(video ? [{ src: null, cover, caption: 'Video tour' }] : []), ...media.shots.map((entry) => ({ ...entry, cover: entry.src }))];
  return (
    <figure className="report build">
      <figcaption>
        <span className="report-name">{media.name}</span>
        {media.title}
      </figcaption>
      <div className="build-stage">
        <Clip key={picked ?? 'tour'} cover={shot?.src ?? cover} video={shot ? undefined : video} whole sizes="(max-width: 900px) 92vw, 52vw" alt={`${media.name}, ${shot?.caption ?? 'video tour'}`} />
      </div>
      <ul className="build-views" aria-label={`Screens of ${media.name}`}>
        {views.map((view) => (
          <li key={view.caption}>
            <button type="button" aria-pressed={view.src === (shot?.src ?? null)} onClick={() => setPicked(view.src)}>
              <img {...responsive(view.cover, '(max-width: 640px) 36vw, 10vw', 400)} alt="" loading="lazy" decoding="async" />
              <span>{view.caption}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="build-line">{media.line}</p>
      <dl className="build-parts">
        {media.parts.map(({ name, text }) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
      <p className="build-links">
        {media.links.map(({ label, href }) =>
          href.startsWith('/') ? (
            <a key={href} href={href}>{label}</a>
          ) : (
            <a key={href} href={href} target="_blank" rel="noreferrer">{label}</a>
          ),
        )}
      </p>
      <p className="report-note">{media.note}</p>
    </figure>
  );
}

function Visual({ media }: { media: Media }) {
  if (media.kind === 'work') return <Shot slug={media.slug} caption={media.caption} />;
  if (media.kind === 'solved') {
    return (
      <>
        <Shot slug={media.slug} />
        <Report media={media.report} />
      </>
    );
  }
  return media.kind === 'build' ? <Build media={media} /> : <Report media={media} />;
}

function Proof({ service }: { service: Service }) {
  if (!service.proof.length) return null;
  return (
    <p className="service-proof">
      <span>Examples:</span>{' '}
      {service.proof.map(({ slug, name }, i) => (
        <span key={slug}>
          <a href={workHref(slug)} data-peek={slug}>{name}</a>
          {i < service.proof.length - 1 ? ', ' : ''}
        </span>
      ))}
    </p>
  );
}

function Tiers({ service, tiers }: { service: Service; tiers: Tier[] }) {
  return (
    <div className="service-terms tiers">
      {tiers.map((tier) => (
        <div key={tier.key} className="tier">
          <h4>{tier.name}</h4>
          <p className="service-price">{tier.price}</p>
          <p>{tier.time}</p>
          <ul>
            {tier.adds.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="tier-example">
            Like <a href={workHref(tier.example.slug)} data-peek={tier.example.slug}>{tier.example.name}</a>
          </p>
          <a className="button" href="#contact" onClick={() => pickService(tier.key)}>
            Ask about this<span className="unseen">: {service.name}, {tier.name}</span>
          </a>
        </div>
      ))}
      <p className="service-ease">A short message is enough, no call needed.</p>
    </div>
  );
}

function Offer({ service }: { service: Service }) {
  const titleId = `${serviceId(service.key)}-title`;
  return (
    <li id={serviceId(service.key)} className="service" aria-labelledby={titleId} data-rise>
      <div className="service-what">
        <h3 id={titleId}>{service.name}</h3>
        <p>{service.outcome}</p>
        <Proof service={service} />
        {service.review && (
          <blockquote className="service-review">
            <p>“{REVIEW.quote}”</p>
            <footer>{REVIEW.name}, {REVIEW.where}</footer>
          </blockquote>
        )}
      </div>
      <div className="service-media">
        <Visual media={service.media} />
      </div>
      <div className="service-includes">
        <ul>
          {service.includes.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="service-excludes">Not included: {service.excludes.replace(/\.$/, '').replace(/^./, (c) => c.toLowerCase())}.</p>
      </div>
      {service.more && (
        <ul className="service-more">
          {service.more.map((entry) => (
            <More key={entry.slug} {...entry} />
          ))}
        </ul>
      )}
      {service.tiers ? (
        <Tiers service={service} tiers={service.tiers} />
      ) : (
        <div className="service-terms">
          <p className="service-price">{service.price}</p>
          <p>{service.time}</p>
          <a className="button" href="#contact" onClick={() => pickService(service.key)}>
            Ask about this<span className="unseen">: {service.name}</span>
          </a>
          <p className="service-ease">A short message is enough, no call needed.</p>
        </div>
      )}
    </li>
  );
}

export function Services() {
  return (
    <section id="services" className="services" aria-labelledby="services-title" data-cover>
      <header className="services-head" data-rise>
        <h2 id="services-title">Services</h2>
        <p>Starting prices, and a written scope agreed before work starts. One person from the first message to launch, so nothing gets lost between people.</p>
      </header>
      <p className="services-facts" data-rise>9 client projects so far, and 25+ university platforms I keep running for 5,000+ users.</p>
      <ul className="service-list">
        {SERVICES.map((service) => (
          <Offer key={service.key} service={service} />
        ))}
      </ul>
      <div className="services-how" data-rise>
        <h3>How it works</h3>
        <ol>
          {STEPS.map(({ name, text }) => (
            <li key={name}>
              <strong>{name}</strong>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </div>
      <div className="services-faq" data-rise>
        <h3>Questions</h3>
        {QUESTIONS.map(({ question, answer }) => (
          <details key={question}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
      <Peek />
    </section>
  );
}
