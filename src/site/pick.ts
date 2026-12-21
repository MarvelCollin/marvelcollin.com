const PICKED = 'servicepicked';

export function pickService(key: string): void {
  window.dispatchEvent(new CustomEvent<string>(PICKED, { detail: key }));
}

export function onServicePicked(listener: (key: string) => void): () => void {
  const handle = (event: Event) => {
    if (event instanceof CustomEvent && typeof event.detail === 'string') listener(event.detail);
  };
  window.addEventListener(PICKED, handle);
  return () => window.removeEventListener(PICKED, handle);
}
