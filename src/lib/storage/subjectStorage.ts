import { Subject } from '../../types/boardmate.ts';
import { storageManager } from './storageManager.ts';

const CACHE_TTL_MS = 1000 * 60 * 60 * 24;

export const subjectStorage = {
  getCached(userId: string): Subject[] | null {
    return storageManager.get<Subject[]>(`cache:${userId}:subjects`);
  },
  saveCached(userId: string, subjects: Subject[]): void {
    storageManager.set(`cache:${userId}:subjects`, subjects, CACHE_TTL_MS);
  },
};
