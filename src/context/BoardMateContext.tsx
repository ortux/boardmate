import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { toast } from 'sonner';
import {
  apiFetch,
  downloadIcsFromApi,
  setDynamicTokenProvider,
  setMemoryAccessToken,
} from '../lib/api.ts';
import { firebaseAuth, googleAuthProvider } from '../lib/firebase.ts';
import { generateIcsCalendar, triggerIcsDownload } from '../lib/ics.ts';
import {
  READINESS_DISCLAIMER,
  calculateSubjectReadiness,
  computeStreakFromDates,
  diffDays,
  generateDailyStudyPlanDraft,
  generateSmartWarnings,
  getTodayIso,
} from '../lib/plannerEngine.ts';
import { EXAM_PRESETS } from '../lib/presets.ts';
import { cacheManager } from '../lib/storage/cacheManager.ts';
import { chapterStorage } from '../lib/storage/chapterStorage.ts';
import { demoStore } from '../lib/storage/demoStore.ts';
import { examStorage } from '../lib/storage/examStorage.ts';
import { settingsStorage } from '../lib/storage/settingsStorage.ts';
import { subjectStorage } from '../lib/storage/subjectStorage.ts';
import {
  Chapter,
  ChapterStatus,
  DashboardAnalytics,
  Examination,
  ImportantDate,
  NotificationItem,
  StudentProfile,
  StudyPlan,
  StudySession,
  StudyTask,
  StudyTaskStatus,
  Subject,
  ThemePreference,
  User,
  UserSettings,
} from '../types/boardmate.ts';

export type AuthMode = 'loading' | 'unauthenticated' | 'authenticated' | 'demo';

interface BoardMateContextValue {
  mode: AuthMode;
  isOnline: boolean;
  pendingSyncCount: number;
  loadingData: boolean;
  user: User | null;
  profile: StudentProfile | null;
  settings: UserSettings;
  theme: ThemePreference;
  resolvedDark: boolean;
  subjects: Subject[];
  exams: Examination[];
  events: ImportantDate[];
  chapters: Chapter[];
  studyPlan: StudyPlan | null;
  completedHistory: StudyTask[];
  notifications: NotificationItem[];
  analytics: DashboardAnalytics;

  setTheme: (theme: ThemePreference) => void;
  refreshAll: () => Promise<void>;

  // Auth actions
  register: (payload: { name: string; email: string; password: string; timezone?: string }) => Promise<boolean>;
  login: (payload: { email: string; password: string }) => Promise<boolean>;
  loginWithGoogle: () => Promise<boolean>;
  enterDemoMode: () => void;
  resetDemoWorkspace: () => void;
  logout: () => Promise<void>;

  // Profile & Settings
  saveProfile: (data: StudentProfile & { name?: string; timezone?: string }) => Promise<boolean>;
  saveSettings: (data: Partial<UserSettings>) => Promise<boolean>;

  // Subjects
  createSubject: (data: { name: string; subjectCode: string; color: string }) => Promise<Subject | null>;
  updateSubject: (id: string, data: { name: string; subjectCode: string; color: string }) => Promise<boolean>;
  deleteSubject: (id: string) => Promise<boolean>;

  // Examinations
  createExam: (data: Omit<Examination, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Examination | null>;
  updateExam: (id: string, data: Omit<Examination, 'id' | 'createdAt' | 'updatedAt'>) => Promise<boolean>;
  duplicateExam: (id: string) => Promise<boolean>;
  deleteExam: (id: string) => Promise<boolean>;
  applyPreset: (presetId: string, startDate?: string) => Promise<boolean>;

  // Important Dates
  createEvent: (data: Omit<ImportantDate, 'id' | 'createdAt' | 'updatedAt'>) => Promise<boolean>;
  updateEvent: (id: string, data: Omit<ImportantDate, 'id' | 'createdAt' | 'updatedAt'>) => Promise<boolean>;
  deleteEvent: (id: string) => Promise<boolean>;

  // Chapters
  createChapter: (
    subjectId: string,
    data: Omit<Chapter, 'id' | 'subjectId' | 'createdAt' | 'updatedAt' | 'completedAt' | 'position'>
  ) => Promise<boolean>;
  updateChapter: (
    id: string,
    data: Omit<Chapter, 'id' | 'subjectId' | 'createdAt' | 'updatedAt' | 'completedAt' | 'position'>
  ) => Promise<boolean>;
  toggleChapterStatus: (id: string, status: ChapterStatus) => Promise<boolean>;
  reorderChapters: (subjectId: string, chapterIds: string[]) => Promise<boolean>;
  deleteChapter: (id: string) => Promise<boolean>;

  // Study Plan
  regenerateStudyPlan: () => Promise<boolean>;
  addCustomStudyTask: (data: {
    subjectId?: string | null;
    chapterId?: string | null;
    title: string;
    description?: string;
    taskType?: StudyTask['taskType'];
    durationMinutes: number;
  }) => Promise<boolean>;
  updateStudyTask: (
    taskId: string,
    data: { status?: StudyTaskStatus; durationMinutes?: number; elapsedSeconds?: number; title?: string }
  ) => Promise<boolean>;

  // Notifications
  markNotificationRead: (id: string, isRead: boolean) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  dismissNotification: (id: string) => Promise<void>;

  // Calendar Export
  exportIcs: (examId?: string) => Promise<void>;
}

const DEFAULT_SETTINGS: UserSettings = {
  theme: 'light',
  notificationsEnabled: true,
  reminderPreferences: {
    examReminders: true,
    importantDateReminders: true,
    chapterDeadlines: true,
    dailyStudyReminder: true,
    incompletePlanWarnings: true,
    reminderLeadDays: 3,
    dailyReminderTime: '08:00',
  },
};

const BoardMateContext = createContext<BoardMateContextValue | null>(null);

function computeLocalAnalytics(params: {
  profile: StudentProfile | null;
  subjects: Subject[];
  exams: Examination[];
  chapters: Chapter[];
  sessions: StudySession[];
  serverAnalytics: DashboardAnalytics | null;
}): DashboardAnalytics {
  if (params.serverAnalytics) return params.serverAnalytics;

  const todayIso = getTodayIso();
  const { subjects, exams, chapters, sessions, profile } = params;
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  const subjectReadiness = subjects.map((subject) =>
    calculateSubjectReadiness(
      subject,
      chapters.filter((c) => c.subjectId === subject.id),
      exams.filter((e) => e.subjectId === subject.id),
      todayIso
    )
  );

  const totalChapters = chapters.length;
  const completedChapters = chapters.filter((c) => c.status === 'completed').length;
  const pendingChapters = totalChapters - completedChapters;
  const overallProgressPercent =
    totalChapters > 0 ? Math.round((completedChapters / totalChapters) * 100) : 0;
  const overallReadinessScore =
    subjectReadiness.length > 0
      ? Math.round(subjectReadiness.reduce((sum, r) => sum + r.readinessScore, 0) / subjectReadiness.length)
      : 0;

  const missedDeadlines = chapters
    .filter((c) => c.status !== 'completed' && c.targetDate && diffDays(todayIso, c.targetDate) < 0)
    .map((c) => ({
      chapterId: c.id,
      subjectId: c.subjectId,
      subjectName: subjectMap.get(c.subjectId)?.name || 'Subject',
      title: c.title,
      targetDate: c.targetDate!,
      daysOverdue: Math.abs(diffDays(todayIso, c.targetDate!)),
    }))
    .sort((a, b) => b.daysOverdue - a.daysOverdue);

  const streak = computeStreakFromDates(
    sessions.map((s) => s.startTime.slice(0, 10)),
    todayIso
  );

  const now = new Date();
  const dailyStudyHours: DashboardAnalytics['dailyStudyHours'] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const iso = getTodayIso(d);
    const mins = sessions
      .filter((s) => s.startTime.slice(0, 10) === iso)
      .reduce((sum, s) => sum + s.durationMinutes, 0);
    dailyStudyHours.push({
      date: iso,
      label: d.toLocaleDateString('en-US', { weekday: 'short' }),
      minutes: mins,
      hours: Number((mins / 60).toFixed(2)),
    });
  }

  const weeklyActivity: DashboardAnalytics['weeklyActivity'] = [3, 2, 1, 0].map((weeksAgo) => {
    const end = new Date(now);
    end.setDate(now.getDate() - weeksAgo * 7);
    const start = new Date(end);
    start.setDate(end.getDate() - 6);
    const startIso = getTodayIso(start);
    const endIso = getTodayIso(end);
    const matching = sessions.filter((s) => {
      const d = s.startTime.slice(0, 10);
      return d >= startIso && d <= endIso;
    });
    return {
      week: weeksAgo === 0 ? 'This Week' : `${weeksAgo}w ago`,
      minutes: matching.reduce((sum, s) => sum + s.durationMinutes, 0),
      tasksCompleted: matching.length,
    };
  });

  const warnings = generateSmartWarnings({
    exams,
    subjects,
    chapters,
    dailyStudyHours: profile?.dailyStudyHours || 4,
    todayIso,
  });

  return {
    overallProgressPercent,
    overallReadinessScore,
    totalSubjects: subjects.length,
    totalChapters,
    completedChapters,
    pendingChapters,
    overdueChapters: missedDeadlines.length,
    missedDeadlines,
    streak,
    subjectReadiness,
    dailyStudyHours,
    weeklyActivity,
    warnings,
    readinessDisclaimer: READINESS_DISCLAIMER,
  };
}

export const BoardMateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setMode] = useState<AuthMode>('loading');
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(0);
  const [loadingData, setLoadingData] = useState<boolean>(false);

  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [theme, setThemeState] = useState<ThemePreference>(() => settingsStorage.getTheme());
  const [resolvedDark, setResolvedDark] = useState<boolean>(false);

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [exams, setExams] = useState<Examination[]>([]);
  const [events, setEvents] = useState<ImportantDate[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [studyPlan, setStudyPlan] = useState<StudyPlan | null>(null);
  const [completedHistory, setCompletedHistory] = useState<StudyTask[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [serverAnalytics, setServerAnalytics] = useState<DashboardAnalytics | null>(null);

  // Sync theme to document.documentElement (.dark class)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && media.matches);
      setResolvedDark(dark);
      document.documentElement.classList.toggle('dark', dark);
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);

  const setTheme = useCallback(
    (next: ThemePreference) => {
      setThemeState(next);
      settingsStorage.setTheme(next);
      setSettings((prev) => ({ ...prev, theme: next }));
      if (mode === 'authenticated') {
        apiFetch('/api/settings', { method: 'PUT', body: { theme: next } }).catch(() => {});
      } else if (mode === 'demo') {
        const ws = demoStore.load();
        ws.settings.theme = next;
        demoStore.save(ws);
      }
    },
    [mode]
  );

  // Persist Demo Workspace helper
  const updateDemoState = useCallback((mutator: (ws: ReturnType<typeof demoStore.load>) => void) => {
    const ws = demoStore.load();
    mutator(ws);
    demoStore.save(ws);
    setUser(ws.user);
    setProfile(ws.profile);
    setSettings(ws.settings);
    setSubjects([...ws.subjects]);
    setExams([...ws.exams]);
    setEvents([...ws.events]);
    setChapters([...ws.chapters]);
    setStudyPlan({ ...ws.studyPlan, tasks: [...ws.studyPlan.tasks] });
    setCompletedHistory([...ws.completedHistory]);
    setSessions([...ws.sessions]);
    setNotifications([...ws.notifications]);
    setServerAnalytics(null);
  }, []);

  const inFlightWorkspaceLoad = useRef<{ userId: string; promise: Promise<void> } | null>(null);

  const loadAuthenticatedWorkspace = useCallback(async (userId: string) => {
    if (inFlightWorkspaceLoad.current && inFlightWorkspaceLoad.current.userId === userId) {
      return inFlightWorkspaceLoad.current.promise;
    }

    const loadPromise = (async () => {
      setLoadingData(true);
      // Hydrate from localStorage cache first for instant perceived speed while PostgreSQL responds
      const cachedExams = examStorage.getCached(userId);
      const cachedSubjects = subjectStorage.getCached(userId);
      const cachedChapters = chapterStorage.getCached(userId);
      if (cachedExams) setExams(cachedExams);
      if (cachedSubjects) setSubjects(cachedSubjects);
      if (cachedChapters) setChapters(cachedChapters);

      try {
        const workspace = await apiFetch<{
          subjects: Subject[];
          chapters: Chapter[];
          exams: Examination[];
          events: ImportantDate[];
          plan: StudyPlan;
          history: StudyTask[];
          notifications: NotificationItem[];
          analytics: DashboardAnalytics;
        }>('/api/workspace');

        // PostgreSQL is always authoritative; reconcile and update cache
        const nextSubjects = cacheManager.mergeWithServerAuthority(workspace.subjects, cachedSubjects);
        const nextChapters = cacheManager.mergeWithServerAuthority(workspace.chapters, cachedChapters);
        const nextExams = cacheManager.mergeWithServerAuthority(workspace.exams, cachedExams);

        setSubjects(nextSubjects);
        setChapters(nextChapters);
        setExams(nextExams);
        setEvents(workspace.events);
        setStudyPlan(workspace.plan);
        setCompletedHistory(workspace.history || []);
        setNotifications(workspace.notifications);
        setServerAnalytics(workspace.analytics);

        subjectStorage.saveCached(userId, nextSubjects);
        chapterStorage.saveCached(userId, nextChapters);
        examStorage.saveCached(userId, nextExams);
      } catch (error) {
        console.error('Failed to sync workspace from PostgreSQL:', error);
        if (typeof navigator !== 'undefined' && !navigator.onLine) {
          toast.info('Offline mode: showing cached preparation data.');
        }
      } finally {
        setLoadingData(false);
        if (inFlightWorkspaceLoad.current?.userId === userId) {
          inFlightWorkspaceLoad.current = null;
        }
      }
    })();

    inFlightWorkspaceLoad.current = { userId, promise: loadPromise };
    return loadPromise;
  }, []);

  // Flush queued offline mutations once connectivity returns
  const flushOfflineQueue = useCallback(async () => {
    if (mode !== 'authenticated' || !user) return;
    const queue = cacheManager.getPendingQueue();
    setPendingSyncCount(queue.length);
    if (queue.length === 0) return;

    for (const item of queue) {
      try {
        await apiFetch(item.endpoint, { method: item.method, body: item.body });
        cacheManager.removeMutation(item.id);
      } catch {
        break;
      }
    }
    const remaining = cacheManager.getPendingQueue();
    setPendingSyncCount(remaining.length);
    if (remaining.length < queue.length) {
      toast.success('Synced offline changes to your account.');
      await loadAuthenticatedWorkspace(user.id);
    }
  }, [mode, user, loadAuthenticatedWorkspace]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onOnline = () => {
      setIsOnline(true);
      flushOfflineQueue();
    };
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [flushOfflineQueue]);

  // Bootstrap authentication session on mount (checks HTTP-only cookie OR Firebase Auth)
  useEffect(() => {
    let cancelled = false;
    const unsubscribe = onAuthStateChanged(firebaseAuth, async (fbUser) => {
      if (fbUser) {
        setDynamicTokenProvider(() => fbUser.getIdToken());
      } else {
        setDynamicTokenProvider(null);
      }
    });

    (async () => {
      try {
        const me = await apiFetch<{ user: User; profile: StudentProfile; settings: UserSettings }>(
          '/api/auth/me'
        );
        if (cancelled) return;
        setUser(me.user);
        setProfile(me.profile);
        setSettings(me.settings);
        if (me.settings.theme) {
          setThemeState(me.settings.theme);
          settingsStorage.setTheme(me.settings.theme);
        }
        setMode('authenticated');
        await loadAuthenticatedWorkspace(me.user.id);
      } catch {
        if (!cancelled) {
          setMode('unauthenticated');
        }
      }
    })();

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [loadAuthenticatedWorkspace]);

  const refreshAll = useCallback(async () => {
    if (mode === 'authenticated' && user) {
      await loadAuthenticatedWorkspace(user.id);
    } else if (mode === 'demo') {
      const ws = demoStore.load();
      setUser(ws.user);
      setProfile(ws.profile);
      setSettings(ws.settings);
      setSubjects(ws.subjects);
      setExams(ws.exams);
      setEvents(ws.events);
      setChapters(ws.chapters);
      setStudyPlan(ws.studyPlan);
      setCompletedHistory(ws.completedHistory);
      setSessions(ws.sessions);
      setNotifications(ws.notifications);
      setServerAnalytics(null);
    }
  }, [mode, user, loadAuthenticatedWorkspace]);

  const register = useCallback(
    async (payload: { name: string; email: string; password: string; timezone?: string }) => {
      try {
        const res = await apiFetch<{
          user: User;
          profile: StudentProfile;
          settings: UserSettings;
          accessToken: string;
        }>('/api/auth/register', { method: 'POST', body: payload });
        setMemoryAccessToken(res.accessToken);
        setUser(res.user);
        setProfile(res.profile);
        setSettings(res.settings);
        setMode('authenticated');
        await loadAuthenticatedWorkspace(res.user.id);
        toast.success('Account created! Complete your board setup.');
        return true;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Registration failed');
        return false;
      }
    },
    [loadAuthenticatedWorkspace]
  );

  const login = useCallback(
    async (payload: { email: string; password: string }) => {
      try {
        const res = await apiFetch<{
          user: User;
          profile: StudentProfile;
          settings: UserSettings;
          accessToken: string;
        }>('/api/auth/login', { method: 'POST', body: payload });
        setMemoryAccessToken(res.accessToken);
        setUser(res.user);
        setProfile(res.profile);
        setSettings(res.settings);
        if (res.settings.theme) {
          setThemeState(res.settings.theme);
          settingsStorage.setTheme(res.settings.theme);
        }
        setMode('authenticated');
        await loadAuthenticatedWorkspace(res.user.id);
        toast.success(`Welcome back, ${res.user.name}.`);
        return true;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Sign in failed');
        return false;
      }
    },
    [loadAuthenticatedWorkspace]
  );

  const loginWithGoogle = useCallback(async () => {
    try {
      const cred = await signInWithPopup(firebaseAuth, googleAuthProvider);
      const idToken = await cred.user.getIdToken();
      setMemoryAccessToken(null);
      setDynamicTokenProvider(() => cred.user.getIdToken());
      const me = await fetch('/api/auth/me', {
        headers: {
          Authorization: `Bearer ${idToken}`,
          'X-Requested-With': 'BoardMate',
        },
        credentials: 'include',
      });
      if (!me.ok) throw new Error('Unable to verify Google account with BoardMate server.');
      const data = (await me.json()) as {
        user: User;
        profile: StudentProfile;
        settings: UserSettings;
      };
      setUser(data.user);
      setProfile(data.profile);
      setSettings(data.settings);
      setMode('authenticated');
      await loadAuthenticatedWorkspace(data.user.id);
      toast.success(`Signed in as ${data.user.name}.`);
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Google Sign-In cancelled or failed.');
      return false;
    }
  }, [loadAuthenticatedWorkspace]);

  const enterDemoMode = useCallback(() => {
    const ws = demoStore.load();
    setUser(ws.user);
    setProfile(ws.profile);
    setSettings(ws.settings);
    setSubjects(ws.subjects);
    setExams(ws.exams);
    setEvents(ws.events);
    setChapters(ws.chapters);
    setStudyPlan(ws.studyPlan);
    setCompletedHistory(ws.completedHistory);
    setSessions(ws.sessions);
    setNotifications(ws.notifications);
    setServerAnalytics(null);
    setMode('demo');
    toast.info('Demo workspace loaded (saved locally in your browser).');
  }, []);

  const resetDemoWorkspace = useCallback(() => {
    const ws = demoStore.reset();
    setUser(ws.user);
    setProfile(ws.profile);
    setSettings(ws.settings);
    setSubjects(ws.subjects);
    setExams(ws.exams);
    setEvents(ws.events);
    setChapters(ws.chapters);
    setStudyPlan(ws.studyPlan);
    setCompletedHistory(ws.completedHistory);
    setSessions(ws.sessions);
    setNotifications(ws.notifications);
    setServerAnalytics(null);
    toast.success('Demo workspace reset to sample CBSE Class 12 schedule.');
  }, []);

  const logout = useCallback(async () => {
    try {
      if (mode === 'authenticated') {
        await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
        await signOut(firebaseAuth).catch(() => {});
        if (user) cacheManager.clearAuthenticatedCache(user.id);
      }
    } finally {
      setMemoryAccessToken(null);
      setDynamicTokenProvider(null);
      setUser(null);
      setProfile(null);
      setSubjects([]);
      setExams([]);
      setEvents([]);
      setChapters([]);
      setStudyPlan(null);
      setCompletedHistory([]);
      setNotifications([]);
      setServerAnalytics(null);
      setMode('unauthenticated');
      toast.success('Signed out.');
    }
  }, [mode, user]);

  // Profile & Settings
  const saveProfile = useCallback(
    async (data: StudentProfile & { name?: string; timezone?: string }) => {
      if (mode === 'demo') {
        updateDemoState((ws) => {
          if (data.name) ws.user.name = data.name;
          if (data.timezone) ws.user.timezone = data.timezone;
          ws.profile = { ...ws.profile, ...data, onboardingCompleted: true };
        });
        toast.success('Student profile updated.');
        return true;
      }
      try {
        const res = await apiFetch<{ user: User; profile: StudentProfile }>('/api/profile', {
          method: 'PUT',
          body: { ...data, onboardingCompleted: true },
        });
        setUser(res.user);
        setProfile(res.profile);
        await loadAuthenticatedWorkspace(res.user.id);
        toast.success('Student profile saved.');
        return true;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to save profile.');
        return false;
      }
    },
    [mode, updateDemoState, loadAuthenticatedWorkspace]
  );

  const saveSettings = useCallback(
    async (data: Partial<UserSettings>) => {
      if (data.theme) {
        setThemeState(data.theme);
        settingsStorage.setTheme(data.theme);
      }
      if (mode === 'demo') {
        updateDemoState((ws) => {
          ws.settings = {
            ...ws.settings,
            ...data,
            reminderPreferences: {
              ...ws.settings.reminderPreferences,
              ...(data.reminderPreferences || {}),
            },
          };
        });
        toast.success('Preferences saved.');
        return true;
      }
      try {
        const res = await apiFetch<{ settings: UserSettings }>('/api/settings', {
          method: 'PUT',
          body: data,
        });
        setSettings(res.settings);
        toast.success('Settings saved.');
        return true;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to update settings.');
        return false;
      }
    },
    [mode, updateDemoState]
  );

  // Subjects
  const createSubject = useCallback(
    async (data: { name: string; subjectCode: string; color: string }) => {
      if (mode === 'demo') {
        const nowIso = new Date().toISOString();
        const created: Subject = {
          id: `demo-subj-${Date.now()}`,
          name: data.name,
          subjectCode: data.subjectCode,
          color: data.color,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        updateDemoState((ws) => {
          ws.subjects.push(created);
        });
        toast.success(`Added subject "${data.name}".`);
        return created;
      }
      try {
        const res = await apiFetch<{ subject: Subject }>('/api/subjects', {
          method: 'POST',
          body: data,
        });
        if (user) await loadAuthenticatedWorkspace(user.id);
        toast.success(`Added subject "${res.subject.name}".`);
        return res.subject;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Could not add subject.');
        return null;
      }
    },
    [mode, user, updateDemoState, loadAuthenticatedWorkspace]
  );

  const updateSubject = useCallback(
    async (id: string, data: { name: string; subjectCode: string; color: string }) => {
      if (mode === 'demo') {
        updateDemoState((ws) => {
          const item = ws.subjects.find((s) => s.id === id);
          if (item) {
            item.name = data.name;
            item.subjectCode = data.subjectCode;
            item.color = data.color;
            item.updatedAt = new Date().toISOString();
          }
        });
        toast.success('Subject updated.');
        return true;
      }
      try {
        await apiFetch(`/api/subjects/${id}`, { method: 'PUT', body: data });
        if (user) await loadAuthenticatedWorkspace(user.id);
        toast.success('Subject updated.');
        return true;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Could not update subject.');
        return false;
      }
    },
    [mode, user, updateDemoState, loadAuthenticatedWorkspace]
  );

  const deleteSubject = useCallback(
    async (id: string) => {
      if (mode === 'demo') {
        updateDemoState((ws) => {
          ws.subjects = ws.subjects.filter((s) => s.id !== id);
          ws.chapters = ws.chapters.filter((c) => c.subjectId !== id);
          ws.exams.forEach((e) => {
            if (e.subjectId === id) e.subjectId = null;
          });
        });
        toast.success('Subject deleted.');
        return true;
      }
      try {
        await apiFetch(`/api/subjects/${id}`, { method: 'DELETE' });
        if (user) await loadAuthenticatedWorkspace(user.id);
        toast.success('Subject deleted.');
        return true;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Could not delete subject.');
        return false;
      }
    },
    [mode, user, updateDemoState, loadAuthenticatedWorkspace]
  );

  // Examinations
  const createExam = useCallback(
    async (data: Omit<Examination, 'id' | 'createdAt' | 'updatedAt'>) => {
      if (mode === 'demo') {
        const nowIso = new Date().toISOString();
        let created!: Examination;
        updateDemoState((ws) => {
          const subj = ws.subjects.find((s) => s.id === data.subjectId);
          created = {
            ...data,
            id: `demo-exam-${Date.now()}`,
            subjectName: subj?.name,
            subjectCode: subj?.subjectCode,
            subjectColor: subj?.color,
            createdAt: nowIso,
            updatedAt: nowIso,
          };
          ws.exams.push(created);
        });
        toast.success('Examination added.');
        return created;
      }
      try {
        const res = await apiFetch<{ exam: Examination }>('/api/exams', {
          method: 'POST',
          body: data,
        });
        if (user) await loadAuthenticatedWorkspace(user.id);
        toast.success('Examination added.');
        return res.exam;
      } catch (error) {
        if (!navigator.onLine) {
          cacheManager.enqueueMutation({ endpoint: '/api/exams', method: 'POST', body: data });
          setPendingSyncCount(cacheManager.getPendingQueue().length);
          toast.info('Saved offline—will sync to your account when back online.');
          return null;
        }
        toast.error(error instanceof Error ? error.message : 'Failed to create examination.');
        return null;
      }
    },
    [mode, user, updateDemoState, loadAuthenticatedWorkspace]
  );

  const updateExam = useCallback(
    async (id: string, data: Omit<Examination, 'id' | 'createdAt' | 'updatedAt'>) => {
      if (mode === 'demo') {
        updateDemoState((ws) => {
          const idx = ws.exams.findIndex((e) => e.id === id);
          if (idx >= 0) {
            const subj = ws.subjects.find((s) => s.id === data.subjectId);
            ws.exams[idx] = {
              ...ws.exams[idx],
              ...data,
              subjectName: subj?.name,
              subjectCode: subj?.subjectCode,
              subjectColor: subj?.color,
              updatedAt: new Date().toISOString(),
            };
          }
        });
        toast.success('Examination updated.');
        return true;
      }
      try {
        await apiFetch(`/api/exams/${id}`, { method: 'PUT', body: data });
        if (user) await loadAuthenticatedWorkspace(user.id);
        toast.success('Examination updated.');
        return true;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to update examination.');
        return false;
      }
    },
    [mode, user, updateDemoState, loadAuthenticatedWorkspace]
  );

  const duplicateExam = useCallback(
    async (id: string) => {
      if (mode === 'demo') {
        updateDemoState((ws) => {
          const src = ws.exams.find((e) => e.id === id);
          if (src) {
            ws.exams.push({
              ...src,
              id: `demo-exam-${Date.now()}`,
              title: `${src.title} (Copy)`,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            });
          }
        });
        toast.success('Examination duplicated.');
        return true;
      }
      try {
        await apiFetch(`/api/exams/${id}/duplicate`, { method: 'POST' });
        if (user) await loadAuthenticatedWorkspace(user.id);
        toast.success('Examination duplicated.');
        return true;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to duplicate examination.');
        return false;
      }
    },
    [mode, user, updateDemoState, loadAuthenticatedWorkspace]
  );

  const deleteExam = useCallback(
    async (id: string) => {
      if (mode === 'demo') {
        updateDemoState((ws) => {
          ws.exams = ws.exams.filter((e) => e.id !== id);
        });
        toast.success('Examination removed.');
        return true;
      }
      try {
        await apiFetch(`/api/exams/${id}`, { method: 'DELETE' });
        if (user) await loadAuthenticatedWorkspace(user.id);
        toast.success('Examination removed.');
        return true;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to delete examination.');
        return false;
      }
    },
    [mode, user, updateDemoState, loadAuthenticatedWorkspace]
  );

  const applyPreset = useCallback(
    async (presetId: string, startDate?: string) => {
      if (mode === 'demo') {
        const preset = EXAM_PRESETS.find((p) => p.id === presetId);
        if (!preset) return false;
        const base = startDate ? new Date(`${startDate}T00:00:00Z`) : new Date();
        const nowIso = new Date().toISOString();
        updateDemoState((ws) => {
          for (const item of preset.subjects) {
            let subj = ws.subjects.find((s) => s.name.toLowerCase() === item.name.toLowerCase());
            if (!subj) {
              subj = {
                id: `demo-subj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                name: item.name,
                subjectCode: item.subjectCode,
                color: item.color,
                createdAt: nowIso,
                updatedAt: nowIso,
              };
              ws.subjects.push(subj);
              item.sampleChapters.forEach((ch, idx) => {
                const examDt = new Date(base.getTime() + item.offsetDaysFromStart * 86400000);
                const targetDt = new Date(examDt.getTime() - Math.max(4, 20 - idx * 3) * 86400000);
                ws.chapters.push({
                  id: `demo-ch-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
                  subjectId: subj!.id,
                  title: ch.title,
                  description: `${preset.board} Class ${preset.classLevel} syllabus topic`,
                  difficulty: ch.difficulty,
                  priority: ch.priority,
                  estimatedHours: ch.estimatedHours,
                  targetDate: targetDt.toISOString().slice(0, 10),
                  completedAt: null,
                  status: 'not_started',
                  revisionCount: 0,
                  practiceDone: false,
                  notes: '',
                  position: idx,
                  createdAt: nowIso,
                  updatedAt: nowIso,
                });
              });
            }
            const examDt = new Date(base.getTime() + item.offsetDaysFromStart * 86400000);
            ws.exams.push({
              id: `demo-exam-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              subjectId: subj.id,
              subjectName: subj.name,
              subjectCode: subj.subjectCode,
              subjectColor: subj.color,
              title: `${item.name} Board Examination`,
              examDate: examDt.toISOString().slice(0, 10),
              startTime: item.startTime,
              endTime: item.endTime,
              durationMinutes: item.durationMinutes,
              timezone: ws.user.timezone,
              venue: 'Board Examination Centre (Sample)',
              status: 'upcoming',
              notes: 'Sample schedule date — edit once official board datasheet is published.',
              isSample: true,
              createdAt: nowIso,
              updatedAt: nowIso,
            });
          }
        });
        toast.success('Sample schedule preset loaded. All dates are editable.');
        return true;
      }

      try {
        await apiFetch('/api/exams/apply-preset', {
          method: 'POST',
          body: { presetId, startDate },
        });
        if (user) await loadAuthenticatedWorkspace(user.id);
        toast.success('Sample schedule preset imported. All dates are editable.');
        return true;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to apply preset.');
        return false;
      }
    },
    [mode, user, updateDemoState, loadAuthenticatedWorkspace]
  );

  // Important Dates
  const createEvent = useCallback(
    async (data: Omit<ImportantDate, 'id' | 'createdAt' | 'updatedAt'>) => {
      if (mode === 'demo') {
        const nowIso = new Date().toISOString();
        updateDemoState((ws) => {
          ws.events.push({ ...data, id: `demo-ev-${Date.now()}`, createdAt: nowIso, updatedAt: nowIso });
        });
        toast.success('Academic date added.');
        return true;
      }
      try {
        await apiFetch('/api/events', { method: 'POST', body: data });
        if (user) await loadAuthenticatedWorkspace(user.id);
        toast.success('Academic date added.');
        return true;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to add event.');
        return false;
      }
    },
    [mode, user, updateDemoState, loadAuthenticatedWorkspace]
  );

  const updateEvent = useCallback(
    async (id: string, data: Omit<ImportantDate, 'id' | 'createdAt' | 'updatedAt'>) => {
      if (mode === 'demo') {
        updateDemoState((ws) => {
          const idx = ws.events.findIndex((e) => e.id === id);
          if (idx >= 0) {
            ws.events[idx] = { ...ws.events[idx], ...data, updatedAt: new Date().toISOString() };
          }
        });
        toast.success('Academic date updated.');
        return true;
      }
      try {
        await apiFetch(`/api/events/${id}`, { method: 'PUT', body: data });
        if (user) await loadAuthenticatedWorkspace(user.id);
        toast.success('Academic date updated.');
        return true;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to update event.');
        return false;
      }
    },
    [mode, user, updateDemoState, loadAuthenticatedWorkspace]
  );

  const deleteEvent = useCallback(
    async (id: string) => {
      if (mode === 'demo') {
        updateDemoState((ws) => {
          ws.events = ws.events.filter((e) => e.id !== id);
        });
        toast.success('Academic date deleted.');
        return true;
      }
      try {
        await apiFetch(`/api/events/${id}`, { method: 'DELETE' });
        if (user) await loadAuthenticatedWorkspace(user.id);
        toast.success('Academic date deleted.');
        return true;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to delete event.');
        return false;
      }
    },
    [mode, user, updateDemoState, loadAuthenticatedWorkspace]
  );

  // Chapters
  const createChapter = useCallback(
    async (
      subjectId: string,
      data: Omit<Chapter, 'id' | 'subjectId' | 'createdAt' | 'updatedAt' | 'completedAt' | 'position'>
    ) => {
      if (mode === 'demo') {
        const nowIso = new Date().toISOString();
        updateDemoState((ws) => {
          const pos = ws.chapters.filter((c) => c.subjectId === subjectId).length;
          ws.chapters.push({
            ...data,
            id: `demo-ch-${Date.now()}`,
            subjectId,
            completedAt: data.status === 'completed' ? nowIso : null,
            position: pos,
            createdAt: nowIso,
            updatedAt: nowIso,
          });
        });
        toast.success('Chapter added.');
        return true;
      }
      try {
        await apiFetch(`/api/subjects/${subjectId}/chapters`, { method: 'POST', body: data });
        if (user) await loadAuthenticatedWorkspace(user.id);
        toast.success('Chapter added.');
        return true;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to add chapter.');
        return false;
      }
    },
    [mode, user, updateDemoState, loadAuthenticatedWorkspace]
  );

  const updateChapter = useCallback(
    async (
      id: string,
      data: Omit<Chapter, 'id' | 'subjectId' | 'createdAt' | 'updatedAt' | 'completedAt' | 'position'>
    ) => {
      if (mode === 'demo') {
        updateDemoState((ws) => {
          const item = ws.chapters.find((c) => c.id === id);
          if (item) {
            Object.assign(item, data);
            item.completedAt = data.status === 'completed' ? item.completedAt || new Date().toISOString() : null;
            item.updatedAt = new Date().toISOString();
          }
        });
        toast.success('Chapter updated.');
        return true;
      }
      try {
        await apiFetch(`/api/chapters/${id}`, { method: 'PUT', body: data });
        if (user) await loadAuthenticatedWorkspace(user.id);
        toast.success('Chapter updated.');
        return true;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to update chapter.');
        return false;
      }
    },
    [mode, user, updateDemoState, loadAuthenticatedWorkspace]
  );

  const toggleChapterStatus = useCallback(
    async (id: string, status: ChapterStatus) => {
      if (mode === 'demo') {
        updateDemoState((ws) => {
          const item = ws.chapters.find((c) => c.id === id);
          if (item) {
            item.status = status;
            item.completedAt = status === 'completed' ? new Date().toISOString() : null;
            item.updatedAt = new Date().toISOString();
          }
        });
        return true;
      }
      try {
        await apiFetch(`/api/chapters/${id}/complete`, { method: 'PATCH', body: { status } });
        if (user) await loadAuthenticatedWorkspace(user.id);
        return true;
      } catch (error) {
        if (!navigator.onLine) {
          cacheManager.enqueueMutation({
            endpoint: `/api/chapters/${id}/complete`,
            method: 'PATCH',
            body: { status },
          });
          setPendingSyncCount(cacheManager.getPendingQueue().length);
          setChapters((prev) =>
            prev.map((c) =>
              c.id === id ? { ...c, status, completedAt: status === 'completed' ? new Date().toISOString() : null } : c
            )
          );
          toast.info('Status updated offline—will sync when back online.');
          return true;
        }
        toast.error(error instanceof Error ? error.message : 'Failed to update chapter.');
        return false;
      }
    },
    [mode, user, updateDemoState, loadAuthenticatedWorkspace]
  );

  const reorderChapters = useCallback(
    async (subjectId: string, chapterIds: string[]) => {
      if (mode === 'demo') {
        updateDemoState((ws) => {
          chapterIds.forEach((cid, idx) => {
            const ch = ws.chapters.find((c) => c.id === cid && c.subjectId === subjectId);
            if (ch) ch.position = idx;
          });
          ws.chapters.sort((a, b) => a.position - b.position);
        });
        return true;
      }
      try {
        await apiFetch(`/api/subjects/${subjectId}/chapters/reorder`, {
          method: 'PUT',
          body: { chapterIds },
        });
        if (user) await loadAuthenticatedWorkspace(user.id);
        return true;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to reorder chapters.');
        return false;
      }
    },
    [mode, user, updateDemoState, loadAuthenticatedWorkspace]
  );

  const deleteChapter = useCallback(
    async (id: string) => {
      if (mode === 'demo') {
        updateDemoState((ws) => {
          ws.chapters = ws.chapters.filter((c) => c.id !== id);
        });
        toast.success('Chapter deleted.');
        return true;
      }
      try {
        await apiFetch(`/api/chapters/${id}`, { method: 'DELETE' });
        if (user) await loadAuthenticatedWorkspace(user.id);
        toast.success('Chapter deleted.');
        return true;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to delete chapter.');
        return false;
      }
    },
    [mode, user, updateDemoState, loadAuthenticatedWorkspace]
  );

  // Study Plan
  const regenerateStudyPlan = useCallback(async () => {
    if (mode === 'demo') {
      updateDemoState((ws) => {
        const todayIso = getTodayIso();
        const completed = ws.studyPlan.tasks.filter((t) => t.status === 'completed');
        const draft = generateDailyStudyPlanDraft({
          exams: ws.exams,
          subjects: ws.subjects,
          chapters: ws.chapters,
          dailyStudyHours: ws.profile.dailyStudyHours,
          todayIso,
        });
        const nowIso = new Date().toISOString();
        const freshTasks: StudyTask[] = draft.tasks.map((t, idx) => ({
          id: `demo-task-${Date.now()}-${idx}`,
          studyPlanId: ws.studyPlan.id,
          chapterId: t.chapterId,
          subjectId: t.subjectId,
          subjectName: t.subjectName,
          subjectColor: t.subjectColor,
          title: t.title,
          description: t.description,
          taskType: t.taskType,
          scheduledStart: null,
          durationMinutes: t.durationMinutes,
          elapsedSeconds: 0,
          status: 'pending',
          completedAt: null,
          createdAt: nowIso,
        }));
        const allTasks = [...completed, ...freshTasks];
        ws.studyPlan = {
          ...ws.studyPlan,
          planDate: todayIso,
          tasks: allTasks,
          totalPlannedMinutes: allTasks.filter((t) => t.status !== 'skipped').reduce((s, t) => s + t.durationMinutes, 0),
          totalCompletedMinutes: completed.reduce((s, t) => s + t.durationMinutes, 0),
          generatedAt: nowIso,
          updatedAt: nowIso,
        };
      });
      toast.success("Recalculated today's study plan.");
      return true;
    }

    try {
      const res = await apiFetch<{ plan: StudyPlan; history: StudyTask[] }>('/api/study-plan/generate', {
        method: 'POST',
      });
      setStudyPlan(res.plan);
      setCompletedHistory(res.history || []);
      toast.success("Recalculated today's study plan.");
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to regenerate study plan.');
      return false;
    }
  }, [mode, updateDemoState]);

  const addCustomStudyTask = useCallback(
    async (data: {
      subjectId?: string | null;
      chapterId?: string | null;
      title: string;
      description?: string;
      taskType?: StudyTask['taskType'];
      durationMinutes: number;
    }) => {
      if (mode === 'demo') {
        updateDemoState((ws) => {
          const subj = ws.subjects.find((s) => s.id === data.subjectId);
          const nowIso = new Date().toISOString();
          ws.studyPlan.tasks.push({
            id: `demo-task-${Date.now()}`,
            studyPlanId: ws.studyPlan.id,
            chapterId: data.chapterId || null,
            subjectId: data.subjectId || null,
            subjectName: subj?.name || 'Custom Study',
            subjectColor: subj?.color || '#171717',
            title: data.title,
            description: data.description || '',
            taskType: data.taskType || 'custom',
            scheduledStart: null,
            durationMinutes: data.durationMinutes,
            elapsedSeconds: 0,
            status: 'pending',
            completedAt: null,
            createdAt: nowIso,
          });
          ws.studyPlan.totalPlannedMinutes = ws.studyPlan.tasks
            .filter((t) => t.status !== 'skipped')
            .reduce((s, t) => s + t.durationMinutes, 0);
        });
        toast.success('Custom study task added.');
        return true;
      }

      try {
        const res = await apiFetch<{ plan: StudyPlan }>('/api/study-plan/tasks', {
          method: 'POST',
          body: data,
        });
        setStudyPlan(res.plan);
        toast.success('Custom study task added.');
        return true;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Could not add task.');
        return false;
      }
    },
    [mode, updateDemoState]
  );

  const updateStudyTask = useCallback(
    async (
      taskId: string,
      data: { status?: StudyTaskStatus; durationMinutes?: number; elapsedSeconds?: number; title?: string }
    ) => {
      if (mode === 'demo') {
        updateDemoState((ws) => {
          const task = ws.studyPlan.tasks.find((t) => t.id === taskId);
          if (!task) return;
          const wasCompleted = task.status === 'completed';
          Object.assign(task, data);
          if (data.status === 'completed' && !wasCompleted) {
            const nowIso = new Date().toISOString();
            task.completedAt = nowIso;
            ws.completedHistory = [
              { ...task },
              ...ws.completedHistory.filter((h) => h.id !== task.id),
            ].slice(0, 20);
            ws.sessions.push({
              id: `demo-sess-${Date.now()}`,
              subjectId: task.subjectId,
              chapterId: task.chapterId,
              startTime: nowIso,
              endTime: nowIso,
              durationMinutes: task.durationMinutes,
              createdAt: nowIso,
            });
            if (task.chapterId) {
              const ch = ws.chapters.find((c) => c.id === task.chapterId);
              if (ch && task.taskType === 'revision') ch.revisionCount += 1;
              if (ch && task.taskType === 'practice') ch.practiceDone = true;
            }
          }
          ws.studyPlan.totalPlannedMinutes = ws.studyPlan.tasks
            .filter((t) => t.status !== 'skipped')
            .reduce((s, t) => s + t.durationMinutes, 0);
          ws.studyPlan.totalCompletedMinutes = ws.studyPlan.tasks
            .filter((t) => t.status === 'completed')
            .reduce((s, t) => s + t.durationMinutes, 0);
        });
        return true;
      }

      try {
        const res = await apiFetch<{ task: StudyTask; plan: StudyPlan; history: StudyTask[] }>(
          `/api/study-tasks/${taskId}`,
          { method: 'PUT', body: data }
        );
        setStudyPlan(res.plan);
        setCompletedHistory(res.history || []);
        if (data.status === 'completed' && user) {
          const analyticsRes = await apiFetch<DashboardAnalytics>('/api/analytics/dashboard');
          setServerAnalytics(analyticsRes);
        }
        return true;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to update study task.');
        return false;
      }
    },
    [mode, user, updateDemoState]
  );

  // Notifications
  const markNotificationRead = useCallback(
    async (id: string, isRead: boolean) => {
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead } : n)));
      if (mode === 'demo') {
        updateDemoState((ws) => {
          const n = ws.notifications.find((item) => item.id === id);
          if (n) n.isRead = isRead;
        });
        return;
      }
      await apiFetch(`/api/notifications/${id}/read`, { method: 'PATCH', body: { isRead } }).catch(
        () => {}
      );
    },
    [mode, updateDemoState]
  );

  const markAllNotificationsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    if (mode === 'demo') {
      updateDemoState((ws) => {
        ws.notifications.forEach((n) => {
          n.isRead = true;
        });
      });
      return;
    }
    await apiFetch('/api/notifications/read-all', { method: 'POST' }).catch(() => {});
  }, [mode, updateDemoState]);

  const dismissNotification = useCallback(
    async (id: string) => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      if (mode === 'demo') {
        updateDemoState((ws) => {
          ws.notifications = ws.notifications.filter((n) => n.id !== id);
        });
        return;
      }
      await apiFetch(`/api/notifications/${id}/dismiss`, { method: 'PATCH' }).catch(() => {});
    },
    [mode, updateDemoState]
  );

  const exportIcs = useCallback(
    async (examId?: string) => {
      try {
        if (mode === 'authenticated') {
          const ics = await downloadIcsFromApi(examId);
          triggerIcsDownload(ics, examId ? 'boardmate-exam.ics' : 'boardmate-schedule.ics');
          toast.success('Exported ICS calendar file.');
          return;
        }
        const targetExams = examId ? exams.filter((e) => e.id === examId) : exams;
        const targetEvents = examId ? [] : events;
        const ics = generateIcsCalendar(targetExams, targetEvents);
        triggerIcsDownload(ics, examId ? 'boardmate-exam.ics' : 'boardmate-schedule.ics');
        toast.success('Exported ICS calendar file.');
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to export calendar.');
      }
    },
    [mode, exams, events]
  );

  const analytics = useMemo(
    () =>
      computeLocalAnalytics({
        profile,
        subjects,
        exams,
        chapters,
        sessions,
        serverAnalytics: mode === 'authenticated' ? serverAnalytics : null,
      }),
    [profile, subjects, exams, chapters, sessions, serverAnalytics, mode]
  );

  const value: BoardMateContextValue = {
    mode,
    isOnline,
    pendingSyncCount,
    loadingData,
    user,
    profile,
    settings,
    theme,
    resolvedDark,
    subjects,
    exams,
    events,
    chapters,
    studyPlan,
    completedHistory,
    notifications,
    analytics,
    setTheme,
    refreshAll,
    register,
    login,
    loginWithGoogle,
    enterDemoMode,
    resetDemoWorkspace,
    logout,
    saveProfile,
    saveSettings,
    createSubject,
    updateSubject,
    deleteSubject,
    createExam,
    updateExam,
    duplicateExam,
    deleteExam,
    applyPreset,
    createEvent,
    updateEvent,
    deleteEvent,
    createChapter,
    updateChapter,
    toggleChapterStatus,
    reorderChapters,
    deleteChapter,
    regenerateStudyPlan,
    addCustomStudyTask,
    updateStudyTask,
    markNotificationRead,
    markAllNotificationsRead,
    dismissNotification,
    exportIcs,
  };

  return <BoardMateContext.Provider value={value}>{children}</BoardMateContext.Provider>;
};

export function useBoardMate(): BoardMateContextValue {
  const ctx = useContext(BoardMateContext);
  if (!ctx) throw new Error('useBoardMate must be used within BoardMateProvider');
  return ctx;
}
