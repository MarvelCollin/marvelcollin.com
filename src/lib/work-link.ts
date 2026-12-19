const WORK = '/work/';
const PAPER = '/paper/';
const LEGACY_HASH = /^#(\/(?:work|paper)\/[a-z0-9-]+)\/?$/;

export const HOME = '/';

export function workHref(slug: string): string {
  return WORK + slug;
}

export function paperHref(slug: string): string {
  return PAPER + slug;
}

function slugAfter(prefix: string, pathname: string): string | null {
  if (!pathname.startsWith(prefix)) return null;
  const slug = pathname.slice(prefix.length).replace(/\/$/, '');
  return slug && !slug.includes('/') ? slug : null;
}

export const workSlugOf = (pathname: string) => slugAfter(WORK, pathname);
export const paperSlugOf = (pathname: string) => slugAfter(PAPER, pathname);
export const isRoute = (pathname: string) => !!(workSlugOf(pathname) || paperSlugOf(pathname));

export function pathFromLegacyHash(hash: string): string | null {
  return LEGACY_HASH.exec(hash)?.[1] ?? null;
}
