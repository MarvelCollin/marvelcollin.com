import { useState, type FormEvent } from 'react';
import { FaPaperPlane } from 'react-icons/fa6';
import { PROFILE } from '../../../content/profile';

type Status = 'idle' | 'sending' | 'sent' | 'error';

const LABEL = 'font-mono text-[11px] uppercase tracking-[0.16em] text-muted';
const INPUT = 'mt-2 block w-full rounded-lg border border-line bg-transparent px-4 py-3 text-[15px] text-fg outline-none transition-colors placeholder:text-muted focus:border-accent';

export function ContactForm() {
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setStatus('sending');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      const body: { ok?: boolean; error?: string } = await res.json().catch(() => ({}));
      if (!res.ok || !body.ok) throw new Error(body.error || 'Could not send right now. Please email me directly.');
      form.reset();
      setStatus('sent');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send right now.');
      setStatus('error');
    }
  }

  if (status === 'sent') {
    return (
      <p role="status" className="max-w-[640px] rounded-lg border border-accent px-5 py-4 text-[15px] text-fg">
        Thanks, your message is in. I will reply to your email soon.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="grid max-w-[640px] gap-5">
      <div className="grid grid-cols-2 gap-5 max-[560px]:grid-cols-1">
        <label className="block">
          <span className={LABEL}>Name</span>
          <input name="name" required maxLength={100} autoComplete="name" className={INPUT} />
        </label>
        <label className="block">
          <span className={LABEL}>Email</span>
          <input name="email" type="email" required maxLength={254} autoComplete="email" className={INPUT} />
        </label>
      </div>
      <label className="block">
        <span className={LABEL}>Message</span>
        <textarea name="message" required maxLength={5000} rows={5} placeholder="What are you building, and when do you need it?" className={INPUT + ' resize-y'} />
      </label>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-px w-px opacity-0" />
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={status === 'sending'}
          className="flex h-11 cursor-pointer items-center gap-2.5 rounded-lg border border-accent bg-accent px-5 font-mono text-[12px] uppercase tracking-[0.1em] text-accent-ink transition-colors hover:bg-accent-soft disabled:cursor-wait disabled:opacity-60"
        >
          <FaPaperPlane size={12} aria-hidden="true" />
          {status === 'sending' ? 'Sending' : 'Send message'}
        </button>
        {status === 'error' && (
          <p role="alert" className="text-[14px] text-fg-dim">
            {error} <a className="text-accent-soft hover:text-fg" href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a>
          </p>
        )}
      </div>
    </form>
  );
}
