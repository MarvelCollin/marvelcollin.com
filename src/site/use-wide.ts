import { useSyncExternalStore } from 'react';

const WIDE = matchMedia('(min-width: 901px)');

function subscribe(listener: () => void): () => void {
  WIDE.addEventListener('change', listener);
  return () => WIDE.removeEventListener('change', listener);
}

export const useWide = () => useSyncExternalStore(subscribe, () => WIDE.matches);
