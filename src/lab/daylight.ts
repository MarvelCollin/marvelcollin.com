import { DirectionalLight, ShaderChunk, Vector3 } from 'three';
import { LIGHT, WALL } from './layout';

const FRAME = { width: 5.4, height: 4.2 };
const PENUMBRA = 0.0115;

export const WINDOW = /* glsl */ `
float paneEdge( float at ) {
	return smoothstep( -0.062, 0.062, at );
}

float paneRow( float at, float count, float pane, float bar ) {
	float pitch = pane + bar;
	float light = 0.0;
	for ( float i = 0.0; i < count; i += 1.0 ) {
		float start = bar + i * pitch;
		light += paneEdge( at - start ) - paneEdge( at - start - pane );
	}
	return light;
}

float windowLight( vec3 coord ) {
	vec2 at = ( coord.xy - 0.5 ) * vec2( ${FRAME.width.toFixed(2)}, ${FRAME.height.toFixed(2)} );
	return paneRow( at.x + 2.25, 4.0, 1.0, 0.1 ) * paneRow( at.y + 1.49, 3.0, 0.86, 0.1 );
}
`;

const SOFT_SHADOW = /* glsl */ `
float shadowNoise( vec2 position ) {
	return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
}

vec2 shadowDisk( int index, float count, float turn ) {
	float radius = sqrt( ( float( index ) + 0.5 ) / count );
	float angle = float( index ) * 2.399963229728653 + turn;
	return vec2( cos( angle ), sin( angle ) ) * radius;
}

float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
	vec3 coord = shadowCoord.xyz / shadowCoord.w;
	float open = windowLight( coord );
	if ( open <= 0.0 ) return 0.0;
	coord.z += shadowBias;
	if ( coord.x < 0.0 || coord.x > 1.0 || coord.y < 0.0 || coord.y > 1.0 || coord.z > 1.0 ) return open;
	float turn = shadowNoise( gl_FragCoord.xy ) * 6.2831853;
	vec2 scale = vec2( 1.0, ${(FRAME.width / FRAME.height).toFixed(4)} );
	float blockers = 0.0;
	float depth = 0.0;
	for ( int i = 0; i < 10; i ++ ) {
		float near = textureLod( shadowMap, coord.xy + shadowDisk( i, 10.0, turn ) * shadowRadius * 0.5 * scale, 0.0 ).r;
		if ( near < coord.z ) {
			blockers += 1.0;
			depth += near;
		}
	}
	if ( blockers < 0.5 ) return open;
	float spread = max( ( coord.z - depth / blockers ) * shadowRadius, 0.6 / shadowMapSize.x );
	float lit = 0.0;
	for ( int i = 0; i < SHADOW_TAPS; i ++ ) {
		lit += step( coord.z, textureLod( shadowMap, coord.xy + shadowDisk( i, float( SHADOW_TAPS ), turn ) * spread * scale, 0.0 ).r );
	}
	return open * lit / float( SHADOW_TAPS );
}
`;

export function teachDaylight(taps: number): void {
  const source = ShaderChunk.shadowmap_pars_fragment;
  if (source.includes('windowLight(')) return;
  const body = source.lastIndexOf('float getShadow(');
  const end = source.indexOf('return mix(', body);
  const close = source.indexOf('}', end) + 1;
  if (body < 0 || end < 0) throw new Error('Shadow chunk layout changed');
  ShaderChunk.tonemapping_pars_fragment = ShaderChunk.tonemapping_pars_fragment.replace('Desaturation = 0.15', 'Desaturation = 0.04');
  ShaderChunk.shadowmap_pars_fragment =
    source.slice(0, body) + `#define SHADOW_TAPS ${taps}\n${WINDOW}${SOFT_SHADOW}` + source.slice(close);
}

export function createSun(mapSize: number): DirectionalLight {
  const sun = new DirectionalLight('#fff3df', LIGHT.sun);
  const toward = new Vector3(-0.5, -0.4, -0.78).normalize();
  sun.target.position.set(0, 1.7, -WALL);
  sun.position.copy(sun.target.position).addScaledVector(toward, -7);
  sun.castShadow = true;
  const { shadow } = sun;
  shadow.mapSize.set(mapSize, Math.round((mapSize * FRAME.height) / FRAME.width));
  shadow.camera.left = -FRAME.width / 2;
  shadow.camera.right = FRAME.width / 2;
  shadow.camera.top = FRAME.height / 2;
  shadow.camera.bottom = -FRAME.height / 2;
  shadow.camera.near = 1;
  shadow.camera.far = 9.5;
  shadow.bias = -0.0009;
  shadow.normalBias = 0.004;
  shadow.radius = (PENUMBRA * 8.5) / FRAME.width;
  return sun;
}
