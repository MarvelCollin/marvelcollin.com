import { useEffect, useRef, useState, type FormEvent } from 'react';
import { PROFILE } from '../content/profile';
import { SERVICES } from '../content/services';
import { CV_FILE, CV_PDF } from '../lib/cv';
import { onServicePicked } from './pick';

type Status = 'idle' | 'sending' | 'sent' | 'error';

const FAILED = 'Could not send right now. Please email me directly.';

const arrive = (element: HTMLElement | null) => element?.focus();

interface ContactProps {
  onFocus: (target: Element | null) => void;
  onSent: () => void;
}

export function Contact({ onFocus, onSent }: ContactProps) {
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');
  const topic = useRef<HTMLSelectElement>(null);

  useEffect(() => onServicePicked((key) => {
    if (topic.current) topic.current.value = key;
  }), []);

  const fail = (reason = FAILED) => {
    setError(reason);
    setStatus('error');
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setStatus('sending');
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      const body: { ok?: boolean; error?: string } = await response.json().catch(() => ({}));
      if (!response.ok || !body.ok) {
        fail(body.error);
        return;
      }
      setStatus('sent');
      onFocus(null);
      onSent();
    } catch {
      fail();
    }
  };

  return (
    <section id="contact" className="contact" aria-labelledby="contact-title">
      <div className="contact-words">
        <h2 id="contact-title">Let’s build it</h2>
        <p className="contact-lead">Open to freelance and full-time work. <span className="whole">Remote, {PROFILE.timezone}.</span></p>
        {status === 'sent' ? (
          <p ref={arrive} tabIndex={-1} role="status" className="contact-sent">Thanks, your message is in. I will reply by email.</p>
        ) : (
          <form onSubmit={submit} onFocus={(event) => onFocus(event.target)} onBlur={() => onFocus(null)}>
            <label>
              Name
              <input name="name" required maxLength={100} autoComplete="name" />
            </label>
            <label>
              Email
              <input name="email" type="email" required maxLength={254} autoComplete="email" />
            </label>
            <label className="contact-wide">
              What do you need?
              <select ref={topic} name="service" defaultValue="">
                <option value="">Not sure yet</option>
                {SERVICES.map(({ key, name }) => (
                  <option key={key} value={key}>{name}</option>
                ))}
              </select>
            </label>
            <label className="contact-wide">
              What are you building, and when do you need it?
              <textarea name="message" required maxLength={5000} rows={4} />
            </label>
            <input className="contact-trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            <button type="submit" className="button" disabled={status === 'sending'}>
              {status === 'sending' ? 'Sending' : 'Send message'}
            </button>
            {status === 'error' && <p role="alert">{error}</p>}
          </form>
        )}
        <p className="links">
          <a href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a>
          <a href={CV_PDF} download={CV_FILE}>Download CV</a>
          {PROFILE.links.map(({ href, label }) => (
            <a key={href} href={href} target="_blank" rel="noreferrer">{label}</a>
          ))}
        </p>
      </div>
    </section>
  );
}
