const KEY = 'motion';
const CHANGED = 'motionchange';

export function prefersMotion(): boolean {
  const system = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  try {
    const chosen = localStorage.getItem(KEY);
    return chosen ? chosen === 'on' : system;
  } catch {
    return system;
  }
}

export function glide(target: Element | null): void {
  if (!target) return;
  const far = Math.abs(target.getBoundingClientRect().top) > innerHeight * 2;
  target.scrollIntoView({ behavior: far || !isMoving() ? 'instant' : 'smooth' });
}

export function isMoving(): boolean {
  return document.documentElement.dataset.motion !== 'off';
}

export function applyMotion(): void {
  document.documentElement.dataset.motion = prefersMotion() ? 'on' : 'off';
}

export function rememberMotion(moving: boolean): void {
  document.documentElement.dataset.motion = moving ? 'on' : 'off';
  window.dispatchEvent(new Event(CHANGED));
  try {
    localStorage.setItem(KEY, moving ? 'on' : 'off');
  } catch {
    return;
  }
}

export function onMotionChange(listener: () => void): () => void {
  window.addEventListener(CHANGED, listener);
  return () => window.removeEventListener(CHANGED, listener);
}
