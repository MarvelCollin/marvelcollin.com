export class Follow {
  value: number;
  speed = 0;
  private readonly time: number;

  constructor(value: number, time: number) {
    this.value = value;
    this.time = time;
  }

  step(target: number, dt: number, time = this.time): number {
    const omega = 2 / time;
    const x = omega * dt;
    const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const change = this.value - target;
    const carry = (this.speed + omega * change) * dt;
    this.speed = (this.speed - omega * carry) * decay;
    this.value = target + (change + carry) * decay;
    return this.value;
  }

  jump(value: number): void {
    this.value = value;
    this.speed = 0;
  }
}

export class Wobble {
  value = 0;
  private speed = 0;
  private readonly stiffness: number;
  private readonly damping: number;

  constructor(stiffness: number, damping: number) {
    this.stiffness = stiffness;
    this.damping = damping;
  }

  hold(value: number): void {
    this.value = value;
    this.speed = 0;
  }

  step(dt: number): number {
    const slices = Math.ceil(dt / 0.004);
    const slice = dt / slices;
    for (let i = 0; i < slices; i++) {
      this.speed += (-this.stiffness * this.value - this.damping * this.speed) * slice;
      this.value += this.speed * slice;
    }
    return this.value;
  }
}
