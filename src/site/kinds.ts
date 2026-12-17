import { WORK_TAGS } from '../content/tags';
import { WORK_TYPES } from '../content/work-types';
import type { Project } from '../types/content';
import { plain } from './plain';

export interface Kind {
  key: string;
  label: string;
  holds: (work: Project) => boolean;
}

const isStorefront = (work: Project) => /^(WordPress|Shopify)/.test(WORK_TYPES[work.slug] ?? '');

export const KINDS: Kind[] = [
  { key: 'all', label: 'All', holds: () => true },
  ...WORK_TAGS.map(({ key, label }) => ({ key, label, holds: (work: Project) => work.tag === key && !isStorefront(work) })),
  { key: 'storefront', label: 'WordPress and Shopify', holds: isStorefront },
];

export function craftOf(work: Project): string {
  return plain(WORK_TYPES[work.slug] ?? work.stack).split(', ').slice(0, 3).join(', ');
}
