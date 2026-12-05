import { Chapter } from '../../types/boardmate.ts';
import { storageManager } from './storageManager.ts';

const CACHE_TTL_MS = 1000 * 60 * 60 * 24;

export const chapterStorage = {
  getCached(userId: string): Chapter[] | null {
    return storageManager.get<Chapter[]>(`cache:${userId}:chapters`);
  },
  saveCached(userId: string, chapters: Chapter[]): void {
    storageManager.set(`cache:${userId}:chapters`, chapters, CACHE_TTL_MS);
  },
};
