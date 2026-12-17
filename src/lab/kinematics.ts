import { Euler, MathUtils, Matrix4, Quaternion, Vector3 } from 'three';

export const ARM = { offset: 0.09, height: 0.64, upper: 0.98, fore: 0.94, tip: 0.394 };

export interface Joints {
  yaw: number;
  lift: number;
  bend: number;
  roll: number;
  pitch: number;
  twist: number;
}

const X = new Vector3(1, 0, 0);
const UP = new Vector3(0, 1, 0);
const wrist = new Vector3();
const side = new Vector3();
const over = new Vector3();
const ahead = new Vector3();
const facing = new Matrix4();
const wanted = new Quaternion();
const carried = new Quaternion();
const hinged = new Quaternion();
const bent = new Euler();
const left = new Quaternion();

function nearest(angle: number, reference: number): number {
  return reference + MathUtils.euclideanModulo(angle - reference + Math.PI, Math.PI * 2) - Math.PI;
}

function orient(direction: Vector3, across: Vector3): Quaternion {
  ahead.copy(direction).normalize();
  side.copy(across).addScaledVector(ahead, -across.dot(ahead));
  if (side.lengthSq() < 1e-6) side.copy(UP).cross(ahead);
  side.normalize();
  over.crossVectors(side, ahead);
  return wanted.setFromRotationMatrix(facing.makeBasis(ahead, over, side));
}

export function solve(tip: Vector3, direction: Vector3, across: Vector3, last: Joints, out: Joints): Joints {
  orient(direction, across);
  wrist.copy(tip).addScaledVector(ahead, -ARM.tip);

  const yaw = nearest(Math.atan2(-wrist.z, wrist.x), last.yaw);
  const reach = Math.hypot(wrist.x, wrist.z) - ARM.offset;
  const rise = wrist.y - ARM.height;
  const longest = ARM.upper + ARM.fore - 0.012;
  const span = Math.min(Math.hypot(reach, rise), longest);
  const cosine = (span * span - ARM.upper ** 2 - ARM.fore ** 2) / (2 * ARM.upper * ARM.fore);
  const fold = Math.acos(MathUtils.clamp(cosine, -0.86, 0.9999));
  const shoulder = Math.atan2(rise, reach) + Math.atan2(ARM.fore * Math.sin(fold), ARM.upper + ARM.fore * Math.cos(fold));
  const lift = Math.PI / 2 - shoulder;
  const bend = fold - Math.PI / 2;

  carried.setFromEuler(bent.set(0, yaw, -(lift + bend), 'YXZ'));
  wanted.premultiply(carried.invert());
  ahead.copy(X).applyQuaternion(wanted);

  let pitch = Math.acos(MathUtils.clamp(ahead.x, -1, 1));
  let roll = last.roll;
  if (Math.sin(pitch) > 0.03) {
    roll = nearest(Math.atan2(-ahead.z, -ahead.y), last.roll);
    if (Math.abs(roll - last.roll) > Math.PI / 2) {
      roll = nearest(roll + Math.PI, last.roll);
      pitch = -pitch;
    }
  }
  hinged.setFromEuler(bent.set(roll, 0, -pitch, 'XYZ'));
  left.copy(hinged).invert().multiply(wanted);
  const twist = nearest(2 * Math.atan2(left.x, left.w), last.twist);

  out.yaw = yaw;
  out.lift = lift;
  out.bend = bend;
  out.roll = roll;
  out.pitch = pitch;
  out.twist = twist;
  return out;
}
