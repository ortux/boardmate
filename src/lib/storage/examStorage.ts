import { Examination } from '../../types/boardmate.ts';
import { storageManager } from './storageManager.ts';

const CACHE_TTL_MS = 1000 * 60 * 60 * 24;

export const examStorage = {
  getCached(userId: string): Examination[] | null {
    return storageManager.get<Examination[]>(`cache:${userId}:exams`);
  },
  saveCached(userId: string, exams: Examination[]): void {
    storageManager.set(`cache:${userId}:exams`, exams, CACHE_TTL_MS);
  },
};
