import { useEffect, useRef } from 'react';
import { PROFILE } from '../content/profile';
import { SERVICES_PATH } from '../content/services';
import { CV_PDF } from '../lib/cv';

const LINKS = [
  { href: '#work', label: 'Work' },
  { href: '#experience', label: 'Experience' },
  { href: '#research', label: 'Research', spare: true },
  { href: SERVICES_PATH, label: 'Services' },
  { href: '#contact', label: 'Contact' },
];

export function Bar() {
  const bar = useRef<HTMLElement>(null);

  useEffect(() => {
    let last = window.scrollY;
    const follow = () => {
      const top = window.scrollY;
      const element = bar.current;
      if (!element) return;
      const away = top > window.innerHeight * 0.3;
      element.toggleAttribute('data-solid', away);
      if (Math.abs(top - last) < 6) return;
      element.toggleAttribute('data-hidden', away && top > last);
      last = top;
    };
    follow();
    window.addEventListener('scroll', follow, { passive: true });
    return () => window.removeEventListener('scroll', follow);
  }, []);

  return (
    <header ref={bar} className="bar">
      <a className="bar-mail" href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a>
      <nav aria-label="Main">
        {LINKS.map(({ href, label, spare }) => (
          <a key={href} href={href} className={spare ? 'bar-spare' : undefined}>{label}</a>
        ))}
        <a className="bar-cv" href={CV_PDF} target="_blank" rel="noreferrer">CV</a>
      </nav>
    </header>
  );
}
