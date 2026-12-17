import { HalfFloatType, LinearFilter, NoBlending, ShaderMaterial, Vector2, Vector4, WebGLRenderTarget, type Texture, type WebGLRenderer } from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { SCREEN } from './screen';

export const BASIN = { left: -3.4, low: -0.2, width: 6.8, height: 4.25 };

const CELLS = { x: 256, y: 160 };
const PRESSURE_PASSES = 14;
const FASTEST = 7;

const LAND = /* glsl */ `
const vec2 LOW = vec2( ${BASIN.left.toFixed(2)}, ${BASIN.low.toFixed(2)} );
const vec2 SPAN = vec2( ${BASIN.width.toFixed(2)}, ${BASIN.height.toFixed(2)} );
const vec2 CELL = vec2( ${(1 / CELLS.x).toFixed(8)}, ${(1 / CELLS.y).toFixed(8)} );
varying vec2 vUv;
`;

const CARRY = /* glsl */ `
uniform sampler2D flow;
uniform float dt;
uniform vec4 stroke;
uniform vec2 push;
uniform float force;
${LAND}
void main() {
	vec2 from = vUv - dt * texture2D( flow, vUv ).xy / SPAN;
	vec2 speed = texture2D( flow, from ).xy * exp( - dt * 1.1 );
	vec2 at = LOW + vUv * SPAN;
	vec2 way = stroke.zw - stroke.xy;
	float along = clamp( dot( at - stroke.xy, way ) / max( dot( way, way ), 0.000001 ), 0.0, 1.0 );
	vec2 off = at - stroke.xy - way * along;
	speed = mix( speed, push, force * exp( - dot( off, off ) * 26.0 ) );
	vec2 edge = smoothstep( vec2( 0.0 ), vec2( 0.05 ), min( vUv, 1.0 - vUv ) );
	gl_FragColor = vec4( speed * edge.x * edge.y, 0.0, 1.0 );
}
`;

const SPLIT = /* glsl */ `
uniform sampler2D flow;
${LAND}
void main() {
	float across = texture2D( flow, vUv + vec2( CELL.x, 0.0 ) ).x - texture2D( flow, vUv - vec2( CELL.x, 0.0 ) ).x;
	float up = texture2D( flow, vUv + vec2( 0.0, CELL.y ) ).y - texture2D( flow, vUv - vec2( 0.0, CELL.y ) ).y;
	gl_FragColor = vec4( 0.5 * ( across + up ), 0.0, 0.0, 1.0 );
}
`;

const SQUEEZE = /* glsl */ `
uniform sampler2D pressure;
uniform sampler2D split;
${LAND}
void main() {
	float around = texture2D( pressure, vUv + vec2( CELL.x, 0.0 ) ).x + texture2D( pressure, vUv - vec2( CELL.x, 0.0 ) ).x + texture2D( pressure, vUv + vec2( 0.0, CELL.y ) ).x + texture2D( pressure, vUv - vec2( 0.0, CELL.y ) ).x;
	gl_FragColor = vec4( ( around - texture2D( split, vUv ).x ) * 0.25, 0.0, 0.0, 1.0 );
}
`;

const RELEASE = /* glsl */ `
uniform sampler2D flow;
uniform sampler2D pressure;
${LAND}
void main() {
	vec2 slope = vec2( texture2D( pressure, vUv + vec2( CELL.x, 0.0 ) ).x - texture2D( pressure, vUv - vec2( CELL.x, 0.0 ) ).x, texture2D( pressure, vUv + vec2( 0.0, CELL.y ) ).x - texture2D( pressure, vUv - vec2( 0.0, CELL.y ) ).x );
	gl_FragColor = vec4( texture2D( flow, vUv ).xy - 0.5 * slope, 0.0, 1.0 );
}
`;

export interface Hand {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

const layer = () => new WebGLRenderTarget(CELLS.x, CELLS.y, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });

const pass = (fragmentShader: string, uniforms: ShaderMaterial['uniforms']) => new ShaderMaterial({ vertexShader: SCREEN, fragmentShader, uniforms, blending: NoBlending, depthTest: false, depthWrite: false });

export class Current {
  private flow = layer();
  private nextFlow = layer();
  private pressure = layer();
  private nextPressure = layer();
  private readonly split = layer();
  private readonly carry = pass(CARRY, { flow: { value: null }, dt: { value: 0 }, stroke: { value: new Vector4() }, push: { value: new Vector2() }, force: { value: 0 } });
  private readonly part = pass(SPLIT, { flow: { value: null } });
  private readonly squeeze = pass(SQUEEZE, { pressure: { value: null }, split: { value: this.split.texture } });
  private readonly release = pass(RELEASE, { flow: { value: null }, pressure: { value: null } });
  private readonly quad = new FullScreenQuad(this.carry);

  get texture(): Texture {
    return this.flow.texture;
  }

  step(renderer: WebGLRenderer, dt: number, hand: Hand | null): void {
    const { carry, part, squeeze, release } = this;
    const { uniforms } = carry;
    uniforms.flow.value = this.flow.texture;
    uniforms.dt.value = dt;
    uniforms.force.value = 0;
    if (hand) {
      const speed = Math.hypot(hand.vx, hand.vy);
      const tame = Math.min(1, FASTEST / Math.max(speed, 0.001));
      uniforms.stroke.value.set(hand.x - hand.vx * dt, hand.y - hand.vy * dt, hand.x, hand.y);
      uniforms.push.value.set(hand.vx * tame, hand.vy * tame);
      uniforms.force.value = Math.min(0.9, speed * 0.8);
    }
    this.run(renderer, carry, this.nextFlow);
    [this.flow, this.nextFlow] = [this.nextFlow, this.flow];
    part.uniforms.flow.value = this.flow.texture;
    this.run(renderer, part, this.split);
    for (let i = 0; i < PRESSURE_PASSES; i++) {
      squeeze.uniforms.pressure.value = this.pressure.texture;
      this.run(renderer, squeeze, this.nextPressure);
      [this.pressure, this.nextPressure] = [this.nextPressure, this.pressure];
    }
    release.uniforms.flow.value = this.flow.texture;
    release.uniforms.pressure.value = this.pressure.texture;
    this.run(renderer, release, this.nextFlow);
    [this.flow, this.nextFlow] = [this.nextFlow, this.flow];
  }

  dispose(): void {
    for (const target of [this.flow, this.nextFlow, this.pressure, this.nextPressure, this.split]) target.dispose();
    for (const material of [this.carry, this.part, this.squeeze, this.release]) material.dispose();
    this.quad.dispose();
  }

  private run(renderer: WebGLRenderer, material: ShaderMaterial, target: WebGLRenderTarget): void {
    this.quad.material = material;
    renderer.setRenderTarget(target);
    this.quad.render(renderer);
  }
}
