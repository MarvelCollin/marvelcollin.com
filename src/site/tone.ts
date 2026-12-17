import type { CSSProperties } from 'react';

export function toned(tone: string): CSSProperties {
  return { '--tone': tone } as CSSProperties;
}

export function shaped(width: number, height: number): CSSProperties {
  return { '--ratio': width / height } as CSSProperties;
}
