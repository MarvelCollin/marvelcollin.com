import { BufferAttribute, BufferGeometry, Mesh, MeshStandardMaterial, type Texture } from 'three';
import { LIGHT, PALETTE, WALL } from './layout';

const HALF = 24;
const LIT = 8;
const APRON = 9;
const FRONT = 6;
const HEIGHT = 8;
const CURVE = 0.55;
const STEPS = 18;

function profile(): [number, number][] {
  const points: [number, number][] = [
    [APRON, 0],
    [FRONT, 0],
    [CURVE - WALL, 0],
  ];
  for (let i = 1; i <= STEPS; i++) {
    const angle = ((i / STEPS) * Math.PI) / 2;
    points.push([CURVE - WALL - CURVE * Math.sin(angle), CURVE - CURVE * Math.cos(angle)]);
  }
  points.push([-WALL, HEIGHT]);
  return points;
}

export function createRoom(light: Texture): Mesh {
  const points = profile();
  const lengths = points.reduce<number[]>((all, [z, y], i) => {
    all.push(i ? all[i - 1] + Math.hypot(z - points[i - 1][0], y - points[i - 1][1]) : 0);
    return all;
  }, []);
  const start = lengths[1];
  const total = lengths[lengths.length - 1] - start;
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  points.forEach(([z, y], i) => {
    const turn = i < 2 ? 0 : i === points.length - 1 ? 1 : (i - 2) / STEPS;
    const angle = (turn * Math.PI) / 2;
    for (const x of [-HALF, HALF]) {
      position.push(x, y, z);
      normal.push(0, Math.cos(angle), Math.sin(angle));
      uv.push(0.5 + x / (LIT * 2), (lengths[i] - start) / total);
    }
    if (i) {
      const a = (i - 1) * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  geometry.setIndex(index);
  const material = new MeshStandardMaterial({ color: PALETTE.room, roughness: 0.62, lightMap: light, lightMapIntensity: Math.PI * LIGHT.range * LIGHT.bounce, dithering: true });
  const room = new Mesh(geometry, material);
  room.receiveShadow = true;
  return room;
}
