import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Points, ShaderMaterial, Vector3, type DirectionalLight, type PerspectiveCamera } from 'three';
import { WINDOW } from './daylight';
import { Follow } from './spring';

const BOX = { width: 7.4, height: 3.7, depth: 4.6, back: -1.6 };

const VERTEX = /* glsl */ `
uniform mat4 sun;
uniform float clock;
uniform float scale;
uniform float eye;
uniform vec3 hand;
uniform float stir;
attribute vec4 seed;
varying float vLight;
${WINDOW}
void main() {
	vec3 drift = vec3( 0.011 + seed.w * 0.012, -0.006 - seed.w * 0.008, 0.004 ) * clock;
	vec3 at = fract( position + drift - vec3( eye / ${BOX.width.toFixed(2)}, 0.0, 0.0 ) );
	vec3 rim = smoothstep( vec3( 0.0 ), vec3( 0.08 ), at ) * smoothstep( vec3( 1.0 ), vec3( 0.92 ), at );
	vec3 place = vec3( eye + ( at.x - 0.5 ) * ${BOX.width.toFixed(2)}, at.y * ${BOX.height.toFixed(2)}, ${BOX.back.toFixed(2)} + at.z * ${BOX.depth.toFixed(2)} );
	place += vec3( sin( clock * 0.5 + seed.x * 40.0 ), cos( clock * 0.4 + seed.y * 40.0 ), sin( clock * 0.3 + seed.z * 40.0 ) ) * 0.06;
	vec2 off = place.xy - hand.xy;
	float near = exp( - dot( off, off ) * 3.0 ) * stir;
	place.xy += ( normalize( off + 0.0001 ) + vec2( - off.y, off.x ) * 2.0 ) * near * 0.4;
	vec4 lit = sun * vec4( place, 1.0 );
	vLight = windowLight( lit.xyz ) * rim.x * rim.y * rim.z * ( 0.35 + seed.x * 0.65 ) * ( 0.6 + 0.4 * sin( clock * ( 0.6 + seed.y ) + seed.z * 40.0 ) );
	gl_Position = projectionMatrix * viewMatrix * vec4( place, 1.0 );
	gl_PointSize = max( 1.4, ( 0.0045 + seed.w * seed.w * 0.009 ) * scale * projectionMatrix[1][1] / gl_Position.w );
}
`;

const FRAGMENT = /* glsl */ `
uniform vec3 colour;
varying float vLight;
void main() {
	vec2 at = gl_PointCoord * 2.0 - 1.0;
	float s = dot( at, at );
	if ( s > 1.0 || vLight < 0.02 ) discard;
	gl_FragColor = vec4( colour * vLight * ( 1.0 - s ), 1.0 );
}
`;

export class Dust {
  readonly motes: Points<BufferGeometry, ShaderMaterial>;
  private readonly push = new Follow(0, 0.5);

  constructor(count: number, sun: DirectionalLight) {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(Float32Array.from({ length: count * 3 }, Math.random), 3));
    geometry.setAttribute('seed', new BufferAttribute(Float32Array.from({ length: count * 4 }, Math.random), 4));
    this.motes = new Points(geometry, new ShaderMaterial({
      uniforms: { sun: { value: sun.shadow.matrix }, clock: { value: 0 }, scale: { value: 1 }, eye: { value: 0 }, hand: { value: new Vector3() }, stir: { value: 0 }, colour: { value: new Color('#fff1cf') } },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
    }));
    this.motes.frustumCulled = false;
  }

  resize(height: number): void {
    this.motes.material.uniforms.scale.value = height;
  }

  step(dt: number, camera: PerspectiveCamera, hand: Vector3, speed: number): void {
    const { clock, eye, hand: at, stir } = this.motes.material.uniforms;
    clock.value += dt;
    eye.value = camera.position.x;
    at.value.copy(hand);
    stir.value = this.push.step(Math.min(1, speed * 0.5), dt);
  }

  dispose(): void {
    this.motes.geometry.dispose();
    this.motes.material.dispose();
  }
}
