import { AddEquation, BufferAttribute, BufferGeometry, CustomBlending, DynamicDrawUsage, HalfFloatType, LinearFilter, NoBlending, OneFactor, OrthographicCamera, Points, ShaderMaterial, Vector2, WebGLRenderTarget, type Texture, type WebGLRenderer } from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { ROBOT, STAGE } from './layout';

export const POOL = { level: 0.04, left: -5, back: -1.7, width: 20, depth: 5 };

const CELLS = { x: 1024, y: 256 };
const CELL = POOL.width / CELLS.x;
const RATE = 1 / 75;
const LIMIT = 160;
const SHORE = -1.4;

export const POOL_GLSL = /* glsl */ `
vec2 poolUv( vec2 ground ) {
	return ( ground - vec2( ${POOL.left.toFixed(2)}, ${POOL.back.toFixed(2)} ) ) / vec2( ${POOL.width.toFixed(2)}, ${POOL.depth.toFixed(2)} );
}
`;

const FLAT_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
	vUv = uv;
	gl_Position = vec4( position.xy, 0.0, 1.0 );
}
`;

const SPREAD = /* glsl */ `
uniform sampler2D past;
varying vec2 vUv;
const vec2 STEP = vec2( ${(1 / CELLS.x).toFixed(8)}, ${(1 / CELLS.y).toFixed(8)} );

bool solid( vec2 at ) {
	vec2 ground = at * vec2( ${POOL.width.toFixed(2)}, ${POOL.depth.toFixed(2)} ) + vec2( ${POOL.left.toFixed(2)}, ${POOL.back.toFixed(2)} );
	return ground.y < ${SHORE.toFixed(2)} || distance( ground, vec2( ${STAGE.x.toFixed(2)}, ${STAGE.z.toFixed(2)} ) ) < ${STAGE.radius.toFixed(2)} || distance( ground, vec2( ${ROBOT.x.toFixed(2)}, ${ROBOT.z.toFixed(2)} ) ) < ${ROBOT.radius.toFixed(2)};
}

vec2 near( vec2 at, vec2 own ) {
	return solid( at ) ? own : texture2D( past, at ).rg;
}

void main() {
	if ( solid( vUv ) ) {
		gl_FragColor = vec4( 0.0 );
		return;
	}
	vec2 now = texture2D( past, vUv ).rg;
	vec2 mean = 0.25 * ( near( vUv + vec2( STEP.x, 0.0 ), now ) + near( vUv - vec2( STEP.x, 0.0 ), now ) + near( vUv + vec2( 0.0, STEP.y ), now ) + near( vUv - vec2( 0.0, STEP.y ), now ) );
	float speed = mix( now.r - now.g, mean.r - mean.g, 0.16 );
	float next = now.r + speed + ( mean.r - now.r ) * 1.5;
	vec2 edge = smoothstep( vec2( 0.0 ), vec2( 0.025, 0.08 ), vec2( min( vUv.x, 1.0 - vUv.x ), 1.0 - vUv.y ) );
	gl_FragColor = vec4( clamp( next * 0.991 * edge.x * edge.y, -0.12, 0.12 ), now.r * edge.x * edge.y, 0.0, 1.0 );
}
`;

const DROP_VERTEX = /* glsl */ `
attribute vec4 drop;
varying float vForce;
${POOL_GLSL}
void main() {
	vForce = drop.w;
	gl_Position = vec4( poolUv( drop.xy ) * 2.0 - 1.0, 0.0, 1.0 );
	gl_PointSize = max( 3.0, drop.z * ${(2 / CELL).toFixed(3)} );
}
`;

const DROP_FRAGMENT = /* glsl */ `
varying float vForce;
void main() {
	vec2 at = gl_PointCoord * 2.0 - 1.0;
	float s = dot( at, at );
	if ( s > 1.0 ) discard;
	float shape = ( 1.0 - s ) * ( 1.0 - s ) * ( 1.0 - 4.0 * s );
	gl_FragColor = vec4( -vForce * shape, 0.0, 0.0, 0.0 );
}
`;

function pool(): WebGLRenderTarget {
  return new WebGLRenderTarget(CELLS.x, CELLS.y, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });
}

export class Waves {
  readonly height: { value: Texture };
  readonly cell = new Vector2(1 / CELLS.x, 1 / CELLS.y);
  private now = pool();
  private next = pool();
  private readonly drops = new Float32Array(LIMIT * 4);
  private count = 0;
  private spare = 0;
  private readonly spread = new ShaderMaterial({ uniforms: { past: { value: null } }, vertexShader: FLAT_VERTEX, fragmentShader: SPREAD, blending: NoBlending, depthTest: false, depthWrite: false });
  private readonly quad = new FullScreenQuad(this.spread);
  private readonly splats: Points<BufferGeometry, ShaderMaterial>;
  private readonly camera = new OrthographicCamera();

  constructor() {
    this.height = { value: this.now.texture };
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(LIMIT * 3), 3));
    geometry.setAttribute('drop', new BufferAttribute(this.drops, 4).setUsage(DynamicDrawUsage));
    this.splats = new Points(geometry, new ShaderMaterial({ vertexShader: DROP_VERTEX, fragmentShader: DROP_FRAGMENT, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, depthTest: false, depthWrite: false }));
    this.splats.frustumCulled = false;
  }

  touch(x: number, z: number, radius: number, force: number): void {
    if (this.count >= LIMIT) return;
    this.drops.set([x, z, radius, force], this.count * 4);
    this.count += 1;
  }

  ring(x: number, z: number, radius: number, force: number): void {
    for (let i = 0; i < 40; i++) {
      const angle = (i / 40) * Math.PI * 2;
      this.touch(x + Math.cos(angle) * radius, z + Math.sin(angle) * radius, 0.12, force);
    }
  }

  step(renderer: WebGLRenderer, dt: number, rain: Points | null): void {
    const { autoClear } = renderer;
    renderer.autoClear = false;
    if (rain) {
      renderer.setRenderTarget(this.now);
      renderer.render(rain, this.camera);
    }
    if (this.count) {
      this.splats.geometry.setDrawRange(0, this.count);
      this.splats.geometry.getAttribute('drop').needsUpdate = true;
      renderer.setRenderTarget(this.now);
      renderer.render(this.splats, this.camera);
      this.count = 0;
    }
    this.spare = Math.min(this.spare + dt, RATE * 4);
    while (this.spare >= RATE) {
      this.spare -= RATE;
      this.spread.uniforms.past.value = this.now.texture;
      renderer.setRenderTarget(this.next);
      this.quad.render(renderer);
      [this.now, this.next] = [this.next, this.now];
    }
    renderer.setRenderTarget(null);
    renderer.autoClear = autoClear;
    this.height.value = this.now.texture;
  }

  dispose(): void {
    this.now.dispose();
    this.next.dispose();
    this.spread.dispose();
    this.quad.dispose();
    this.splats.geometry.dispose();
    this.splats.material.dispose();
  }
}
