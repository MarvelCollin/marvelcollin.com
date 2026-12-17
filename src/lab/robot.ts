import { Object3D, Quaternion, Vector3 } from 'three';
import { ROBOT } from './layout';
import { ARM, solve, type Joints } from './kinematics';
import { Follow } from './spring';

type JointName = keyof Joints | 'left' | 'right';

export interface Reach {
  at: Vector3;
  aim: Vector3;
}

export interface Pace {
  swing: number;
  lift: number;
  aim: number;
}

const OPEN = 0.064;
const CLOSED = 0.0212;
const UP = new Vector3(0, 1, 0);

function wrap(angle: number): number {
  return angle < -Math.PI * 0.75 ? angle + Math.PI * 2 : angle;
}

export class Robot {
  readonly root: Object3D;
  readonly tool: Object3D;
  private readonly nodes: Record<JointName, Object3D>;
  private readonly last: Joints = { yaw: 0, lift: 0, bend: 0, roll: 0, pitch: 1, twist: 0 };
  private readonly next: Joints = { ...this.last };
  private readonly angle = new Follow(0, 0.4);
  private readonly radius = new Follow(1, 0.4);
  private readonly height = new Follow(1, 0.4);
  private readonly aim = [new Follow(0, 0.3), new Follow(-1, 0.3), new Follow(0, 0.3)];
  private readonly roll = new Follow(0, 0.09);
  private readonly twist = new Follow(0, 0.09);
  private readonly fingers = new Follow(CLOSED, 0.11);
  private readonly local = new Vector3();
  private readonly direction = new Vector3();
  private readonly across = new Vector3();
  private readonly tip = new Vector3();

  constructor(model: Object3D) {
    const find = (name: string): Object3D => {
      const node = model.getObjectByName(name);
      if (!node) throw new Error(`Robot part missing: ${name}`);
      return node;
    };
    this.root = find('robot');
    this.root.position.set(ROBOT.x, 0, ROBOT.z);
    this.root.rotation.y = Math.PI;
    this.nodes = {
      yaw: find('yaw'),
      lift: find('lift'),
      bend: find('bend'),
      roll: find('roll'),
      pitch: find('pitch'),
      twist: find('twist'),
      left: find('left'),
      right: find('right'),
    };
    this.tool = this.nodes.twist;
  }

  get closed(): boolean {
    return this.fingers.value < CLOSED + 0.002;
  }

  toTip(target: Vector3): Vector3 {
    return this.tool.localToWorld(target.set(ARM.tip, 0, 0));
  }

  jump(reach: Reach): void {
    const { angle, radius, height } = this.cylinder(reach.at);
    this.angle.jump(angle);
    this.radius.jump(radius);
    this.height.jump(height);
    this.direction.copy(reach.aim).normalize();
    this.aim.forEach((axis, i) => axis.jump(this.direction.getComponent(i)));
    this.resolve();
    this.roll.jump(this.next.roll);
    this.twist.jump(this.next.twist);
    this.pose();
  }

  step(reach: Reach, open: boolean, pace: Pace, dt: number): void {
    const { angle, radius, height } = this.cylinder(reach.at);
    this.angle.step(angle, dt, pace.swing);
    this.radius.step(radius, dt, pace.swing);
    this.height.step(height, dt, pace.lift);
    this.direction.copy(reach.aim).normalize();
    this.aim.forEach((axis, i) => axis.step(this.direction.getComponent(i), dt, pace.aim));
    this.fingers.step(open ? OPEN : CLOSED, dt);
    this.resolve();
    this.roll.step(this.next.roll, dt);
    this.twist.step(this.next.twist, dt);
    this.pose();
  }

  private cylinder(world: Vector3): { angle: number; radius: number; height: number } {
    const x = ROBOT.x - world.x;
    const z = ROBOT.z - world.z;
    return { angle: wrap(Math.atan2(-z, x)), radius: Math.hypot(x, z), height: world.y };
  }

  private resolve(): void {
    const angle = this.angle.value;
    this.tip.set(Math.cos(angle) * this.radius.value, this.height.value, -Math.sin(angle) * this.radius.value);
    this.direction.set(-this.aim[0].value, this.aim[1].value, -this.aim[2].value).normalize();
    this.local.set(Math.cos(angle), 0, -Math.sin(angle)).multiplyScalar(0.6);
    this.local.x += this.direction.x;
    this.local.z += this.direction.z;
    this.across.crossVectors(this.local, UP);
    solve(this.tip, this.direction, this.across, this.last, this.next);
    Object.assign(this.last, this.next);
  }

  private pose(): void {
    const { nodes, next } = this;
    nodes.yaw.rotation.y = next.yaw;
    nodes.lift.rotation.z = -next.lift;
    nodes.bend.rotation.z = -next.bend;
    nodes.roll.rotation.x = this.roll.value;
    nodes.pitch.rotation.z = -next.pitch;
    nodes.twist.rotation.x = this.twist.value;
    nodes.left.position.z = -this.fingers.value;
    nodes.right.position.z = this.fingers.value;
    this.root.updateMatrixWorld(true);
  }
}

const QUARTER = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2);
const held = new Vector3();

export function hang(part: Object3D, robot: Robot, drop: number): void {
  robot.tool.getWorldQuaternion(part.quaternion).multiply(QUARTER);
  held.set(0, 1, 0).applyQuaternion(part.quaternion);
  robot.toTip(part.position).addScaledVector(held, -drop);
}
