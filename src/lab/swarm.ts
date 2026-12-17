import { DataTexture, FloatType, GLSL3, HalfFloatType, MathUtils, NearestFilter, NoBlending, RGBAFormat, ShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderTarget, type Texture, type WebGLRenderer } from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { BASIN, type Current } from './current';
import type { Shape } from './shapes';
import type { Centre } from './view';
import { POOL } from './waves';

const FULL = 0.0165;
const FULL_AT = 65536;
const THINNEST = 1 / 8;

const PASS = /* glsl */ `
void main() {
	gl_Position = vec4( position.xy, 0.0, 1.0 );
}
`;

const MOVE = /* glsl */ `
precision highp sampler2D;
uniform sampler2D spots;
uniform sampler2D speeds;
uniform sampler2D goals;
uniform sampler2D olds;
uniform sampler2D flow;
uniform float dt;
uniform float since;
uniform float clock;
uniform float wanted;
uniform float settled;
uniform float emptied;
uniform float full;
uniform vec4 centre;
uniform vec2 facing;
uniform vec4 leaving;
uniform vec2 turned;
uniform float flying;
uniform vec4 burst;
layout( location = 0 ) out vec4 spot;
layout( location = 1 ) out vec4 speed;

const float LEVEL = ${POOL.level.toFixed(3)};

vec4 dice( vec2 at ) {
	vec4 p = fract( at.xyxy * vec4( 0.1031, 0.1030, 0.0973, 0.1099 ) );
	p += dot( p, p.wzxy + 33.33 );
	return fract( ( p.xxyz + p.yzzw ) * p.zywx );
}

vec3 placed( vec3 goal, vec4 middle, vec2 turn, float sway ) {
	return middle.xyz + vec3( goal.x * turn.x + goal.z * turn.y + sway, goal.y * middle.w + sway, goal.z * turn.x - goal.x * turn.y );
}

void main() {
	ivec2 cell = ivec2( gl_FragCoord.xy );
	vec4 here = texelFetch( spots, cell, 0 );
	vec4 going = texelFetch( speeds, cell, 0 );
	vec3 goal = texelFetch( goals, cell, 0 ).xyz;
	vec4 luck = dice( gl_FragCoord.xy );
	float size = full * ( 0.8 + luck.z * luck.z * luck.z * 0.8 );
	float sway = sin( clock * 1.7 + goal.y * 5.0 + goal.x * 3.0 ) * 0.01;
	vec3 home = placed( goal, centre, facing, sway );

	if ( settled > 0.5 || emptied > 0.5 ) {
		spot = settled > 0.5 && wanted > 0.5 ? vec4( home, size ) : vec4( 0.0, -2.0, 0.0, 0.0 );
		speed = vec4( 0.0 );
		return;
	}

	bool flies = flying > 0.5 && here.w > 0.0;
	vec3 old = texelFetch( olds, cell, 0 ).xyz;
	float wake = flies ? clamp( 0.5 - old.y * 0.5, 0.0, 1.0 ) * 0.6 + luck.x * 0.3 : 0.5 + clamp( goal.y * 0.5 + 0.5, 0.0, 1.0 ) * 0.9 + luck.x * 0.45;
	bool called = wanted > 0.5 && ( flies || since > wake );
	if ( flies && since < wake ) home = placed( old, leaving, turned, sway );
	if ( here.w <= 0.0 ) {
		if ( ! called ) {
			spot = vec4( here.x, -2.0, here.z, 0.0 );
			speed = vec4( 0.0 );
			return;
		}
		float angle = luck.x * 6.2832;
		float out_ = sqrt( luck.y ) * 0.3;
		here = vec4( centre.x + goal.x * 0.3 + cos( angle ) * out_, LEVEL, centre.z + sin( angle ) * out_ * 0.7, size * 0.2 );
		going = vec4( 0.0, 1.2 + luck.w * 1.8, 0.0, 0.0 );
	}

	here.w += ( size - here.w ) * min( 1.0, dt * 5.0 );
	vec2 stream = texture( flow, ( here.xy - vec2( ${BASIN.left.toFixed(2)}, ${BASIN.low.toFixed(2)} ) ) / vec2( ${BASIN.width.toFixed(2)}, ${BASIN.height.toFixed(2)} ) ).xy;
	float rush = length( stream );
	float loose = max( going.w * exp( - dt * ( 0.7 + luck.y * 0.7 ) * ( flies && since < 3.5 ? 2.2 : 1.0 ) ), smoothstep( 0.18, 1.1, rush ) );
	vec3 pace = going.xyz;

	if ( flies && since >= wake && since - dt < wake ) {
		loose = max( loose, 0.75 + luck.y * 0.25 );
		pace += vec3( ( luck.x - 0.5 ) * 1.6, 0.5 + luck.y * 1.8, ( luck.z - 0.5 ) * 1.6 );
	}

	if ( burst.w > 0.0 ) {
		vec3 off = vec3( here.xy - burst.xy, here.z - centre.z );
		float near = exp( - dot( off.xy, off.xy ) / ( burst.z * burst.z ) );
		pace += ( normalize( off + ( luck.xyz - 0.5 ) * 0.25 ) * ( 0.3 + luck.w * 1.4 ) + vec3( 0.0, 0.35, 0.0 ) ) * burst.w * near;
		loose = max( loose, near );
	}

	if ( called ) {
		float held = ( 1.0 - loose ) * ( 1.0 - loose );
		float pull = ( 16.0 + luck.y * 26.0 ) * max( held, 0.012 );
		pace += ( ( home - here.xyz ) * pull - pace * 1.3 * sqrt( pull ) ) * dt;
		pace.y -= loose * loose * 1.3 * dt;
	} else {
		pace.y -= 7.5 * dt;
	}

	pace.xy += ( stream * ( 0.75 + luck.w * 0.5 ) - pace.xy ) * min( 1.0, loose * 7.0 * min( rush, 1.0 ) * dt );
	vec3 eddy = vec3( sin( here.y * 9.0 + clock * 1.9 + luck.x * 2.0 ), cos( here.x * 8.0 - clock * 1.6 + luck.y * 2.0 ), sin( here.x * 6.0 + here.y * 7.0 + clock ) );
	pace += ( eddy * 1.5 + ( luck.xyz - 0.5 ) * 3.0 * min( rush, 2.0 ) ) * loose * dt;

	here.xyz += pace * dt;
	if ( here.y < LEVEL && pace.y < 0.0 ) {
		float hit = min( - pace.y, 5.0 );
		if ( called ) {
			here.y = LEVEL;
			pace = vec3( pace.x * 0.8, hit * 0.3, pace.z * 0.8 );
		} else if ( hit > 1.6 && luck.w < 0.2 ) {
			here.y = LEVEL + 0.002;
			pace = vec3( pace.x * 0.3 + luck.x - 0.5, hit * ( 0.15 + luck.y * 0.3 ), ( luck.z - 0.5 ) * 0.5 );
		} else {
			spot = vec4( here.x, -1.0, here.z, 0.0 );
			speed = vec4( 0.0, 0.0, 0.0, hit );
			return;
		}
	}
	if ( called && going.w > 0.06 ) loose = max( loose, 0.45 * smoothstep( 0.11, 0.28, distance( home, here.xyz ) ) );
	spot = here;
	speed = vec4( pace, loose );
}
`;

export interface Burst {
  x: number;
  y: number;
}

export class Swarm {
  readonly count: number;
  readonly spots: { value: Texture };
  readonly speeds: { value: Texture };
  private readonly side: number;
  private now: WebGLRenderTarget;
  private next: WebGLRenderTarget;
  private goals: DataTexture;
  private olds: DataTexture;
  private readonly move: ShaderMaterial;
  private readonly quad: FullScreenQuad;
  private shape: Shape | null = null;
  private clock = 0;
  private since = 0;
  private emptied = true;
  private share = 1;

  constructor(side: number, precise: boolean) {
    this.side = side;
    this.count = side * side;
    this.now = this.state(precise);
    this.next = this.state(precise);
    this.spots = { value: this.now.textures[0] };
    this.speeds = { value: this.now.textures[1] };
    this.goals = new DataTexture(new Float32Array(this.count * 4), side, side, RGBAFormat, FloatType);
    this.olds = new DataTexture(new Float32Array(this.count * 4), side, side, RGBAFormat, FloatType);
    this.move = new ShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: PASS,
      fragmentShader: MOVE,
      blending: NoBlending,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        spots: { value: null },
        speeds: { value: null },
        goals: { value: this.goals },
        olds: { value: this.olds },
        leaving: { value: new Vector4() },
        turned: { value: new Vector2() },
        flying: { value: 0 },
        flow: { value: null },
        dt: { value: 0 },
        since: { value: 0 },
        clock: { value: 0 },
        wanted: { value: 0 },
        settled: { value: 0 },
        emptied: { value: 1 },
        full: { value: FULL * Math.sqrt(FULL_AT / this.count) },
        centre: { value: new Vector4() },
        facing: { value: new Vector2() },
        burst: { value: new Vector4() },
      },
    });
    this.quad = new FullScreenQuad(this.move);
  }

  get settled(): boolean {
    return this.shape !== null && this.since > 5;
  }

  get crossing(): number {
    return this.move.uniforms.flying.value * (1 - MathUtils.smoothstep(this.since, 1.1, 2.4));
  }

  get active(): boolean {
    return this.shape !== null || this.since < 4;
  }

  form(shape: Shape | null): void {
    if (shape === this.shape) return;
    const { uniforms } = this.move;
    uniforms.flying.value = shape && this.shape && !this.emptied ? 1 : 0;
    this.shape = shape;
    this.since = 0;
    if (!shape) return;
    [this.goals, this.olds] = [this.olds, this.goals];
    this.goals.image.data = shape.points;
    this.goals.needsUpdate = true;
    uniforms.goals.value = this.goals;
    uniforms.olds.value = this.olds;
    uniforms.leaving.value.copy(uniforms.centre.value);
    uniforms.turned.value.copy(uniforms.facing.value);
  }

  thin(): number {
    this.share = Math.max(THINNEST, this.share / 2);
    this.move.uniforms.full.value = FULL * Math.sqrt(FULL_AT / (this.count * this.share));
    return this.share;
  }

  empty(): void {
    this.shape = null;
    this.emptied = true;
    this.since = Infinity;
  }

  step(renderer: WebGLRenderer, dt: number, centre: Centre, origin: Vector3, lean: number, still: boolean, current: Current, burst: Burst | null): void {
    this.clock += dt;
    this.since += dt;
    const { shape, clock, now, next } = this;
    const { uniforms } = this.move;
    const turn = shape ? shape.facing + (still ? 0 : Math.sin(clock * 0.35) * 0.22 + lean * 0.4) : 0;
    uniforms.spots.value = now.textures[0];
    uniforms.speeds.value = now.textures[1];
    uniforms.flow.value = current.texture;
    uniforms.dt.value = dt;
    uniforms.since.value = this.since;
    uniforms.clock.value = still ? 0 : clock;
    uniforms.wanted.value = shape ? 1 : 0;
    uniforms.settled.value = still ? 1 : 0;
    uniforms.emptied.value = this.emptied ? 1 : 0;
    uniforms.centre.value.set(centre.x - origin.x, centre.y - origin.y, centre.z - origin.z, centre.scale);
    uniforms.facing.value.set(Math.cos(turn) * centre.scale, Math.sin(turn) * centre.scale);
    uniforms.burst.value.set(burst?.x ?? 0, burst?.y ?? 0, 0.5, burst ? 4.2 : 0);
    this.emptied = false;
    renderer.setRenderTarget(next);
    this.quad.render(renderer);
    renderer.setRenderTarget(null);
    this.now = next;
    this.next = now;
    this.spots.value = next.textures[0];
    this.speeds.value = next.textures[1];
  }

  dispose(): void {
    this.now.dispose();
    this.next.dispose();
    this.goals.dispose();
    this.olds.dispose();
    this.move.dispose();
    this.quad.dispose();
  }

  private state(precise: boolean): WebGLRenderTarget {
    return new WebGLRenderTarget(this.side, this.side, { count: 2, type: precise ? FloatType : HalfFloatType, minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false });
  }
}
