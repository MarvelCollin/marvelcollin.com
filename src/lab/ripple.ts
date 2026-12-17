const WIDTH = 160;
const HEIGHT = 90;

const VERTEX = `#version 300 es
in vec2 corner;
out vec2 at;
void main() {
	at = corner * 0.5 + 0.5;
	gl_Position = vec4( corner, 0.0, 1.0 );
}
`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D before;
uniform sampler2D after;
uniform sampler2D waves;
uniform vec2 beforeSize;
uniform vec2 afterSize;
uniform vec2 drop;
uniform float spread;
in vec2 at;
out vec4 colour;

vec2 fit( vec2 uv, vec2 size ) {
	float ratio = ( size.x / size.y ) / ${(WIDTH / HEIGHT).toFixed(5)};
	vec2 scale = ratio > 1.0 ? vec2( 1.0 / ratio, 1.0 ) : vec2( 1.0, ratio );
	return vec2( ( uv.x - 0.5 ) * scale.x + 0.5, ( 1.0 - uv.y ) * scale.y );
}

float height( vec2 uv ) {
	return texture( waves, uv ).r;
}

void main() {
	vec2 cell = vec2( 1.0 / ${WIDTH}.0, 1.0 / ${HEIGHT}.0 );
	vec2 slope = vec2( height( at + vec2( cell.x, 0.0 ) ) - height( at - vec2( cell.x, 0.0 ) ), height( at + vec2( 0.0, cell.y ) ) - height( at - vec2( 0.0, cell.y ) ) );
	vec2 bent = clamp( at - slope * 0.055, 0.002, 0.998 );
	float reach = length( ( at - drop ) * vec2( ${(WIDTH / HEIGHT).toFixed(5)}, 1.0 ) ) + slope.x * 0.12;
	float shown = smoothstep( spread, spread - 0.05, reach );
	vec3 seen = mix( texture( before, fit( bent, beforeSize ) ).rgb, texture( after, fit( bent, afterSize ) ).rgb, shown );
	vec3 normal = normalize( vec3( - slope * 1.6, 1.0 ) );
	float shine = pow( max( 0.0, dot( normal, normalize( vec3( 0.42, 0.5, 0.76 ) ) ) ), 24.0 ) - pow( 0.76, 24.0 );
	float shade = dot( slope, vec2( 0.55, 0.65 ) );
	colour = vec4( seen * ( 1.0 - clamp( shade, - 0.12, 0.3 ) ) + max( 0.0, shine ) * 0.55, 1.0 );
}
`;

interface Picture {
  texture: WebGLTexture;
  width: number;
  height: number;
}

export interface RipplePicture {
  show: (source: TexImageSource, width: number, height: number) => void;
  refresh: (source: TexImageSource, width: number, height: number) => void;
  touch: (x: number, y: number, force: number) => void;
  step: (dt: number) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

export function createRipplePicture(canvas: HTMLCanvasElement): RipplePicture | null {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false });
  if (!gl || !gl.getExtension('OES_texture_float_linear')) return null;

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const corners = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'corner');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

  const place = (name: string) => gl.getUniformLocation(program, name);
  const [beforeSize, afterSize, drop, spread] = ['beforeSize', 'afterSize', 'drop', 'spread'].map(place);
  ['before', 'after', 'waves'].forEach((name, unit) => gl.uniform1i(place(name), unit));

  const texture = () => {
    const made = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, made);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
    return made;
  };
  const picture = (): Picture => {
    const made = texture();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([223, 230, 233, 255]));
    return { texture: made, width: 1, height: 1 };
  };

  let before = picture();
  let after = picture();
  const surface = texture();
  let now = new Float32Array(WIDTH * HEIGHT);
  let last = new Float32Array(WIDTH * HEIGHT);
  const start = { x: 0.5, y: 0.5 };
  let radius = 9;
  let owed = 0;

  const load = (target: Picture, source: TexImageSource, width: number, height: number) => {
    gl.bindTexture(gl.TEXTURE_2D, target.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    target.width = width;
    target.height = height;
  };

  const touch = (x: number, y: number, force: number) => {
    const middleX = x * WIDTH;
    const middleY = y * HEIGHT;
    for (let row = Math.max(1, Math.floor(middleY - 7)); row < Math.min(HEIGHT - 1, middleY + 7); row++) {
      for (let column = Math.max(1, Math.floor(middleX - 7)); column < Math.min(WIDTH - 1, middleX + 7); column++) {
        const far = ((column - middleX) ** 2 + (row - middleY) ** 2) / 12;
        now[row * WIDTH + column] -= force * Math.exp(-far);
      }
    }
  };

  const flow = () => {
    for (let row = 1; row < HEIGHT - 1; row++) {
      for (let column = 1; column < WIDTH - 1; column++) {
        const i = row * WIDTH + column;
        const around = now[i - 1] + now[i + 1] + now[i - WIDTH] + now[i + WIDTH];
        last[i] = (now[i] * 2 - last[i] + (around - 4 * now[i]) * 0.24) * 0.982;
      }
    }
    [now, last] = [last, now];
  };

  return {
    touch,
    show: (source, width, height) => {
      [before, after] = [after, before];
      load(after, source, width, height);
      radius = 0;
    },
    refresh: (source, width, height) => load(after, source, width, height),
    resize: (width, height) => {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    },
    step: (dt) => {
      owed = Math.min(owed + dt, 0.05);
      while (owed > 1 / 60) {
        flow();
        owed -= 1 / 60;
      }
      radius = Math.min(9, radius + dt * 2.6);
      [before, after].forEach(({ texture: shown }, unit) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, shown);
      });
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, surface);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, WIDTH, HEIGHT, 0, gl.RED, gl.FLOAT, now);
      gl.uniform2f(beforeSize, before.width, before.height);
      gl.uniform2f(afterSize, after.width, after.height);
      gl.uniform2f(drop, start.x, start.y);
      gl.uniform1f(spread, radius);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.activeTexture(gl.TEXTURE3);
    },
    dispose: () => {
      for (const made of [before.texture, after.texture, surface]) gl.deleteTexture(made);
      gl.deleteBuffer(corners);
      gl.deleteProgram(program);
    },
  };
}
