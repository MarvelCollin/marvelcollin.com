import type { ShapeName } from '../lab/shapes';

interface AwardScene {
  photo: string;
  width: number;
  height: number;
  alt: string;
  shape: ShapeName;
  tone: string;
}

export const AWARD_SCENES: Record<string, AwardScene> = {
  '/certs/best-assistant.png': { photo: '/certs/best-assistant-photo.webp', width: 429, height: 284, alt: 'Marvel and a fellow assistant holding their certificates', shape: 'trophy', tone: '#7a4a00' },
  '/certs/medallion-1.jpg': { photo: '/certs/medallion-photo.webp', width: 431, height: 247, alt: 'Marvel and a teammate programming their robot at the national competition', shape: 'rover', tone: '#0057b0' },
  '/certs/asean-bronze.png': { photo: '/certs/asean-photo.webp', width: 740, height: 440, alt: 'Marvel and a teammate holding their trophies at the ASEAN Skills Competition selection', shape: 'medal', tone: '#9c1f4b' },
};
