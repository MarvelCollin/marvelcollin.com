import { MathUtils } from 'three';

export type ShapeName = 'glasses' | 'truck' | 'figure' | 'boat' | 'bicycle' | 'jar' | 'globe' | 'database' | 'network' | 'loop' | 'phone' | 'gear' | 'trophy' | 'rover' | 'medal';

type Point = [number, number, number];
type Sampler = () => Point;

interface Part {
  weight: number;
  sample: Sampler;
}

const TAU = Math.PI * 2;

function randomness(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const random = randomness(11);
const between = (low: number, high: number) => low + random() * (high - low);

function spread(): () => [number, number] {
  let u = random();
  let v = random();
  return () => {
    u = (u + 0.7548776662466927) % 1;
    v = (v + 0.5698402909980532) % 1;
    return [u, v];
  };
}

function line(points: Point[], radius: number, taper = 1, boost = 1): Part {
  const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1], p[2] - points[i][2]));
  const total = lengths.reduce((a, b) => a + b, 0);
  return {
    weight: total * Math.max(radius, 0.018) * TAU * boost,
    sample: () => {
      const along = random() * total;
      let left = along;
      let i = 0;
      while (i < lengths.length - 1 && left > lengths[i]) left -= lengths[i++];
      const t = left / lengths[i];
      const r = radius * MathUtils.lerp(1, taper, along / total);
      const theta = random() * TAU;
      const z = between(-1, 1);
      const flat = Math.sqrt(1 - z * z);
      return points[i].map((v, k) => MathUtils.lerp(v, points[i + 1][k], t) + r * [flat * Math.cos(theta), flat * Math.sin(theta), z][k]) as Point;
    },
  };
}

function curve(at: (t: number) => Point, radius: number, boost = 1, steps = 72): Part {
  return line(Array.from({ length: steps + 1 }, (_, i) => at(i / steps)), radius, 1, boost);
}

function ring(x: number, y: number, z: number, radius: number, tube: number, boost = 1): Part {
  return curve((t) => [x + Math.cos(t * TAU) * radius, y + Math.sin(t * TAU) * radius, z], tube, boost);
}

function sheet(at: (u: number, v: number) => Point, weight: number): Part {
  const next = spread();
  return { weight, sample: () => at(...next()) };
}

function ball(x: number, y: number, z: number, rx: number, ry = rx, rz = rx): Part {
  const next = spread();
  return {
    weight: 4.2 * (rx * ry + ry * rz + rx * rz),
    sample: () => {
      const [u, v] = next();
      const h = u * 2 - 1;
      const turn = v * TAU;
      const flat = Math.sqrt(1 - h * h);
      return [x + rx * flat * Math.cos(turn), y + ry * h, z + rz * flat * Math.sin(turn)];
    },
  };
}

function box(x: number, y: number, z: number, w: number, h: number, d: number): Part[] {
  const wall = (weight: number, at: (a: number, b: number) => Point) => sheet((u, v) => at(u - 0.5, v - 0.5), weight);
  return [-0.5, 0.5].flatMap((side) => [
    wall(w * h * (side > 0 ? 1.5 : 0.5), (a, b) => [x + a * w, y + b * h, z + side * d]),
    wall(h * d, (a, b) => [x + side * w, y + a * h, z + b * d]),
    wall(w * d, (a, b) => [x + a * w, y + side * h, z + b * d]),
  ]);
}

function lathe(profile: [number, number][]): Part {
  const lengths = profile.slice(1).map(([r, y], i) => Math.hypot(r - profile[i][0], y - profile[i][1]) * (r + profile[i][0]) * 0.5);
  const total = lengths.reduce((a, b) => a + b, 0);
  const next = spread();
  return {
    weight: total * TAU,
    sample: () => {
      const [u, v] = next();
      let pick = u * total;
      let i = 0;
      while (i < lengths.length - 1 && pick > lengths[i]) pick -= lengths[i++];
      const t = pick / lengths[i];
      const r = MathUtils.lerp(profile[i][0], profile[i + 1][0], t);
      const turn = v * TAU;
      return [Math.cos(turn) * r, MathUtils.lerp(profile[i][1], profile[i + 1][1], t), Math.sin(turn) * r];
    },
  };
}

function glasses(): Part[] {
  const parts: Part[] = [];
  for (const side of [-1, 1]) {
    const lens = (t: number): Point => {
      const a = t * TAU;
      const c = Math.cos(a);
      const s = Math.sin(a);
      return [side * 0.68 + Math.sign(c) * Math.abs(c) ** 0.72 * 0.55, 0.05 + Math.sign(s) * Math.abs(s) ** 0.78 * (s > 0 ? 0.4 : 0.46), 0.55 - Math.abs(side * 0.68 + c * 0.5) * 0.08];
    };
    parts.push(curve(lens, 0.062, 1.5));
    parts.push(curve((t) => [side * 0.14 * (1 - t) + side * 0.02 * t, 0.2 + Math.sin(t * Math.PI * 0.5) * 0.06, 0.56], 0.05, 1.4, 8));
    parts.push(line([[side * 1.2, 0.26, 0.48], [side * 1.31, 0.27, 0.38], [side * 1.33, 0.25, -0.35], [side * 1.31, 0.16, -0.65], [side * 1.28, -0.08, -0.85]], 0.055, 0.8, 1.3));
  }
  return parts;
}

type Outline = [number, number][];

function within(x: number, y: number, outline: Outline): boolean {
  let inside = false;
  outline.forEach(([ax, ay], i) => {
    const [bx, by] = outline[(i + 1) % outline.length];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  });
  return inside;
}

function slab(outline: Outline, depth: number, hole: Outline = []): Part[] {
  const xs = outline.map(([x]) => x);
  const ys = outline.map(([, y]) => y);
  const [left, right, low, high] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const next = spread();
  const face = (): Point => {
    for (;;) {
      const [u, v] = next();
      const x = MathUtils.lerp(left, right, u);
      const y = MathUtils.lerp(low, high, v);
      if (within(x, y, outline) && !within(x, y, hole)) return [x, y, depth / 2];
    }
  };
  const edges = outline.map((start, i): Part => {
    const end = outline[(i + 1) % outline.length];
    return sheet((u, v) => [MathUtils.lerp(start[0], end[0], u), MathUtils.lerp(start[1], end[1], u), (v - 0.5) * depth], Math.hypot(end[0] - start[0], end[1] - start[1]) * depth);
  });
  return [{ weight: (right - left) * (high - low) * 1.7, sample: face }, ...edges];
}

function wheel(x: number, y: number, z: number, radius: number): Part[] {
  return [ring(x, y, z, radius, radius * 0.24, 1.6), ball(x, y, z, radius * 0.32, radius * 0.32, 0.06)];
}

function truck(): Part[] {
  const parts: Part[] = [
    ...box(-0.5, 0.34, 0, 1.5, 1.04, 0.84),
    ...slab([[0.46, -0.24], [1.2, -0.24], [1.22, 0.16], [0.98, 0.62], [0.46, 0.66]], 0.8, [[0.62, 0.14], [1.08, 0.14], [0.92, 0.52], [0.62, 0.52]]),
    line([[-1.22, -0.36, 0.26], [1.14, -0.36, 0.26]], 0.06),
    line([[-1.22, -0.36, -0.26], [1.14, -0.36, -0.26]], 0.06),
  ];
  for (const x of [-0.82, 0.78]) for (const z of [-0.4, 0.44]) parts.push(...wheel(x, -0.56, z, 0.29));
  return parts;
}

function rover(): Part[] {
  const parts: Part[] = [
    ...box(-0.05, -0.2, 0, 1.5, 0.28, 0.6),
    line([[-0.5, -0.06, 0], [-0.5, 0.72, 0]], 0.07, 1, 1.5),
    ...box(-0.5, 0.86, 0, 0.5, 0.26, 0.3),
    line([[0.2, -0.06, 0], [0.12, 0.42, 0], [0.72, 0.74, 0]], 0.075, 0.9, 1.6),
    line([[0.72, 0.74, 0], [0.98, 0.84, 0], [1.16, 0.72, 0]], 0.055, 0.8, 1.6),
    line([[0.72, 0.74, 0], [0.9, 0.54, 0], [1.12, 0.52, 0]], 0.055, 0.8, 1.6),
  ];
  for (const x of [-0.62, 0.52]) for (const z of [-0.4, 0.46]) parts.push(...wheel(x, -0.54, z, 0.34));
  return parts;
}

function medal(): Part[] {
  const ribbon = (side: number) => sheet((u, v) => [side * (0.1 + v * 0.5) + (u - 0.5) * 0.3, 0.26 + v * 0.82, side * 0.05], 0.9);
  return [ring(0, -0.42, 0, 0.56, 0.085, 1.5), ball(0, -0.42, 0, 0.32, 0.32, 0.12), line([[-0.16, 0.2, 0], [0.16, 0.2, 0]], 0.06, 1, 1.4), ribbon(-1), ribbon(1)];
}

function figure(): Part[] {
  return [
    ball(0.16, 1.0, 0, 0.15, 0.185, 0.16),
    line([[0.12, 0.84, 0], [0.08, 0.7, 0]], 0.065),
    ball(0.02, 0.5, 0, 0.19, 0.24, 0.25),
    ball(-0.04, 0.2, 0, 0.15, 0.22, 0.2),
    ball(-0.07, -0.02, 0, 0.17, 0.16, 0.2),
    line([[0.06, 0.63, 0.26], [-0.24, 0.36, 0.34], [-0.36, 0.28, 0.35]], 0.075, 0.75),
    line([[-0.36, 0.28, 0.35], [-0.22, 0.05, 0.36], [-0.12, -0.04, 0.34]], 0.056, 0.7),
    line([[0.06, 0.63, -0.26], [0.3, 0.4, -0.34], [0.4, 0.34, -0.34]], 0.075, 0.75),
    line([[0.4, 0.34, -0.34], [0.56, 0.58, -0.3], [0.6, 0.68, -0.28]], 0.056, 0.7),
    line([[-0.02, -0.08, -0.11], [0.3, -0.32, -0.12], [0.42, -0.4, -0.12]], 0.115, 0.72),
    line([[0.42, -0.4, -0.12], [0.3, -0.72, -0.12], [0.24, -0.92, -0.12]], 0.08, 0.6),
    line([[0.22, -0.96, -0.12], [0.42, -0.98, -0.12]], 0.055, 0.8),
    line([[-0.1, -0.08, 0.11], [-0.26, -0.42, 0.12], [-0.32, -0.56, 0.12]], 0.115, 0.72),
    line([[-0.32, -0.56, 0.12], [-0.68, -0.72, 0.12], [-0.86, -0.78, 0.12]], 0.08, 0.6),
    line([[-0.89, -0.78, 0.12], [-0.95, -0.98, 0.12]], 0.052, 0.8),
  ];
}

function boat(): Part[] {
  const beam = (t: number) => 0.36 * Math.sin(Math.min(1, (1 - t) * 1.25 + 0.06) * Math.PI * 0.5) * (0.72 + 0.28 * Math.sin(Math.min(1, t * 2.2 + 0.3) * Math.PI * 0.5));
  const deck = (t: number) => -0.34 + 0.12 * (t - 0.4) ** 2 * 2.4;
  const depth = (t: number) => 0.3 * Math.sin(Math.min(1, 0.2 + t * 1.2) * Math.PI * 0.5) * (1 - t ** 3 * 0.9);
  const hull = (u: number, v: number): Point => {
    const swing = (v - 0.5) * Math.PI;
    return [-1.05 + u * 2.2 + Math.abs(Math.sin(swing)) * u * 0.06, deck(u) - Math.cos(swing) * depth(u), Math.sin(swing) * beam(u)];
  };
  const sail = (foot: number, tack: number, head: number, base: number, belly: number) => (u: number, v: number): Point => {
    const up = 1 - Math.sqrt(1 - v);
    const reach = (1 - up) * u;
    return [tack + (foot - tack) * reach, base + (head - base) * up, belly * Math.sin(u * Math.PI) * (1 - up) * 0.9];
  };
  return [
    sheet(hull, 2.5),
    curve((t) => [-1.05 + t * 2.26, deck(t), beam(t)], 0.026, 1.4),
    curve((t) => [-1.05 + t * 2.26, deck(t), -beam(t)], 0.026, 1.4),
    line([[0.12, -0.32, 0], [0.12, 1.3, 0]], 0.03, 0.7, 1.6),
    line([[0.12, -0.12, 0], [-0.92, -0.1, 0.06]], 0.028, 1, 1.5),
    sheet(sail(-0.9, 0.08, 1.24, -0.06, 0.16), 1.15),
    sheet(sail(0.2, 1.06, 1.0, -0.14, 0.14), 0.75),
    sheet((u, v) => [0.06 + (u - 0.5) * (0.42 - v * 0.14) - v * 0.08, -0.6 - v * 0.44, (random() - 0.5) * 0.07], 0.45),
    line([[-0.22, -1.06, 0], [0.24, -1.06, 0]], 0.07, 1, 1.3),
    sheet((u, v) => [-0.9 + (u - 0.5) * 0.14, -0.42 - v * 0.36, (random() - 0.5) * 0.04], 0.12),
  ];
}

function bicycle(): Part[] {
  const rear: Point = [-0.74, -0.42, 0];
  const front: Point = [0.8, -0.42, 0];
  const crank: Point = [-0.1, -0.46, 0];
  const seat: Point = [-0.34, 0.36, 0];
  const head: Point = [0.5, 0.36, 0];
  const low: Point = [0.55, 0.2, 0];
  const parts: Part[] = [
    ring(rear[0], rear[1], 0, 0.5, 0.036, 1.7),
    ring(front[0], front[1], 0, 0.5, 0.036, 1.7),
    ring(crank[0], crank[1], 0.05, 0.13, 0.026, 1.4),
    ball(...rear, 0.06),
    ball(...front, 0.06),
    line([rear, [rear[0] + 0.02, rear[1], 0]], 0.05),
    line([rear, crank], 0.032, 1, 1.7),
    line([rear, seat], 0.03, 1, 1.7),
    line([crank, [seat[0] - 0.05, seat[1] + 0.18, 0]], 0.038, 1, 1.7),
    line([seat, head], 0.038, 1, 1.7),
    line([crank, low], 0.044, 1, 1.7),
    line([[0.47, 0.46, 0], low, [0.62, 0.02, 0], front], 0.034, 1, 1.7),
    line([[-0.56, 0.57, 0], [-0.36, 0.56, 0], [-0.2, 0.54, 0]], 0.05, 0.6, 1.4),
    line([[crank[0], crank[1], 0.07], [crank[0] + 0.13, crank[1] - 0.14, 0.09]], 0.026, 1, 1.4),
    line([[crank[0], crank[1], -0.07], [crank[0] - 0.13, crank[1] + 0.14, -0.09]], 0.026, 1, 1.4),
  ];
  for (const side of [-1, 1]) {
    parts.push(line([[0.46, 0.52, 0], [0.56, 0.54, side * 0.2], [0.7, 0.52, side * 0.22], [0.76, 0.42, side * 0.22], [0.68, 0.32, side * 0.22], [0.58, 0.31, side * 0.22]], 0.03, 1, 1.5));
  }
  return parts;
}

function jar(): Part[] {
  return [
    lathe([[0, -1], [0.36, -1], [0.4, -0.96], [0.46, -0.84], [0.66, -0.46], [0.74, -0.08], [0.7, 0.26], [0.54, 0.52], [0.36, 0.66], [0.31, 0.78], [0.34, 0.9], [0.43, 0.98]]),
    ring3(0, 0.98, 0.43, 0.035),
    ring3(0, 0.3, 0.7, 0.03),
    curve((t) => [-0.34 - Math.sin(t * Math.PI) * 0.42 - t * 0.26, 0.84 - t * 0.5, 0], 0.055, 1.6, 20),
    curve((t) => [0.34 + Math.sin(t * Math.PI) * 0.42 + t * 0.26, 0.84 - t * 0.5, 0], 0.055, 1.6, 20),
  ];
}

function ring3(x: number, y: number, radius: number, tube: number): Part {
  return curve((t) => [x + Math.cos(t * TAU) * radius, y, Math.sin(t * TAU) * radius], tube, 1.5);
}

function globe(): Part[] {
  const radius = 0.9;
  const at = (longitude: number, latitude: number): Point => [
    Math.sin(longitude) * Math.cos(latitude) * radius,
    Math.sin(latitude) * radius,
    Math.cos(longitude) * Math.cos(latitude) * radius,
  ];
  return [
    ring(0, 0, 0, radius, 0.045, 1.4),
    ...[-0.75, 0, 0.75].map((longitude) => curve((t) => at(longitude, (t - 0.5) * Math.PI), 0.035, 1.3)),
    ...[-0.6, 0, 0.6].map((latitude) => curve((t) => at((t - 0.5) * Math.PI, latitude), 0.035, 1.3)),
  ];
}

function database(): Part[] {
  return [-0.66, 0, 0.66].map((y) => lathe([[0, y - 0.25], [0.66, y - 0.25], [0.76, y - 0.19], [0.78, y], [0.76, y + 0.19], [0.66, y + 0.25], [0, y + 0.25]]));
}

function network(): Part[] {
  const layers: Point[][] = [
    [[-0.95, 0.5, 0], [-0.95, -0.5, 0]],
    [[0, 0.82, 0.22], [0, 0, -0.22], [0, -0.82, 0.22]],
    [[0.95, 0.5, 0], [0.95, -0.5, 0]],
  ];
  const parts = layers.flat().map(([x, y, z]) => ball(x, y, z, 0.2));
  layers.slice(1).forEach((layer, i) => layer.forEach((end) => layers[i].forEach((start) => parts.push(line([start, end], 0.034, 1, 1.5)))));
  return parts;
}

function loop(): Part[] {
  return [curve((t) => {
    const a = t * TAU;
    const pinch = 1 + Math.sin(a) ** 2;
    return [(1.3 * Math.cos(a)) / pinch, (1.7 * Math.sin(a) * Math.cos(a)) / pinch, Math.sin(a) * 0.2];
  }, 0.15, 1, 120)];
}

function phone(): Part[] {
  const corner = (t: number): Point => {
    const a = t * TAU;
    const c = Math.cos(a);
    const s = Math.sin(a);
    return [Math.sign(c) * Math.abs(c) ** 0.28 * 0.56, Math.sign(s) * Math.abs(s) ** 0.2 * 1.06, 0];
  };
  return [
    curve(corner, 0.085, 1.3, 120),
    line([[-0.14, 0.86, 0], [0.14, 0.86, 0]], 0.045, 1, 1.4),
    line([[-0.26, 0.4, 0], [0.26, 0.4, 0]], 0.07, 1, 1.2),
    line([[-0.26, 0.1, 0], [0.1, 0.1, 0]], 0.07, 1, 1.2),
    ball(0, -0.48, 0, 0.2, 0.2, 0.1),
  ];
}

function gear(): Part[] {
  const parts = [ring(0, 0, 0, 0.62, 0.17, 1.4)];
  for (let i = 0; i < 8; i++) {
    const c = Math.cos((i / 8) * TAU);
    const s = Math.sin((i / 8) * TAU);
    parts.push(line([[c * 0.74, s * 0.74, 0], [c * 0.95, s * 0.95, 0]], 0.13, 0.85));
  }
  return parts;
}

function trophy(): Part[] {
  return [
    lathe([[0, -1.02], [0.46, -1.02], [0.48, -0.84], [0.3, -0.78], [0.12, -0.62], [0.09, -0.36], [0.2, -0.2], [0.44, 0.02], [0.58, 0.34], [0.64, 0.92]]),
    ring3(0, 0.92, 0.64, 0.045),
    ring3(0, -0.4, 0.12, 0.045),
    curve((t) => [-0.6 - Math.sin(t * Math.PI) * 0.4, 0.74 - t * 0.66 + Math.sin(t * Math.PI) * 0.1, 0], 0.062, 1.5, 24),
    curve((t) => [0.6 + Math.sin(t * Math.PI) * 0.4, 0.74 - t * 0.66 + Math.sin(t * Math.PI) * 0.1, 0], 0.062, 1.5, 24),
  ];
}

function inflated(text: string): Sampler {
  const height = 150;
  const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!pen) return () => [0, 0, 0];
  const face = `900 ${height}px "Marvel Sans", sans-serif`;
  pen.font = face;
  const width = Math.ceil(pen.measureText(text).width) + 20;
  pen.canvas.width = width;
  pen.canvas.height = height + 20;
  pen.font = face;
  pen.textBaseline = 'middle';
  pen.fillText(text, 10, height / 2 + 10);
  const { data } = pen.getImageData(0, 0, width, height + 20);
  const depth = Float32Array.from({ length: width * (height + 20) }, (_, i) => (data[i * 4 + 3] > 128 ? 1e3 : 0));
  const settle = (i: number, around: number[]) => around.forEach((step, n) => (depth[i] = Math.min(depth[i], (depth[i + step] ?? 0) + (n % 2 ? 1.414 : 1))));
  for (let i = 0; i < depth.length; i++) settle(i, [-1, -width - 1, -width, -width + 1]);
  for (let i = depth.length - 1; i >= 0; i--) settle(i, [1, width + 1, width, width - 1]);
  const inside = Array.from(depth.keys()).filter((i) => depth[i] > 0);
  const thickest = inside.reduce((most, i) => Math.max(most, depth[i]), 1);
  const unit = TEXT_WIDTH / width;
  return () => {
    const i = inside[Math.floor(random() * inside.length)];
    const round = Math.sqrt(1 - (1 - depth[i] / thickest) ** 2);
    const side = random() < 0.72 ? 1 : -1;
    return [((i % width) + random() - width / 2) * unit, (height / 2 + 10 - Math.floor(i / width) - random()) * unit, side * round * thickest * unit * 1.15];
  };
}

const TEXT_WIDTH = 2.32;
const SCATTER = 7919;
const BATCH = 1024;

const SHAPES: Record<ShapeName, { parts: () => Part[]; scale: number; facing: number }> = {
  glasses: { parts: glasses, scale: 0.94, facing: -0.3 },
  truck: { parts: truck, scale: 1.0, facing: -0.5 },
  figure: { parts: figure, scale: 0.92, facing: -0.35 },
  boat: { parts: boat, scale: 0.78, facing: -0.4 },
  bicycle: { parts: bicycle, scale: 1.0, facing: -0.35 },
  jar: { parts: jar, scale: 0.94, facing: 0 },
  globe: { parts: globe, scale: 1.05, facing: -0.3 },
  database: { parts: database, scale: 1, facing: 0 },
  network: { parts: network, scale: 0.86, facing: -0.35 },
  loop: { parts: loop, scale: 0.9, facing: -0.2 },
  phone: { parts: phone, scale: 0.98, facing: -0.4 },
  gear: { parts: gear, scale: 1.02, facing: -0.35 },
  trophy: { parts: trophy, scale: 1.02, facing: -0.2 },
  rover: { parts: rover, scale: 1, facing: -0.35 },
  medal: { parts: medal, scale: 1, facing: -0.3 },
};

export interface Shape {
  points: Float32Array;
  facing: number;
}

const isKnown = (name: string): name is ShapeName => name in SHAPES;

export function* mould(name: string, count: number): Generator<undefined, Shape> {
  const { parts, scale, facing } = isKnown(name) ? SHAPES[name] : { parts: () => [{ weight: 1, sample: inflated(name) }], scale: 1, facing: 0.12 };
  const all = parts();
  const total = all.reduce((sum, part) => sum + part.weight, 0);
  const points = new Float32Array(count * 4);
  let made = 0;
  const pour = (part: Part) => {
    const at = ((made * SCATTER) % count) * 4;
    const [x, y, z] = part.sample();
    points[at] = x * scale;
    points[at + 1] = y * scale;
    points[at + 2] = z * scale;
    made += 1;
  };
  yield;
  for (const part of all) {
    const end = Math.min(count, made + Math.round((part.weight / total) * count));
    while (made < end) {
      pour(part);
      if (made % BATCH === 0) yield;
    }
  }
  while (made < count) pour(all[0]);
  return { points, facing };
}
