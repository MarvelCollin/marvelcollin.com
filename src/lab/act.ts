import { Vector3, type Mesh, type Object3D } from 'three';
import { SPRING, STAGE } from './layout';
import { hang, type Pace, type Reach, type Robot } from './robot';
import { Follow, Wobble } from './spring';

type Mode = 'deliver' | 'place' | 'release' | 'watch' | 'press';

const TRAVEL = SPRING.free - SPRING.pressed;
const STEM = SPRING.base + SPRING.free + SPRING.grip;
const CLEAR = 0.2;
const DOWN = new Vector3(0, -1, 0);
const ENTRANCE: Reach = { at: new Vector3(3.02, 1.62, 0.98), aim: new Vector3(0.35, -1, 0.05) };
const HOME = new Vector3(0.98, 1.56, 0.72);
const PACE: Record<Mode, Pace> = {
  deliver: { swing: 0.62, lift: 0.5, aim: 0.42 },
  place: { swing: 0.3, lift: 0.3, aim: 0.2 },
  release: { swing: 0.3, lift: 0.3, aim: 0.3 },
  watch: { swing: 0.42, lift: 0.36, aim: 0.26 },
  press: { swing: 0.2, lift: 0.17, aim: 0.14 },
};

export class Act {
  mode: Mode = 'deliver';
  turn = 0;
  still = false;
  onStrike: (force: number) => void = () => undefined;
  private spin = 0;
  private clock = 0;
  private since = 0;
  private compress = 0;
  private gripped = false;
  private readonly squeeze = new Follow(0, 0.2);
  private readonly bounce = new Wobble(1500, 6.5);
  private readonly reach: Reach = { at: new Vector3(), aim: new Vector3() };
  private readonly robot: Robot;
  private readonly part: Object3D;
  private readonly head: Object3D;
  private readonly coil: Mesh;
  private readonly table: Object3D;
  private readonly tip = new Vector3();
  private readonly gaze = new Vector3();
  private readonly headRest: number;

  constructor(model: Object3D, robot: Robot) {
    const find = (name: string): Object3D => {
      const node = model.getObjectByName(name);
      if (!node) throw new Error(`Stage part missing: ${name}`);
      return node;
    };
    this.robot = robot;
    this.part = find('part');
    this.head = find('head');
    this.coil = find('coil') as Mesh;
    this.table = find('turntable');
    this.headRest = this.head.position.y;
    model.add(this.part);
    robot.jump(ENTRANCE);
    hang(this.part, robot, STEM);
  }

  get force(): number {
    return Math.max(0, this.compress) * TRAVEL * SPRING.rate;
  }

  settle(): void {
    this.drop();
    this.mode = 'watch';
    this.robot.jump({ at: HOME, aim: new Vector3(-0.25, -0.75, 0.6) });
    for (let i = 0; i < 90; i++) this.step(1 / 30, false, null);
  }

  nudge(amount: number): void {
    this.spin += amount;
  }

  step(dt: number, pressing: boolean, focus: Vector3 | null): void {
    this.clock += dt;
    this.since += dt;
    const open = this.direct(pressing, focus);
    this.robot.step(this.reach, open, PACE[this.mode], dt);
    this.deform(dt);
    this.spin *= Math.exp(-dt * 2.6);
    this.turn += this.spin * dt;
    this.table.rotation.y = this.turn;
    if (this.part.parent !== this.table) hang(this.part, this.robot, STEM);
  }

  private enter(mode: Mode): void {
    this.mode = mode;
    this.since = 0;
  }

  private drop(): void {
    this.table.attach(this.part);
    this.part.position.set(0, STAGE.top, 0);
    this.part.rotation.set(0, this.part.rotation.y, 0);
  }

  private direct(pressing: boolean, focus: Vector3 | null): boolean {
    const { at, aim } = this.reach;
    this.robot.toTip(this.tip);
    const away = Math.hypot(this.tip.x - STAGE.x, this.tip.z - STAGE.z);
    const seat = STAGE.top + STEM;

    if (this.mode === 'deliver') {
      if (this.clock < 0.6) {
        at.copy(ENTRANCE.at);
        aim.copy(ENTRANCE.aim);
        return false;
      }
      at.set(STAGE.x, seat + 0.3, STAGE.z);
      aim.copy(DOWN);
      if (away < 0.07) this.enter('place');
      return false;
    }

    if (this.mode === 'place') {
      at.set(STAGE.x, seat, STAGE.z);
      aim.copy(DOWN);
      if (this.tip.y < seat + 0.004 && away < 0.006) {
        this.drop();
        this.bounce.hold(0.1);
        this.onStrike(0.0035);
        this.enter('release');
      }
      return false;
    }

    if (this.mode === 'release') {
      at.set(STAGE.x, this.since < 0.16 ? seat : seat + CLEAR + 0.12, STAGE.z);
      aim.copy(DOWN);
      if (this.tip.y > seat + CLEAR) this.enter('watch');
      return true;
    }

    if (pressing && this.mode !== 'press') this.enter('press');
    if (!pressing && this.mode === 'press') {
      this.letGo();
      this.enter('release');
      return true;
    }

    if (this.mode === 'press') {
      const ready = away < 0.018;
      const depth = this.gripped ? TRAVEL * this.squeeze.value : 0;
      at.set(STAGE.x, ready || this.gripped ? seat - depth : seat + Math.max(CLEAR * 0.6, Math.min(away, 0.45)), STAGE.z);
      aim.copy(DOWN);
      const low = ready && this.tip.y < seat + 0.006;
      if (low && this.robot.closed) this.gripped = true;
      return !(low || this.gripped);
    }

    this.watch(focus);
    return this.still || Math.sin(this.clock * 0.9) > -0.82;
  }

  private watch(focus: Vector3 | null): void {
    const { at, aim } = this.reach;
    const { gaze } = this;
    const clock = this.still ? 0 : this.clock;
    if (focus) gaze.copy(focus);
    else gaze.set(0.2 + Math.sin(clock * 0.43) * 1.9, 1.15 + Math.sin(clock * 0.61 + 1) * 0.6, 2.6);
    at.copy(HOME);
    at.x += (gaze.x - HOME.x) * 0.2 + Math.sin(clock * 0.8) * 0.014;
    at.y += (gaze.y - HOME.y) * 0.26 + Math.sin(clock * 1.1) * 0.016;
    at.y = Math.max(at.y, 1.2);
    aim.copy(gaze).sub(this.tip).normalize();
    aim.y -= 0.12;
  }

  private letGo(): void {
    if (this.gripped) {
      this.bounce.hold(this.compress);
      this.onStrike(this.compress * 0.006);
    }
    this.gripped = false;
    this.squeeze.jump(0);
  }

  private deform(dt: number): void {
    if (this.gripped) {
      this.squeeze.step(1, dt, 0.5);
      this.robot.toTip(this.tip);
      this.compress = Math.max(0, (STAGE.top + STEM - this.tip.y) / TRAVEL);
      this.bounce.hold(this.compress);
    } else {
      this.compress = this.bounce.step(dt);
    }
    if (this.coil.morphTargetInfluences) this.coil.morphTargetInfluences[0] = this.compress;
    this.head.position.y = this.headRest - this.compress * TRAVEL;
  }
}
