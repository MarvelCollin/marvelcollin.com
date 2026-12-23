import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';

const ID = 'virtual:asset-versions';
const RESOLVED = '\0' + ID;
const DIRS = ['shots', 'certs', 'logos', 'me', 'cv', 'videos'];
const ICON_LINK = /href="\/(favicon\.ico|favicon-96\.png|favicon\.svg|apple-touch-icon\.png|site\.webmanifest)"/g;

type Sizes = Record<string, { base: string; widths: number[] }>;

function hash(files: string[]): string {
  const h = createHash('sha1');
  for (const file of files) if (existsSync(file)) h.update(readFileSync(file));
  return h.digest('hex').slice(0, 8);
}

function versions(root: string): Record<string, string> {
  const pub = join(root, 'public');
  const sizes = JSON.parse(readFileSync(join(root, 'src/assets/image-sizes.json'), 'utf8')) as Sizes;
  const files = DIRS.filter((dir) => existsSync(join(pub, dir))).flatMap((dir) => readdirSync(join(pub, dir)).map((file) => `/${dir}/${file}`));
  const out: Record<string, string> = {};
  for (const url of new Set([...files, ...Object.keys(sizes)])) {
    const size = sizes[url];
    const variants = size ? size.widths.map((w) => join(pub, `${size.base}-${w}.webp`)) : [];
    out[url] = hash([join(pub, url), ...variants]);
  }
  return out;
}

export function assetVersions(): Plugin {
  let root = process.cwd();
  return {
    name: 'asset-versions',
    configResolved(config) {
      root = config.root;
    },
    resolveId(id) {
      return id === ID ? RESOLVED : undefined;
    },
    load(id) {
      return id === RESOLVED ? `export default ${JSON.stringify(versions(root))};` : undefined;
    },
    transformIndexHtml(html) {
      return html.replace(ICON_LINK, (_, file: string) => `href="/${file}?v=${hash([join(root, 'public', file)])}"`);
    },
  };
}
