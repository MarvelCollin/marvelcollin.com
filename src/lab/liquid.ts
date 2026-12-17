import { AddEquation, BufferAttribute, BufferGeometry, Color, CustomBlending, FloatType, FramebufferTexture, HalfFloatType, LinearFilter, MaxEquation, NoBlending, OneFactor, OneMinusSrcColorFactor, Points, ShaderMaterial, Vector2, Vector3, WebGLRenderTarget, type PerspectiveCamera, type WebGLRenderer } from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { Current, type Hand } from './current';
import { PALETTE } from './layout';
import { SCREEN } from './screen';
import type { Shape } from './shapes';
import { Swarm, type Burst } from './swarm';
import type { Centre } from './view';
import { POOL, POOL_GLSL } from './waves';

const PALE = new Color('#ffffff');
const DENSE = 0.37;

const spot = (side: number) => /* glsl */ `
uniform sampler2D spots;
uniform sampler2D speeds;
uniform vec3 origin;
const int SIDE = ${side};
ivec2 cell() {
	return ivec2( gl_VertexID % SIDE, gl_VertexID / SIDE );
}
`;

const BEAD_VERTEX = /* glsl */ `
uniform float scale;
uniform float melted;
varying float vNear;
varying float vSize;
void main() {
	vec4 here = texelFetch( spots, cell(), 0 );
	here.w *= 1.0 - melted * smoothstep( 0.1, 0.4, texelFetch( speeds, cell(), 0 ).w );
	vec4 seen = modelViewMatrix * vec4( here.xyz + origin, 1.0 );
	vNear = 10.4 + seen.z;
	vSize = here.w;
	gl_Position = here.w > 0.001 ? projectionMatrix * seen : vec4( 2.0, 2.0, 2.0, 1.0 );
	gl_PointSize = max( 1.5, here.w * scale * projectionMatrix[1][1] / gl_Position.w );
}
`;

const FIELD = /* glsl */ `
varying float vNear;
varying float vSize;
void main() {
	vec2 at = gl_PointCoord * 2.0 - 1.0;
	float s = dot( at, at );
	if ( s > 1.0 ) discard;
	gl_FragColor = vec4( vNear + sqrt( 1.0 - s ) * vSize, 1.0, 0.0, ( 1.0 - s ) * ( 1.0 - s ) * ${DENSE} );
}
`;

const SHADE = /* glsl */ `
void main() {
	vec2 at = gl_PointCoord * 2.0 - 1.0;
	if ( dot( at, at ) > 0.8 ) discard;
	gl_FragColor = vec4( 1.0 );
}
`;

const GHOST = /* glsl */ `
uniform vec3 tint;
void main() {
	vec2 at = gl_PointCoord * 2.0 - 1.0;
	float s = dot( at, at );
	if ( s > 1.0 ) discard;
	gl_FragColor = vec4( tint, ( 1.0 - s ) * 0.08 );
}
`;

const DROP_VERTEX = /* glsl */ `
uniform sampler2D field;
uniform sampler2D behind;
uniform float scale;
varying vec3 vBody;
varying float vShow;
varying float vHeat;
varying float vDeep;
uniform float middle;
void main() {
	vec4 here = texelFetch( spots, cell(), 0 );
	vec4 going = texelFetch( speeds, cell(), 0 );
	vec4 at = projectionMatrix * modelViewMatrix * vec4( here.xyz + origin, 1.0 );
	vec2 seen = at.xy / at.w * 0.5 + 0.5;
	vShow = max( 1.0 - smoothstep( 0.22, 0.46, texture2D( field, seen ).a ), smoothstep( 0.08, 0.3, going.w ) );
	vDeep = smoothstep( -0.55, 0.6, here.z - middle );
	vHeat = smoothstep( 0.9, 4.5, length( going.xyz ) );
	vBody = texture2D( behind, seen - vec2( 0.02, 0.03 ) ).rgb;
	bool shown = here.w > 0.0 && vShow > 0.02;
	gl_Position = shown ? at : vec4( 2.0, 2.0, 2.0, 1.0 );
	gl_PointSize = max( 1.7, here.w * 0.52 * scale * projectionMatrix[1][1] / at.w );
}
`;

const DROP = /* glsl */ `
uniform float hush;
varying vec3 vBody;
varying float vShow;
varying float vHeat;
varying float vDeep;
void main() {
	vec2 at = gl_PointCoord * 2.0 - 1.0;
	at.y = - at.y;
	float s = dot( at, at );
	if ( s > vShow ) discard;
	vec3 normal = vec3( at, sqrt( 1.0 - s ) );
	float lit = dot( normal, normalize( vec3( 0.5, 0.62, 0.6 ) ) );
	vec3 colour = ( vBody + 0.05 ) * ( 0.72 + 0.5 * s + 0.6 * max( - lit, 0.0 ) ) * ( 0.8 + 0.6 * vDeep );
	colour = mix( colour, vec3( 0.95, 0.98, 1.0 ), ( 1.0 - 0.72 * hush ) * clamp( smoothstep( 0.62, 0.97, lit ) * ( 0.4 + 0.6 * vDeep ) + vHeat * ( 0.15 + 0.5 * max( lit, 0.0 ) ), 0.0, 1.0 ) );
	gl_FragColor = vec4( colour, 1.0 );
}
`;

const RAIN_VERTEX = /* glsl */ `
const float LEVEL = ${POOL.level.toFixed(3)};
varying float vForce;
${POOL_GLSL}
void main() {
	vec4 here = texelFetch( spots, cell(), 0 );
	vec4 going = texelFetch( speeds, cell(), 0 );
	bool dripped = abs( here.y - LEVEL ) < 0.0004 && going.y > 0.05;
	bool landed = dripped || ( here.y > -1.5 && here.y < -0.5 );
	vForce = dripped ? going.y * 6.0 : going.w;
	gl_Position = landed ? vec4( poolUv( here.xz + origin.xz ) * 2.0 - 1.0, 0.0, 1.0 ) : vec4( 2.0, 2.0, 2.0, 1.0 );
	gl_PointSize = 7.0;
}
`;

const RAIN = /* glsl */ `
uniform float weight;
varying float vForce;
void main() {
	vec2 at = gl_PointCoord * 2.0 - 1.0;
	float s = dot( at, at );
	if ( s > 1.0 ) discard;
	gl_FragColor = vec4( - vForce * weight * ( 1.0 - s ) * ( 1.0 - s ) * ( 1.0 - 4.0 * s ), 0.0, 0.0, 0.0 );
}
`;

const SMOOTH = /* glsl */ `
uniform sampler2D field;
uniform vec2 along;
varying vec2 vUv;

vec3 gather( vec2 at ) {
	vec4 there = texture2D( field, at );
	return vec3( there.r / max( there.g, 0.0001 ), there.g, there.a );
}

void main() {
	float top = 0.0;
	for ( int i = -2; i <= 2; i ++ ) {
		vec3 there = gather( vUv + along * float( i ) * 1.5 );
		if ( there.y > 0.05 ) top = max( top, there.x );
	}
	float height = 0.0;
	float share = 0.0;
	float cover = 0.0;
	for ( int i = -6; i <= 6; i ++ ) {
		float far = float( i );
		float weight = exp( - far * far * 0.11 );
		vec3 there = gather( vUv + along * far );
		float same = weight * there.y * smoothstep( 0.46, 0.06, top - there.x );
		height += there.x * same;
		share += same;
		cover += there.z * weight;
	}
	float fill = min( 1.0, share / 2.15 );
	gl_FragColor = vec4( share > 0.001 ? height / share * fill : 0.0, fill, 0.0, cover / 5.32 );
}
`;

const GLASS = /* glsl */ `
uniform sampler2D field;
uniform sampler2D behind;
uniform vec2 texel;
uniform float aspect;
uniform float grain;
varying vec2 vUv;

vec2 skin( vec2 at ) {
	vec4 there = texture2D( field, at );
	float edge = clamp( ( there.a - 0.3 ) * 0.9, 0.0, 1.0 );
	return vec2( there.r / max( there.g, 0.0001 ) + sqrt( edge * ( 2.0 - edge ) ) * 0.055, there.g );
}

float slope( vec2 way, float own ) {
	vec2 ahead = skin( vUv + way );
	vec2 back = skin( vUv - way );
	float a = ahead.y < 0.02 ? 0.0 : ahead.x - own;
	float b = back.y < 0.02 ? 0.0 : own - back.x;
	return abs( a ) < abs( b ) ? mix( a, b, 0.3 ) : mix( b, a, 0.3 );
}

void main() {
	vec4 here = texture2D( field, vUv );
	float cover = smoothstep( 0.3, 0.5, here.a );
	if ( cover <= 0.0 || here.g < 0.02 ) discard;
	float own = skin( vUv ).x;
	vec3 normal = normalize( vec3( - slope( vec2( texel.x * 1.6, 0.0 ), own ), - slope( vec2( 0.0, texel.y * 1.6 ), own ), grain * 1.6 ) );
	float thick = clamp( here.a * 0.22, 0.0, 1.0 );
	vec2 bend = normal.xy * ( 0.05 + 0.09 * thick ) * vec2( 1.0 / aspect, 1.0 );
	vec3 through = vec3( texture2D( behind, vUv - bend * 0.94 ).r, texture2D( behind, vUv - bend ).g, texture2D( behind, vUv - bend * 1.06 ).b );
	vec3 bounce = vec3( 2.0 * normal.z * normal.xy, 2.0 * normal.z * normal.z - 1.0 );
	float rim = pow( 1.0 - normal.z, 2.2 );
	float lit = dot( normal, normalize( vec3( 0.5, 0.62, 0.6 ) ) );
	vec2 pane = ( bounce.xy / max( bounce.z, 0.12 ) - vec2( 0.64, 0.56 ) ) * vec2( 2.3, 2.6 );
	vec2 inside = smoothstep( vec2( 1.04 ), vec2( 0.66 ), abs( pane ) );
	vec2 bars = smoothstep( vec2( 0.0 ), vec2( 0.17 ), abs( pane ) );
	float window = inside.x * inside.y * bars.x * bars.y * step( 0.0, bounce.z );
	float sky = smoothstep( 0.35, 1.0, normal.y ) * 0.4;
	float dark = smoothstep( 0.5, -0.55, lit ) * ( 0.3 + 0.35 * thick );
	vec3 colour = through * ( 1.0 - dark ) * ( 1.06 + 0.1 * thick );
	colour = mix( colour, vec3( 0.93, 0.97, 1.0 ), clamp( sky + rim * 0.55 * smoothstep( -0.35, 0.5, lit ), 0.0, 0.8 ) );
	colour = mix( colour, vec3( 1.0, 0.99, 0.95 ), window * 0.94 );
	gl_FragColor = vec4( colour, cover );
}
`;

const MIST_VERTEX = /* glsl */ `
uniform float scale;
varying vec2 vGlow;
void main() {
	vec4 here = texelFetch( spots, cell(), 0 );
	vec4 going = texelFetch( speeds, cell(), 0 );
	float loose = smoothstep( 0.1, 0.5, going.w );
	float heat = smoothstep( 1.4, 5.0, length( going.xyz ) );
	vGlow = vec2( loose, heat );
	gl_Position = here.w > 0.001 && max( loose, heat ) > 0.02 ? projectionMatrix * modelViewMatrix * vec4( here.xyz + origin, 1.0 ) : vec4( 2.0, 2.0, 2.0, 1.0 );
	gl_PointSize = max( 2.0, here.w * 2.0 * scale * projectionMatrix[1][1] / gl_Position.w );
}
`;

const MIST = /* glsl */ `
varying vec2 vGlow;
void main() {
	gl_FragColor = vec4( vGlow * 0.06, 0.0, 1.0 );
}
`;

const SPREAD = /* glsl */ `
uniform sampler2D field;
uniform vec2 along;
varying vec2 vUv;
void main() {
	vec4 sum = vec4( 0.0 );
	for ( int i = -5; i <= 5; i ++ ) sum += texture2D( field, vUv + along * float( i ) ) * exp( - float( i * i ) * 0.1 );
	gl_FragColor = sum / 5.4;
}
`;

const AURA = /* glsl */ `
uniform sampler2D mist;
uniform float hush;
uniform vec3 tint;
varying vec2 vUv;
void main() {
	vec2 glow = texture2D( mist, vUv ).rg * ( 1.0 - 0.8 * hush );
	gl_FragColor = vec4( tint * ( 1.0 - exp( - glow.r * 0.8 ) ) * 0.2 + vec3( 1.0, 0.97, 0.9 ) * ( 1.0 - exp( - glow.g * 1.6 ) ) * 0.3, 1.0 );
}
`;

const ADDED = { blending: CustomBlending, blendEquationAlpha: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneFactor, depthTest: false, depthWrite: false };

export class Liquid {
  readonly beads: Points<BufferGeometry, ShaderMaterial>;
  readonly rain: Points<BufferGeometry, ShaderMaterial>;
  readonly count: number;
  still = false;
  private readonly swarm: Swarm;
  private readonly current = new Current();
  private readonly origin: Vector3;
  private readonly local: Hand = { x: 0, y: 0, vx: 0, vy: 0 };
  private burst: Burst | null = null;
  private readonly raw = this.layer(HalfFloatType);
  private readonly field: WebGLRenderTarget;
  private readonly spare: WebGLRenderTarget;
  private readonly fieldMaterial: ShaderMaterial;
  private readonly hiddenMaterial: ShaderMaterial;
  private readonly ghostMaterial: ShaderMaterial;
  private readonly dropMaterial: ShaderMaterial;
  private readonly mistMaterial: ShaderMaterial;
  private readonly mist = this.layer(HalfFloatType);
  private readonly haze = this.layer(HalfFloatType);
  private readonly spread: ShaderMaterial;
  private readonly aura: ShaderMaterial;
  private readonly spreadQuad: FullScreenQuad;
  private readonly auraQuad: FullScreenQuad;
  private breeze = 0;
  private readonly hush = { value: 0 };
  private readonly smooth: ShaderMaterial;
  private readonly glass: ShaderMaterial;
  private readonly smoothQuad: FullScreenQuad;
  private readonly glassQuad: FullScreenQuad;
  private behind = new FramebufferTexture(4, 4);
  private softness = 1;

  constructor(side: number, shadowHeight: number, precise: boolean, origin: number) {
    this.field = this.layer(precise ? FloatType : HalfFloatType);
    this.spare = this.layer(precise ? FloatType : HalfFloatType);
    this.swarm = new Swarm(side, precise);
    this.count = this.swarm.count;
    this.origin = new Vector3(origin, 0, 0);
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(this.count * 3), 3));
    const { spots, speeds } = this.swarm;
    const bead = (vertexShader: string, fragmentShader: string, uniforms: ShaderMaterial['uniforms'], rest = {}) =>
      new ShaderMaterial({ uniforms: { spots, speeds, origin: { value: this.origin }, scale: { value: 1 }, melted: { value: 0 }, ...uniforms }, vertexShader: spot(side) + vertexShader, fragmentShader, ...rest });
    this.hiddenMaterial = bead(BEAD_VERTEX, SHADE, {}, { colorWrite: false, depthWrite: false });
    this.ghostMaterial = bead(BEAD_VERTEX, GHOST, { tint: { value: new Color(PALETTE.pool) } }, { transparent: true, depthWrite: false });
    this.fieldMaterial = bead(BEAD_VERTEX, FIELD, { melted: { value: 1 } }, { ...ADDED, blendEquation: MaxEquation });
    this.dropMaterial = bead(DROP_VERTEX, DROP, { field: { value: this.field.texture }, behind: { value: this.behind }, middle: { value: 0 }, hush: this.hush }, { toneMapped: false });
    this.mistMaterial = bead(MIST_VERTEX, MIST, {}, { ...ADDED, blendEquation: AddEquation });
    this.beads = new Points(geometry, this.hiddenMaterial);
    this.beads.customDepthMaterial = bead(BEAD_VERTEX, SHADE, { scale: { value: shadowHeight } }, { blending: NoBlending });
    this.beads.castShadow = true;
    this.beads.frustumCulled = false;
    this.rain = new Points(geometry, bead(RAIN_VERTEX, RAIN, { weight: { value: 26 / this.count } }, { ...ADDED, blendEquation: AddEquation }));
    this.rain.frustumCulled = false;
    const flat = { vertexShader: SCREEN, depthTest: false, depthWrite: false, toneMapped: false };
    this.smooth = new ShaderMaterial({ ...flat, uniforms: { field: { value: null }, along: { value: new Vector2() } }, fragmentShader: SMOOTH, blending: NoBlending });
    this.glass = new ShaderMaterial({ ...flat, uniforms: { field: { value: this.field.texture }, behind: { value: this.behind }, texel: { value: new Vector2() }, aspect: { value: 1 }, grain: { value: 0.004 } }, fragmentShader: GLASS, transparent: true });
    this.spread = new ShaderMaterial({ ...flat, uniforms: { field: { value: null }, along: { value: new Vector2() } }, fragmentShader: SPREAD, blending: NoBlending });
    this.aura = new ShaderMaterial({ ...flat, uniforms: { hush: this.hush, mist: { value: this.mist.texture }, tint: { value: new Color(PALETTE.pool) } }, fragmentShader: AURA, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcColorFactor });
    this.spreadQuad = new FullScreenQuad(this.spread);
    this.auraQuad = new FullScreenQuad(this.aura);
    this.smoothQuad = new FullScreenQuad(this.smooth);
    this.glassQuad = new FullScreenQuad(this.glass);
  }

  get active(): boolean {
    return this.swarm.active;
  }

  resize(width: number, height: number, ratio: number, span: number): void {
    const shrink = Math.max(1, ratio / 1.25);
    for (const layer of [this.raw, this.field, this.spare]) layer.setSize(Math.ceil(width / shrink), Math.ceil(height / shrink));
    for (const layer of [this.mist, this.haze]) layer.setSize(Math.ceil(width / ratio / 4), Math.ceil(height / ratio / 4));
    this.mistMaterial.uniforms.scale.value = this.mist.height;
    this.behind.dispose();
    this.behind = new FramebufferTexture(width, height);
    this.behind.minFilter = this.behind.magFilter = LinearFilter;
    const { uniforms } = this.glass;
    uniforms.behind.value = this.behind;
    uniforms.texel.value.set(1 / this.field.width, 1 / this.field.height);
    uniforms.aspect.value = width / height;
    uniforms.grain.value = span / this.field.height;
    this.softness = Math.max(0.6, (0.0085 * this.field.height) / span);
    this.fieldMaterial.uniforms.scale.value = this.field.height;
    this.ghostMaterial.uniforms.scale.value = Math.ceil(height / 2);
    this.dropMaterial.uniforms.scale.value = height;
    this.dropMaterial.uniforms.behind.value = this.behind;
  }

  paint(tone: string): void {
    this.ghostMaterial.uniforms.tint.value.set(tone).lerp(PALE, 0.35);
    this.aura.uniforms.tint.value.set(tone).convertLinearToSRGB().lerp(PALE, 0.4);
  }

  drain(): void {
    this.swarm.empty();
  }

  haunt(on: boolean): void {
    this.beads.material = on ? this.ghostMaterial : this.hiddenMaterial;
  }

  form(shape: Shape | null): void {
    this.swarm.form(shape);
  }

  thin(): boolean {
    const { drawRange } = this.beads.geometry;
    const count = Math.ceil(this.count * this.swarm.thin());
    const fewer = count < Math.min(drawRange.count, this.count);
    drawRange.count = count;
    return fewer;
  }

  shatter(x: number, y: number): void {
    this.burst = { x: x - this.origin.x, y: y - this.origin.y };
  }

  step(renderer: WebGLRenderer, dt: number, centre: Centre, lean: number, hand: Hand | null): void {
    const { local, origin, current, swarm, still } = this;
    if (!swarm.active) return;
    this.dropMaterial.uniforms.middle.value = centre.z - origin.z;
    if (hand) Object.assign(local, hand, { x: hand.x - origin.x, y: hand.y - origin.y });
    if (!still) current.step(renderer, dt, hand ? local : this.breathe(dt, centre));
    swarm.step(renderer, dt, centre, origin, lean, still, current, this.burst);
    this.burst = null;
    this.hush.value += (swarm.crossing - this.hush.value) * Math.min(1, dt * 9);
  }

  warm(renderer: WebGLRenderer, centre: Centre): void {
    this.current.step(renderer, 0, null);
    this.swarm.step(renderer, 0, centre, this.origin, 0, false, this.current, null);
  }

  composite(renderer: WebGLRenderer, camera: PerspectiveCamera): void {
    const { autoClear } = renderer;
    renderer.copyFramebufferToTexture(this.behind);
    renderer.autoClear = false;
    renderer.setRenderTarget(this.raw);
    renderer.setClearColor(0, 0);
    renderer.clear();
    this.beads.material = this.fieldMaterial;
    renderer.render(this.beads, camera);
    const { along } = this.smooth.uniforms;
    for (let pass = 0; pass < 3; pass++) {
      const reach = this.softness * (0.45 + pass * 0.4);
      along.value.set(reach / this.field.width, 0);
      this.blur(renderer, pass ? this.field : this.raw, this.spare);
      along.value.set(0, reach / this.field.height);
      this.blur(renderer, this.spare, this.field);
    }
    renderer.setRenderTarget(null);
    this.glassQuad.render(renderer);
    this.beads.material = this.dropMaterial;
    renderer.render(this.beads, camera);
    this.beads.material = this.mistMaterial;
    renderer.setRenderTarget(this.mist);
    renderer.clear();
    renderer.render(this.beads, camera);
    this.beads.material = this.hiddenMaterial;
    for (const reach of [1, 2.6]) {
      this.diffuse(renderer, this.mist, this.haze, reach / this.mist.width, 0);
      this.diffuse(renderer, this.haze, this.mist, 0, reach / this.mist.height);
    }
    renderer.setRenderTarget(null);
    this.auraQuad.render(renderer);
    renderer.autoClear = autoClear;
  }

  dispose(): void {
    for (const target of [this.raw, this.field, this.spare, this.mist, this.haze, this.behind, this.current, this.swarm]) target.dispose();
    for (const material of [this.smooth, this.glass, this.fieldMaterial, this.hiddenMaterial, this.ghostMaterial, this.dropMaterial, this.mistMaterial, this.spread, this.aura, this.rain.material]) material.dispose();
    this.smoothQuad.dispose();
    this.spreadQuad.dispose();
    this.auraQuad.dispose();
    this.glassQuad.dispose();
    this.beads.customDepthMaterial?.dispose();
    this.beads.geometry.dispose();
  }

  private layer(type: typeof FloatType | typeof HalfFloatType): WebGLRenderTarget {
    return new WebGLRenderTarget(4, 4, { type, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });
  }

  private breathe(dt: number, centre: Centre): Hand | null {
    if (!this.swarm.settled) {
      this.breeze = 0;
      return null;
    }
    this.breeze += dt;
    const { local, origin, breeze } = this;
    const gust = Math.sin(breeze * 0.8) ** 3;
    if (gust < 0.1) return null;
    local.x = centre.x - origin.x + Math.sin(breeze * 1.1) * 1.2 * centre.scale;
    local.y = centre.y + Math.sin(breeze * 1.7 + 0.6) * 0.8 * centre.scale;
    local.vx = Math.cos(breeze * 1.1) * 1.5 * gust;
    local.vy = Math.cos(breeze * 1.7 + 0.6) * 1.5 * gust;
    return local;
  }

  private diffuse(renderer: WebGLRenderer, from: WebGLRenderTarget, to: WebGLRenderTarget, x: number, y: number): void {
    this.spread.uniforms.field.value = from.texture;
    this.spread.uniforms.along.value.set(x, y);
    renderer.setRenderTarget(to);
    this.spreadQuad.render(renderer);
  }

  private blur(renderer: WebGLRenderer, from: WebGLRenderTarget, to: WebGLRenderTarget): void {
    this.smooth.uniforms.field.value = from.texture;
    renderer.setRenderTarget(to);
    this.smoothQuad.render(renderer);
  }
}
