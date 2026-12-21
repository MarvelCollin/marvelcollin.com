import { useCallback, useEffect, useRef, useState } from 'react';
import { SERVICES_PATH } from '../content/services';
import { isMoving } from '../site/motion';
import { HOME, isRoute, paperSlugOf, pathFromLegacyHash, workSlugOf } from '../lib/work-link';

const ROUTE_CHANGE = 'routechange';

export function navigate(href: string, { replace = false } = {}) {
  if (replace) history.replaceState(null, '', href);
  else history.pushState(null, '', href);
  window.dispatchEvent(new Event(ROUTE_CHANGE));
}

function routeLink(event: MouseEvent): URL | null {
  if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return null;
  const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
  if (!(anchor instanceof HTMLAnchorElement) || anchor.hasAttribute('download')) return null;
  if (anchor.target && anchor.target !== '_self') return null;
  const url = new URL(anchor.href);
  if (url.origin !== location.origin || !(isRoute(url.pathname) || url.pathname === SERVICES_PATH)) return null;
  return url.pathname === location.pathname && url.hash ? null : url;
}

export function useRoute() {
  const [path, setPath] = useState(() => location.pathname);
  const [spot, setSpot] = useState(() => location.pathname + location.hash);
  const pushed = useRef(false);

  useEffect(() => {
    const sync = () => {
      if (!isRoute(location.pathname)) pushed.current = false;
      setPath(location.pathname);
      setSpot(location.pathname + location.hash);
    };
    const onClick = (event: MouseEvent) => {
      const url = routeLink(event);
      if (!url) return;
      event.preventDefault();
      if (url.pathname === SERVICES_PATH) {
        if (location.pathname === SERVICES_PATH) {
          history.replaceState(null, '', url.pathname + url.hash);
          const target = document.getElementById(url.hash.slice(1)) ?? document.getElementById('services');
          target?.scrollIntoView({ behavior: isMoving() ? 'smooth' : 'instant' });
          return;
        }
        navigate(url.pathname + url.hash, { replace: isRoute(location.pathname) });
        pushed.current = false;
        return;
      }
      const opening = !isRoute(location.pathname);
      navigate(url.pathname, { replace: !opening });
      if (opening) pushed.current = true;
    };
    const onHash = () => {
      const legacy = pathFromLegacyHash(location.hash);
      if (legacy) navigate(legacy + location.search, { replace: true });
      else setSpot(location.pathname + location.hash);
    };
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', onHash);
    window.addEventListener(ROUTE_CHANGE, sync);
    document.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener(ROUTE_CHANGE, sync);
      document.removeEventListener('click', onClick);
    };
  }, []);

  const close = useCallback(() => {
    if (pushed.current) {
      history.back();
      return;
    }
    navigate(HOME + location.search, { replace: true });
  }, []);

  return { work: workSlugOf(path), paper: paperSlugOf(path), spot, close };
}
