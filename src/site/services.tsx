import { QUESTIONS, SERVICES, serviceId, STEPS, type Media, type Service, type Tier } from '../content/services';
import { useContent } from '../content/use-content';
import { videoOf } from '../lib/video';
import { workHref } from '../lib/work-link';
import { Clip } from './clip';
import { pickService } from './pick';

const REVIEW = {
  quote: 'He finished all tasks in time and even eliminated security risks that were not on my task list.',
  name: 'Thomas Kasal',
  where: 'JOINENJOY, Berlin',
};


function Report({ media }: { media: Extract<Media, { kind: 'report' }> }) {
  return (
    <figure className="report">
      <figcaption>{media.title}</figcaption>
      <ol>
        {media.findings.map(({ level, tone, problem, fix }) => (
          <li key={problem} data-level={tone}>
            <span className="report-level">{level}</span>
            <p className="report-problem">{problem}</p>
            <p className="report-fix"><span className="unseen">Fixed: </span>{fix}</p>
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

function Shot({ slug, caption }: { slug: string; caption: string }) {
  const { works } = useContent();
  const work = works.find((entry) => entry.slug === slug);
  if (!work?.cover) return null;
  return (
    <figure className="service-shot">
      <a href={workHref(slug)} tabIndex={-1} aria-hidden="true">
        <Clip cover={work.cover} video={videoOf(work)} sizes="(max-width: 900px) 92vw, 52vw" alt="" />
      </a>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

function Visual({ media }: { media: Media }) {
  return media.kind === 'work' ? <Shot slug={media.slug} caption={media.caption} /> : <Report media={media} />;
}

function Proof({ service }: { service: Service }) {
  if (!service.proof.length) return null;
  return (
    <p className="service-proof">
      <span>Examples:</span>{' '}
      {service.proof.map(({ slug, name }, i) => (
        <span key={slug}>
          <a href={workHref(slug)}>{name}</a>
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
            Like <a href={workHref(tier.example.slug)}>{tier.example.name}</a>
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
    </section>
  );
}
