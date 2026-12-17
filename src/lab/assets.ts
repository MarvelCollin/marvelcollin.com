import { EquirectangularReflectionMapping, Object3D, PMREMGenerator, SRGBColorSpace, Texture, TextureLoader, type WebGLRenderer } from 'three';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import aoUrl from './assets/ao.webp?url';
import labUrl from './assets/lab.glb?url';
import lightUrl from './assets/light.webp?url';
import roomUrl from './assets/room.exr?url';

export interface LabAssets {
  model: Object3D;
  ao: Texture;
  light: Texture;
  environment: Texture;
}

export async function loadAssets(renderer: WebGLRenderer): Promise<LabAssets> {
  const textures = new TextureLoader();
  const models = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [gltf, ao, light, panorama] = await Promise.all([
    models.loadAsync(labUrl),
    textures.loadAsync(aoUrl),
    textures.loadAsync(lightUrl),
    new EXRLoader().loadAsync(roomUrl),
  ]);
  ao.flipY = false;
  light.colorSpace = SRGBColorSpace;
  panorama.mapping = EquirectangularReflectionMapping;
  const generator = new PMREMGenerator(renderer);
  const environment = generator.fromEquirectangular(panorama).texture;
  generator.dispose();
  panorama.dispose();
  return { model: gltf.scene, ao, light, environment };
}
