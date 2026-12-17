import { useEffect } from 'react';

export function useRise(ready: unknown): void {
  useEffect(() => {
    const watcher = new IntersectionObserver((entries) => {
      entries.forEach(({ isIntersecting, boundingClientRect, target }) => {
        if (!isIntersecting && boundingClientRect.top > 0) return;
        target.setAttribute('data-risen', '');
        watcher.unobserve(target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('[data-rise]:not([data-risen])').forEach((element) => watcher.observe(element));
    return () => watcher.disconnect();
  }, [ready]);
}
