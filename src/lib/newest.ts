import type { Project } from '../types/content';
import { span } from './tenure';

const latest = (work: Project) => span(work.year)?.to ?? 0;

export function newestFirst(works: Project[]): Project[] {
  return [...works].sort((a, b) => latest(b) - latest(a) || Number(b.num) - Number(a.num));
}
