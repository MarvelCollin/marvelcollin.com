import { QUESTIONS, SERVICES, serviceId, STEPS, type Service } from '../content/services';
import { workHref } from '../lib/work-link';
import { pickService } from './pick';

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

function Offer({ service }: { service: Service }) {
  const titleId = `${serviceId(service.key)}-title`;
  return (
    <li id={serviceId(service.key)} className="service" aria-labelledby={titleId} data-rise>
      <div className="service-what">
        <h3 id={titleId}>{service.name}</h3>
        <p>{service.outcome}</p>
        <Proof service={service} />
      </div>
      <div className="service-includes">
        <ul>
          {service.includes.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="service-excludes">Not included: {service.excludes.replace(/\.$/, '').replace(/^./, (c) => c.toLowerCase())}.</p>
      </div>
      <div className="service-terms">
        <p className="service-price">{service.price}</p>
        <p>{service.time}</p>
        <a className="button" href="#contact" onClick={() => pickService(service.key)}>
          Ask about this<span className="unseen">: {service.name}</span>
        </a>
      </div>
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
