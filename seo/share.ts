import { mkdir } from 'node:fs/promises';
import { join, parse } from 'node:path';
import sharp from 'sharp';

export const OG_IMAGE = '/img/og/marvel-collin-lab-1200x630.png';

const SHOT = /^\/shots\/.+\.(png|jpe?g|webp)$/i;
const FOLDER = '/img/share';

export function shareImage(url: string | undefined): string {
  if (!url) return OG_IMAGE;
  return SHOT.test(url) ? `${FOLDER}/${parse(url).name}.jpg` : url;
}

export async function writeShareImages(root: string, outDir: string, urls: (string | undefined)[]): Promise<number> {
  const shots = [...new Set(urls)].filter((url): url is string => !!url && SHOT.test(url));
  await mkdir(join(outDir, FOLDER), { recursive: true });
  await Promise.all(
    shots.map((url) => sharp(join(root, 'media', url)).resize({ width: 1200, withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toFile(join(outDir, shareImage(url)))),
  );
  return shots.length;
}
