import type { ShapeName } from '../lab/shapes';

interface Flagship {
  slug: string;
  name: string;
  line: string;
  made: string;
  cover: string;
  video?: string;
  shape: ShapeName;
  tone: string;
}

export const FLAGSHIPS: Flagship[] = [
  { slug: 'owl-eyewear', name: 'Owl Eyewear', line: 'The Android and iOS app for AI glasses that see what you see and answer out loud.', made: 'Client work, 2026', cover: '/shots/owl-eyewear-1.png', shape: 'glasses', tone: '#0057b0' },
  { slug: 'loosenut', name: 'Loosenut', line: 'Pick a repair, book a half-hour drop-off, and pay when you collect the bike.', made: 'WordPress and booking, 2026', cover: '/shots/loosenut-1.jpg', video: '/videos/loosenut.mp4', shape: 'bicycle', tone: '#0a6844' },
  { slug: 'underkeel', name: 'Underkeel', line: 'Drag a boat to a new time and the tide says yes or no.', made: 'WordPress and web app, 2026', cover: '/shots/underkeel-1.jpg', video: '/videos/underkeel.mp4', shape: 'boat', tone: '#005f6e' },
  { slug: 'hirple', name: 'Hirple', line: 'Point at the part that hurts on a 3D body, then book the right therapist.', made: 'WordPress and 3D, 2026', cover: '/shots/hirple-1.jpg', video: '/videos/hirple.mp4', shape: 'figure', tone: '#9c1f4b' },
  { slug: 'gwbridge', name: 'GW Bridge', line: 'A Hangzhou exporter shows its vehicles and parts, and buyers ask for a quote.', made: 'Client work, 2026', cover: '/shots/gwbridge-hero.webp', shape: 'truck', tone: '#1b3f86' },
  { slug: 'saggar', name: 'Saggar', line: 'A stoneware shop with a bottle kiln that turns in 3D as you scroll.', made: 'WooCommerce and 3D, 2026', cover: '/shots/saggar-1.jpg', video: '/videos/saggar.mp4', shape: 'jar', tone: '#7d3c1a' },
];
