import { Box3, MathUtils, PerspectiveCamera, Vector3, type DirectionalLight, type Object3D } from 'three';
import { STAGE, WALL } from './layout';

const DISTANCE = 9.3;
const TO_WALL = DISTANCE + WALL;
const LETTER_DEPTH = 0.03;

export interface Centre {
  x: number;
  y: number;
  z: number;
  scale: number;
}

interface Framing {
  x: number;
  eye: number;
  halfWidth: number;
  minHalfHeight: number;
  letterScale: number;
  lines: [number, number];
  window: [number, number];
  pool: [number, number, number];
}

const WIDE: Framing = { x: 0, eye: 1.3, halfWidth: 3.2, minHalfHeight: 1.7, letterScale: 1, lines: [2.1, 1.03], window: [0, 1.7], pool: [1.12, 1.42, 0.94] };
const TALL: Framing = { x: 1.36, eye: 0.75, halfWidth: 1.62, minHalfHeight: 3.3, letterScale: 0.59, lines: [3.12, 2.47], window: [1.25, 2.45], pool: [1.36, 2.2, 0.82] };

export class View {
  readonly camera = new PerspectiveCamera(20, 1, 1, 40);
  pan = 0;
  private framing = WIDE;
  private halfHeight = 1;
  private readonly words: { node: Object3D; scale: Vector3; left: number }[];
  private readonly sun: DirectionalLight;
  private readonly sunOffset: Vector3;
  private width = 1;
  private height = 1;
  private readonly point = new Vector3();

  constructor(words: Object3D[], sun: DirectionalLight) {
    this.sun = sun;
    this.sunOffset = sun.position.clone().sub(sun.target.position);
    this.words = words.map((node) => {
      node.position.set(0, 0, 0);
      node.updateWorldMatrix(true, true);
      return { node, scale: node.scale.clone(), left: new Box3().setFromObject(node).min.x };
    });
  }

  resize(width: number, height: number, margin: number): void {
    this.width = width;
    this.height = height;
    const aspect = width / height;
    this.framing = aspect < 0.95 ? TALL : WIDE;
    const { halfWidth, minHalfHeight, letterScale, lines, x } = this.framing;
    const halfHeight = this.halfHeight = Math.max(halfWidth / aspect, minHalfHeight);
    this.camera.aspect = aspect;
    this.camera.fov = MathUtils.radToDeg(Math.atan(halfHeight / TO_WALL)) * 2;
    this.camera.updateProjectionMatrix();
    this.look(0, 0);
    const shown = halfHeight * aspect;
    const edge = x - shown + (margin / width) * 2 * shown;
    this.words.forEach(({ node, scale, left }, i) => {
      node.scale.copy(scale).multiplyScalar(letterScale);
      node.position.set(edge - left * letterScale, lines[i], -WALL + LETTER_DEPTH);
    });
  }

  pool(depth: number, flipped: boolean): Centre {
    const { x: middle, pool: [x, y, scale] } = this.framing;
    return { x: (flipped ? 2 * middle - x - (x - middle) * 0.2 : x) + this.pan, y, z: depth, scale };
  }

  span(depth: number): number {
    return (2 * this.halfHeight * (DISTANCE - depth)) / TO_WALL;
  }

  atHome(x: number, y: number, z: number): { x: number; y: number } {
    const { pan } = this;
    this.pan = 0;
    this.look(0, 0);
    const place = this.screen(x, y, z);
    this.pan = pan;
    this.look(0, 0);
    return place;
  }

  look(x: number, y: number): void {
    const { pan, sun, framing } = this;
    const middle = framing.x + pan;
    this.camera.position.set(middle + x * 0.16, framing.eye - y * 0.07, DISTANCE);
    this.camera.lookAt(middle + x * 0.02, framing.eye, -WALL);
    this.camera.updateMatrixWorld();
    sun.target.position.set(framing.window[0] + pan, framing.window[1], -WALL);
    sun.position.copy(sun.target.position).add(this.sunOffset);
    sun.target.updateMatrixWorld();
  }

  focus(x: number, y: number, depth: number, out: Vector3): Vector3 {
    out.set(x, y, 0.5).unproject(this.camera).sub(this.camera.position);
    const stretch = (depth - this.camera.position.z) / out.z;
    return out.multiplyScalar(stretch).add(this.camera.position);
  }

  ground(x: number, y: number, level: number, out: Vector3): Vector3 | null {
    out.set(x, y, 0.5).unproject(this.camera).sub(this.camera.position);
    if (out.y >= 0) return null;
    out.multiplyScalar((level - this.camera.position.y) / out.y).add(this.camera.position);
    return out.z > -WALL && out.z < 3 ? out : null;
  }

  overPart(x: number, y: number): boolean {
    const low = this.screen(STAGE.x - 0.3, STAGE.top - 0.05, STAGE.z + 0.2);
    const high = this.screen(STAGE.x + 0.3, STAGE.top + 0.72, STAGE.z);
    return x > low.x && x < high.x && y < low.y && y > high.y;
  }

  screen(x: number, y: number, z: number): { x: number; y: number } {
    this.point.set(x, y, z).project(this.camera);
    return { x: ((this.point.x + 1) / 2) * this.width, y: ((1 - this.point.y) / 2) * this.height };
  }
}
