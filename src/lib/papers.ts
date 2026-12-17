import type { Paper, Project } from '../types/content';
import { repoSlug } from './api/github';

export function paperAnchor(paper: Paper): string {
  return 'paper-' + paper.slug;
}

export function workFor(paper: Paper, works: Project[]): Project | undefined {
  const repo = repoSlug(paper.repo);
  return repo ? works.find((w) => repoSlug(w.repo) === repo) : undefined;
}
