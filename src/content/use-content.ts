import { useContext } from 'react';
import type { ContentState } from '../types/content';
import { ContentContext } from './context';

export function useContent(): ContentState {
  const ctx = useContext(ContentContext);
  if (!ctx) throw new Error('useContent must be used within ContentProvider');
  return ctx;
}
