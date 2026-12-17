import { BufferAttribute, BufferGeometry, CubicBezierCurve3, DynamicDrawUsage, Mesh, type Material, type Object3D, Vector3 } from 'three';

const RINGS = 28;
const SIDES = 10;

export class Hose {
  readonly mesh: Mesh;
  private readonly curve = new CubicBezierCurve3(new Vector3(), new Vector3(), new Vector3(), new Vector3());
  private readonly position: BufferAttribute;
  private readonly normal: BufferAttribute;
  private readonly start: Object3D;
  private readonly end: Object3D;
  private readonly radius: number;
  private readonly shift: number;

  constructor(start: Object3D, end: Object3D, material: Material, radius: number, shift: number) {
    this.start = start;
    this.end = end;
    this.radius = radius;
    this.shift = shift;
    const count = (RINGS + 1) * SIDES;
    this.position = new BufferAttribute(new Float32Array(count * 3), 3).setUsage(DynamicDrawUsage);
    this.normal = new BufferAttribute(new Float32Array(count * 3), 3).setUsage(DynamicDrawUsage);
    const index: number[] = [];
    for (let ring = 0; ring < RINGS; ring++) {
      for (let side = 0; side < SIDES; side++) {
        const next = (side + 1) % SIDES;
        const a = ring * SIDES + side;
        const b = ring * SIDES + next;
        index.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', this.position);
    geometry.setAttribute('normal', this.normal);
    geometry.setIndex(index);
    this.mesh = new Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
  }

  update(): void {
    const { v0, v1, v2, v3 } = this.curve;
    this.start.localToWorld(v0.set(0, 0, this.shift));
    this.start.localToWorld(v1.set(-0.05, 0.22, this.shift));
    this.end.localToWorld(v3.set(0, 0, this.shift));
    this.end.localToWorld(v2.set(-0.24, 0.06, this.shift));
    const point = new Vector3();
    const tangent = new Vector3();
    const across = new Vector3(0, 0, 1).transformDirection(this.end.matrixWorld);
    const over = new Vector3();
    const side = new Vector3();
    for (let ring = 0; ring <= RINGS; ring++) {
      this.curve.getPoint(ring / RINGS, point);
      this.curve.getTangent(ring / RINGS, tangent);
      over.crossVectors(tangent, across).normalize();
      side.crossVectors(over, tangent).normalize();
      for (let i = 0; i < SIDES; i++) {
        const angle = (i / SIDES) * Math.PI * 2;
        const x = over.x * Math.cos(angle) + side.x * Math.sin(angle);
        const y = over.y * Math.cos(angle) + side.y * Math.sin(angle);
        const z = over.z * Math.cos(angle) + side.z * Math.sin(angle);
        const at = ring * SIDES + i;
        this.normal.setXYZ(at, x, y, z);
        this.position.setXYZ(at, point.x + x * this.radius, point.y + y * this.radius, point.z + z * this.radius);
      }
    }
    this.position.needsUpdate = this.normal.needsUpdate = true;
  }
}
