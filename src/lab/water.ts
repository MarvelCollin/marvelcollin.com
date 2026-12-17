import { Color, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, MathUtils, Matrix4, Mesh, NoToneMapping, PerspectiveCamera, Plane, PlaneGeometry, ShaderMaterial, Vector2, Vector3, WebGLRenderTarget, type MeshStandardMaterial, type Scene, type WebGLRenderer } from 'three';
import { DOORWAY, PALETTE, WALL } from './layout';
import { POOL, POOL_GLSL, type Waves } from './waves';

const LAYERS = 3;
const LOWEST = -1.9;
const HIGHEST = 4.8;
const FLOOD = 1.5;

const FLIP = new Matrix4().makeTranslation(0, POOL.level * 2, 0).multiply(new Matrix4().makeScale(1, -1, 1));
const MIRRORED = new Matrix4().makeScale(1, -1, 1);
const SURFACE = new Plane(new Vector3(0, 1, 0), -POOL.level);

const VERTEX = /* glsl */ `
varying vec3 vPlace;
void main() {
	vec4 place = modelMatrix * vec4( position, 1.0 );
	vPlace = place.xyz;
	gl_Position = projectionMatrix * viewMatrix * place;
}
`;

const FRAGMENT = /* glsl */ `
uniform sampler2D mirror;
uniform sampler2D waves;
uniform vec2 cell;
uniform vec2 size;
varying vec3 vPlace;
${POOL_GLSL}
void main() {
	vec2 at = poolUv( vPlace.xz );
	float left = texture2D( waves, at - vec2( cell.x, 0.0 ) ).r;
	float right = texture2D( waves, at + vec2( cell.x, 0.0 ) ).r;
	float back = texture2D( waves, at - vec2( 0.0, cell.y ) ).r;
	float front = texture2D( waves, at + vec2( 0.0, cell.y ) ).r;
	vec2 slope = vec2( right - left, front - back ) * ${(1 / ((2 * POOL.width) / 1024)).toFixed(3)};
	slope = slope / ( 1.0 + length( slope ) );
	vec3 normal = normalize( vec3( -slope.x, 1.0, -slope.y ) );
	vec3 toEye = normalize( cameraPosition - vPlace );
	float facing = clamp( dot( normal, toEye ), 0.0, 1.0 );
	float shine = 0.02 + 0.98 * pow( 1.0 - facing, 5.0 );
	vec2 seen = gl_FragCoord.xy / size + vec2( slope.x * 0.22, slope.y * 0.6 );
	seen.y = 1.0 - seen.y;
	vec4 reflected = textureLod( mirror, clamp( seen, 0.002, 0.998 ), 1.0 );
	gl_FragColor = vec4( reflected.rgb / max( reflected.a, 0.001 ), clamp( shine * 1.15, 0.0, 0.94 ) * smoothstep( 0.0, 1.0, reflected.a ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}
`;

const DANCE = /* glsl */ `
uniform vec3 tones[ LAYERS ];
uniform float levels[ LAYERS ];
uniform float clock;
uniform sampler2D waves;
uniform vec2 cell;
varying vec3 vPlace;
${POOL_GLSL}
vec3 flooded( vec3 place ) {
	float climb = place.y - ( place.z + WALL ) * 0.34 * step( place.y, 0.6 ) * smoothstep( 0.6, 0.0, place.y );
	float swell = sin( place.x * 2.1 + clock * 2.6 ) * 0.07 + sin( place.x * 4.7 - clock * 3.8 ) * 0.03;
	vec3 colour = tones[ 0 ];
	for ( int i = 1; i < LAYERS; i ++ ) {
		float under = levels[ i ] + swell - climb;
		float crest = smoothstep( 0.09, 0.0, under ) * smoothstep( -0.012, 0.004, under );
		colour = mix( colour, tones[ i ], smoothstep( -0.012, 0.004, under ) );
		colour = mix( colour, vec3( 0.82, 0.92, 0.95 ), crest * 0.55 );
	}
	return colour;
}

float gathered( vec2 ground ) {
	vec2 at = poolUv( ground );
	vec2 reach = cell * 2.0;
	float middle = texture2D( waves, at ).r;
	float around = texture2D( waves, at + vec2( reach.x, 0.0 ) ).r + texture2D( waves, at - vec2( reach.x, 0.0 ) ).r + texture2D( waves, at + vec2( 0.0, reach.y ) ).r + texture2D( waves, at - vec2( 0.0, reach.y ) ).r;
	float bend = ( around - 4.0 * middle ) * 90.0;
	return clamp( 1.0 / max( 0.22, abs( 1.0 + bend ) ) - 1.0, -0.6, 3.0 );
}
`;

const GLIMMER = /* glsl */ `
float low = smoothstep( 1.9, 0.15, vPlace.y ) * smoothstep( 0.02, 0.12, vPlace.y );
float glimmer = gathered( vec2( vPlace.x + vPlace.y * 0.3, -1.32 + vPlace.y * 1.05 ) ) * low + gathered( vPlace.xz ) * 0.35 * step( vPlace.y, 0.03 );
outgoingLight += diffuseColor.rgb * vec3( 1.0, 0.95, 0.82 ) * glimmer * mix( 0.34, 0.62, step( DOORWAY, vPlace.x ) );
#include <opaque_fragment>
`;

export class Water {
  readonly surface: Mesh<PlaneGeometry, ShaderMaterial>;
  private readonly target = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 2, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter });
  private readonly eye = new PerspectiveCamera();
  private readonly size = { value: new Vector2(1, 1) };
  private readonly tones = { value: Array.from({ length: LAYERS }, () => new Color(PALETTE.pool)) };
  private readonly levels = { value: new Array<number>(LAYERS).fill(HIGHEST) };
  private readonly clock = { value: 0 };
  private readonly risen = new Array<number>(LAYERS).fill(1);

  constructor(room: Mesh, waves: Waves) {
    const cell = { value: waves.cell };
    this.surface = new Mesh(new PlaneGeometry(40, 11).rotateX(-Math.PI / 2), new ShaderMaterial({
      uniforms: { mirror: { value: this.target.texture }, waves: waves.height, cell, size: this.size },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
    }));
    this.surface.position.set(0, POOL.level, 3.7);
    const material = room.material as MeshStandardMaterial;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.waves = waves.height;
      shader.uniforms.cell = cell;
      Object.assign(shader.uniforms, { tones: this.tones, levels: this.levels, clock: this.clock });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vPlace;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace = position;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n#define DOORWAY ${DOORWAY.toFixed(2)}\n#define WALL ${WALL.toFixed(2)}\n#define LAYERS ${LAYERS}\n${DANCE}`)
        .replace('#include <color_fragment>', '#include <color_fragment>\nif ( vPlace.x > DOORWAY ) diffuseColor.rgb = flooded( vPlace );')
        .replace('#include <opaque_fragment>', GLIMMER);
    };
  }

  paint(tone: string, instant: boolean): void {
    const { risen } = this;
    const tones = this.tones.value;
    tones.forEach((colour, i) => {
      if (instant || i === LAYERS - 1) colour.set(tone);
      else colour.copy(tones[i + 1]);
    });
    risen.shift();
    risen.push(0);
    if (instant) risen.fill(1);
    this.step(0);
  }

  step(dt: number): void {
    this.clock.value += dt;
    this.risen.forEach((share, i) => {
      this.risen[i] = Math.min(1, share + dt / FLOOD);
      this.levels.value[i] = MathUtils.lerp(LOWEST, HIGHEST, MathUtils.smoothstep(this.risen[i], 0, 1));
    });
  }

  resize(width: number, height: number): void {
    this.size.value.set(width, height);
    this.target.setSize(Math.ceil(width / 2), Math.ceil(height / 2));
  }

  reflect(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera): void {
    const { eye, target, surface } = this;
    eye.projectionMatrix.copy(camera.projectionMatrix);
    eye.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    eye.matrixAutoUpdate = false;
    eye.matrixWorldAutoUpdate = false;
    eye.matrixWorld.copy(FLIP).multiply(camera.matrixWorld).multiply(MIRRORED);
    eye.matrixWorldInverse.copy(eye.matrixWorld).invert();
    const { toneMapping } = renderer;
    const { background } = scene;
    scene.background = null;
    const refresh = renderer.shadowMap.autoUpdate;
    surface.visible = false;
    renderer.toneMapping = NoToneMapping;
    renderer.clippingPlanes = [SURFACE];
    renderer.setRenderTarget(target);
    renderer.setClearColor(0, 0);
    renderer.clear();
    renderer.render(scene, eye);
    renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate = refresh;
    renderer.clippingPlanes = [];
    renderer.toneMapping = toneMapping;
    surface.visible = true;
    scene.background = background;
  }

  dispose(): void {
    this.target.dispose();
    this.surface.geometry.dispose();
    this.surface.material.dispose();
  }
}
