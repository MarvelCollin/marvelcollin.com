import { BasicShadowMap, Color, MathUtils, Mesh, MeshStandardMaterial, NeutralToneMapping, Scene, Vector2, Vector3, WebGLRenderer } from 'three';
import { Act } from './act';
import { loadAssets } from './assets';
import { createSun, teachDaylight } from './daylight';
import { Dust } from './dust';
import { Hose } from './hose';
import { LIGHT, PALETTE, STAGE } from './layout';
import { Liquid } from './liquid';
import { Robot } from './robot';
import { createRoom } from './room';
import { mould, type Shape } from './shapes';
import { Follow } from './spring';
import { View } from './view';
import { Water } from './water';
import { POOL, Waves } from './waves';

export interface Scenery {
  away: number;
  tone: string;
  shape: string | null;
  flipped: boolean;
  covered: boolean;
  finale: boolean;
}

export interface LabOptions {
  calm: boolean;
  scene: () => Scenery;
  shapes: () => string[];
  onReady: () => void;
  onLost: () => void;
  onForce: (kilonewtons: number) => void;
  onLabel: (x: number, y: number) => void;
}

export interface Lab {
  press: (on: boolean) => void;
  calm: (on: boolean) => void;
  watch: (target: Element | null) => void;
  dispose: () => void;
}

const LEVELS = [2, 1.5, 1.25, 1];
const FOCUS_DEPTH = 2.4;
const PAN = 10;
const POOL_DEPTH = 0.3;
const HOPELESS = 0.1;
const STALL = 0.3;

function refreshInterval(): Promise<number> {
  return new Promise((done) => {
    let last = 0;
    let best = Infinity;
    let count = 0;
    const sample = (now: number) => {
      if (last) best = Math.min(best, now - last);
      last = now;
      if (++count < 12) requestAnimationFrame(sample);
      else done(best / 1000);
    };
    requestAnimationFrame(sample);
  });
}

async function settled(gl: WebGL2RenderingContext): Promise<void> {
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  if (!fence) return;
  while (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) await new Promise((done) => setTimeout(done, 16));
  gl.deleteSync(fence);
}

export async function createLab(canvas: HTMLCanvasElement, options: LabOptions): Promise<Lab> {
  const coarse = matchMedia('(pointer: coarse)').matches;
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
  const stop = new AbortController();
  const { signal } = stop;
  canvas.addEventListener('webglcontextlost', options.onLost, { signal });
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = BasicShadowMap;
  teachDaylight(coarse ? 12 : 20);

  const [{ model, ao, light, environment }, beat] = await Promise.all([loadAssets(renderer), refreshInterval(), document.fonts.load('900 40px "Marvel Sans"').catch(() => [])]);
  const budget = Math.max(0.024, beat * 1.45);
  const scene = new Scene();
  scene.background = new Color(PALETTE.room);
  const sun = createSun(coarse ? 1536 : 2560);
  const room = createRoom(light);
  scene.add(sun, sun.target, model, room);

  const plain = new MeshStandardMaterial({ color: '#15171a', roughness: 0.78, envMap: environment, envMapIntensity: LIGHT.around });
  model.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    node.castShadow = node.receiveShadow = true;
    node.frustumCulled = false;
    const material = node.material as MeshStandardMaterial;
    material.envMap = environment;
    material.envMapIntensity = material.name === 'letters' ? LIGHT.letters : LIGHT.around;
    if (material.name === 'letters') material.color.set(PALETTE.letters);
    if (material.name !== 'letters' && material.name !== 'spring') material.aoMap = ao;
  });

  const pick = (name: string) => {
    const node = model.getObjectByName(name);
    if (!node) throw new Error(`Lab part missing: ${name}`);
    return node;
  };
  pick('stand').position.set(STAGE.x, 0, STAGE.z);
  const robot = new Robot(model);
  const act = new Act(model, robot);
  act.onStrike = (force) => waves.ring(STAGE.x, STAGE.z, STAGE.radius + 0.05, force);
  const words = [pick('word_marvel'), pick('word_collin')];
  const view = new View(words, sun);
  const waves = new Waves();
  const water = new Water(room, waves);
  const liquid = new Liquid(coarse ? 180 : 384, sun.shadow.mapSize.y, renderer.extensions.has('EXT_color_buffer_float') && renderer.extensions.has('OES_texture_float_linear'), PAN);
  const dust = new Dust(coarse ? 260 : 620, sun);
  scene.add(water.surface, liquid.beads);
  const hoses = [-0.02, 0.02].map((shift) => new Hose(pick('hose_start'), pick('hose_end'), plain, 0.0125, shift));
  hoses.forEach((hose) => scene.add(hose.mesh));

  const pointer = { x: 0, y: 0, at: -Infinity, down: false, lastX: 0 };
  const hand = { x: 0, y: 0, vx: 0, vy: 0 };
  const shapes = new Map<string, Shape>();
  const palm = new Vector3();
  const drift = { x: new Follow(0, 0.5), y: new Follow(0, 0.5) };
  const focus = new Vector3();
  const buffer = new Vector2();
  const host = canvas.parentElement ?? canvas;
  let held = false;
  let calm = options.calm;
  let drip = 0;
  let density = 0;
  let level = 0;
  let resized = false;
  let slow = 0;
  let stalls = 0;
  let last = 0;
  let frame = 0;
  let visible = true;
  let shownForce = -1;
  let watched: Element | null = null;

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = host;
    if (!width || !height) return;
    if (devicePixelRatio !== density) {
      density = devicePixelRatio;
      level = LEVELS.findIndex((ratio) => ratio <= Math.max(1, Math.min(density, 2)));
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, LEVELS[level]));
    renderer.setSize(width, height, false);
    renderer.getDrawingBufferSize(buffer);
    water.resize(buffer.x, buffer.y);
    dust.resize(buffer.y);
    view.resize(width, height, parseFloat(getComputedStyle(host).paddingLeft));
    liquid.resize(buffer.x, buffer.y, renderer.getPixelRatio(), view.span(POOL_DEPTH));
    const label = view.atHome(STAGE.x + 0.27, STAGE.top + 0.5, STAGE.z);
    options.onLabel(label.x, label.y);
  };

  const local = (event: PointerEvent) => {
    const box = host.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top, width: box.width, height: box.height };
  };

  addEventListener('pointermove', (event) => {
    const { x, y, width, height } = local(event);
    pointer.x = MathUtils.clamp((x / width) * 2 - 1, -1, 1);
    pointer.y = MathUtils.clamp(1 - (y / height) * 2, -1, 1);
    pointer.at = performance.now();
    if (pointer.down) act.nudge((event.clientX - pointer.lastX) * 0.06);
    pointer.lastX = event.clientX;
    canvas.style.cursor = view.pan < 0.1 && view.overPart(x, y) ? 'grab' : '';
  }, { signal, passive: true });

  canvas.addEventListener('pointerdown', (event) => {
    const { x, y } = local(event);
    if (view.pan > PAN / 2 && !calm) {
      view.focus((x / host.clientWidth) * 2 - 1, 1 - (y / host.clientHeight) * 2, POOL_DEPTH, palm);
      liquid.shatter(palm.x, palm.y);
    }
    if (view.pan > 0.1 || !view.overPart(x, y)) return;
    pointer.down = true;
    pointer.lastX = event.clientX;
  }, { signal });

  for (const type of ['pointerup', 'pointercancel', 'blur'] as const) {
    addEventListener(type, () => {
      pointer.down = false;
    }, { signal });
  }

  const giveUp = () => queueMicrotask(() => {
    options.onLost();
    renderer.forceContextLoss();
  });

  const measure = (elapsed: number) => {
    stalls = elapsed > STALL ? stalls + 1 : 0;
    if (stalls === 6) giveUp();
    slow = elapsed > budget ? slow + MathUtils.clamp(elapsed / budget - 1, 1, 8) : Math.max(0, slow - 0.5);
    if (slow <= 40) return;
    slow = 0;
    if (level < LEVELS.length - 1) {
      level += 1;
      resize();
    } else if (!liquid.thin() && elapsed > HOPELESS) giveUp();
  };

  let casting: { name: string; work: ReturnType<typeof mould> } | null = null;

  const cast = (budget: number) => {
    const end = performance.now() + budget;
    while (casting) {
      const { value, done } = casting.work.next();
      if (done) {
        shapes.set(casting.name, value);
        casting = null;
        return;
      }
      if (performance.now() > end) return;
    }
  };

  const prepare = () => {
    if (!casting) {
      const name = options.shapes().find((name) => !shapes.has(name));
      if (name) casting = { name, work: mould(name, liquid.count) };
    }
    cast(2);
  };

  const shapeNamed = (name: string | null): Shape | null => {
    if (!name) return null;
    for (;;) {
      const known = shapes.get(name);
      if (known) return known;
      if (casting?.name !== name) casting = { name, work: mould(name, liquid.count) };
      cast(Infinity);
    }
  };

  const stir = (now: number, dt: number) => {
    drip -= dt;
    if (drip < 0) {
      drip = 0.09 + Math.random() * 0.12;
      waves.touch(view.pan - 3.4 + Math.random() * 6.8, -1.2 + Math.random() * 2.6, 0.16, 0.0022);
    }
    view.focus(pointer.x, pointer.y, POOL_DEPTH, palm);
    const blend = Math.min(1, dt * 14);
    hand.vx += ((palm.x - hand.x) / dt - hand.vx) * blend;
    hand.vy += ((palm.y - hand.y) / dt - hand.vy) * blend;
    hand.x = palm.x;
    hand.y = palm.y;
    const speed = Math.hypot(hand.vx, hand.vy);
    const ground = view.ground(pointer.x, pointer.y, POOL.level, palm);
    if (ground && speed > 0.05 && now - pointer.at < 300) waves.touch(ground.x, ground.z, 0.13, Math.min(speed, 4) * 0.0032);
  };

  let scenery = options.scene();
  let tone = '';
  let unseen = true;

  const flood = () => {
    if (scenery.tone !== tone) {
      tone = scenery.tone;
      water.paint(tone, unseen || calm);
      liquid.paint(tone);
      if (unseen) liquid.drain();
    }
    unseen = false;
  };

  const travel = () => {
    const { away, shape, finale } = scenery;
    flood();
    words.forEach((word) => (word.visible = !finale));
    if (finale) {
      view.pan = 0;
      liquid.form(null);
      return;
    }
    view.pan = MathUtils.smootherstep(away, 0.06, 0.82) * PAN;
    liquid.form(shapeNamed(shape));
  };

  const paint = () => {
    hoses.forEach((hose) => hose.update());
    liquid.haunt(true);
    water.reflect(renderer, scene, view.camera);
    liquid.haunt(false);
    renderer.shadowMap.autoUpdate = false;
    renderer.render(scene, view.camera);
    renderer.shadowMap.autoUpdate = true;
    if (liquid.active) liquid.composite(renderer, view.camera);
    renderer.autoClear = false;
    renderer.render(dust.motes, view.camera);
    renderer.autoClear = true;
  };

  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    const elapsed = (now - last) / 1000;
    last = now;
    scenery = options.scene();
    if (!visible || scenery.covered) {
      unseen = true;
      return;
    }
    if (elapsed <= 0) return;
    if (resized || devicePixelRatio !== density) {
      resized = false;
      resize();
    }
    const dt = Math.min(elapsed, 1 / 24);
    measure(elapsed);
    if (watched) {
      const box = watched.getBoundingClientRect();
      const frame = host.getBoundingClientRect();
      pointer.x = MathUtils.clamp(((box.left + box.width * 0.7 - frame.left) / frame.width) * 2 - 1, -1, 1);
      pointer.y = MathUtils.clamp(1 - ((box.top + box.height / 2 - frame.top) / frame.height) * 2, -1, 1);
      pointer.at = now;
    }
    const alert = now - pointer.at < 4500 && !calm && view.pan < 1;
    travel();
    view.look(drift.x.step(calm ? 0 : pointer.x, dt), drift.y.step(calm ? 0 : pointer.y, dt));
    act.step(dt, held || pointer.down, alert ? view.focus(pointer.x, pointer.y, FOCUS_DEPTH, focus) : null);
    if (!calm) stir(now, dt);
    liquid.still = calm;
    liquid.step(renderer, dt, view.pool(POOL_DEPTH, scenery.flipped), drift.x.value, !calm && now - pointer.at < 2500 ? hand : null);
    if (!calm) dust.step(dt, view.camera, view.focus(pointer.x, pointer.y, POOL_DEPTH, palm), now - pointer.at < 400 ? Math.hypot(hand.vx, hand.vy) : 0);
    prepare();
    waves.step(renderer, dt, liquid.active && !calm ? liquid.rain : null);
    water.step(dt);
    paint();
    const force = held || pointer.down ? Math.round(act.force * 10) / 10 : 0;
    if (force !== shownForce) options.onForce((shownForce = force));
  };

  const sizes = new ResizeObserver(() => {
    resized = true;
  });
  sizes.observe(host);
  const sight = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
  });
  sight.observe(host);
  resize();
  act.still = calm;
  if (calm || scenery.away > 0.5) act.settle();
  travel();
  await renderer.compileAsync(scene, view.camera);
  liquid.warm(renderer, view.pool(POOL_DEPTH, false));
  waves.step(renderer, 0, liquid.rain);
  liquid.composite(renderer, view.camera);
  paint();
  await settled(renderer.getContext() as WebGL2RenderingContext);
  options.onReady();
  if (!(import.meta.env.DEV && new URLSearchParams(location.search).has('still'))) {
    last = performance.now();
    frame = requestAnimationFrame(draw);
  }

  return {
    press: (on) => {
      held = on;
    },
    watch: (target) => {
      watched = target;
    },
    calm: (on) => {
      calm = on;
      act.still = on;
    },
    dispose: () => {
      stop.abort();
      cancelAnimationFrame(frame);
      sizes.disconnect();
      sight.disconnect();
      environment.dispose();
      waves.dispose();
      water.dispose();
      liquid.dispose();
      dust.dispose();
      renderer.dispose();
    },
  };
}
