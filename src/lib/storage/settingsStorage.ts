import { ThemePreference } from '../../types/boardmate.ts';
import { storageManager } from './storageManager.ts';

const THEME_KEY = 'ui:theme';
const RECENT_EXAMS_KEY = 'ui:recent_exams';
const ACTIVE_SESSION_KEY = 'ui:study_timer';

export interface ActiveTimerDraft {
  taskId: string;
  startedAtMs: number;
  accumulatedSeconds: number;
  isRunning: boolean;
}

export const settingsStorage = {
  getTheme(): ThemePreference {
    return storageManager.get<ThemePreference>(THEME_KEY) || 'light';
  },

  setTheme(theme: ThemePreference): void {
    storageManager.set(THEME_KEY, theme);
  },

  getRecentExamIds(): string[] {
    return storageManager.get<string[]>(RECENT_EXAMS_KEY) || [];
  },

  recordViewedExam(examId: string): void {
    const prev = this.getRecentExamIds().filter((id) => id !== examId);
    storageManager.set(RECENT_EXAMS_KEY, [examId, ...prev].slice(0, 6));
  },

  getDraft<T>(formName: string): T | null {
    return storageManager.get<T>(`draft:${formName}`);
  },

  saveDraft<T>(formName: string, data: T): void {
    storageManager.set(`draft:${formName}`, data, 1000 * 60 * 60 * 24);
  },

  clearDraft(formName: string): void {
    storageManager.remove(`draft:${formName}`);
  },

  getActiveTimer(): ActiveTimerDraft | null {
    return storageManager.get<ActiveTimerDraft>(ACTIVE_SESSION_KEY);
  },

  saveActiveTimer(timer: ActiveTimerDraft | null): void {
    if (!timer) {
      storageManager.remove(ACTIVE_SESSION_KEY);
    } else {
      storageManager.set(ACTIVE_SESSION_KEY, timer, 1000 * 60 * 60 * 12);
    }
  },
};
