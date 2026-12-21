import type { Project } from '../types/content';

export const isVideo = (url: string) => /\.mp4$/i.test(url);

export const videoOf = (p: Project) => p.images?.find(isVideo);

export const cardVideo = (url: string) => url.replace(/\.mp4$/i, '-card.mp4');

export const phoneVideo = (url: string) => url.replace(/\.mp4$/i, '-phone.mp4');
