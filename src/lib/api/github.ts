const REPO = /^https?:\/\/(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/i;

export function repoSlug(url?: string | null): string | null {
  const m = url?.trim().match(REPO);
  return m ? `${m[1]}/${m[2]}`.toLowerCase() : null;
}
