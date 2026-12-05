import {
  Chapter,
  Examination,
  ImportantDate,
  NotificationItem,
  StudentProfile,
  StudyPlan,
  StudySession,
  StudyTask,
  Subject,
  User,
  UserSettings,
} from '../../types/boardmate.ts';
import { generateDailyStudyPlanDraft, getTodayIso } from '../plannerEngine.ts';
import { EXAM_PRESETS } from '../presets.ts';
import { storageManager } from './storageManager.ts';

const DEMO_KEY = 'demo:workspace';

export interface DemoWorkspaceState {
  user: User;
  profile: StudentProfile;
  settings: UserSettings;
  subjects: Subject[];
  exams: Examination[];
  events: ImportantDate[];
  chapters: Chapter[];
  studyPlan: StudyPlan;
  completedHistory: StudyTask[];
  sessions: StudySession[];
  notifications: NotificationItem[];
}

function addDaysIso(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return getTodayIso(d);
}

export function createInitialDemoWorkspace(): DemoWorkspaceState {
  const nowIso = new Date().toISOString();
  const todayIso = getTodayIso();
  const preset = EXAM_PRESETS[0]; // CBSE Class 12 PCM Sample

  const subjects: Subject[] = preset.subjects.map((s, idx) => ({
    id: `demo-subj-${idx + 1}`,
    name: s.name,
    subjectCode: s.subjectCode,
    color: s.color,
    createdAt: nowIso,
    updatedAt: nowIso,
  }));

  const exams: Examination[] = preset.subjects.map((s, idx) => ({
    id: `demo-exam-${idx + 1}`,
    subjectId: subjects[idx].id,
    subjectName: s.name,
    subjectCode: s.subjectCode,
    subjectColor: s.color,
    title: `${s.name} Board Examination`,
    examDate: addDaysIso(s.offsetDaysFromStart),
    startTime: s.startTime,
    endTime: s.endTime,
    durationMinutes: s.durationMinutes,
    timezone: 'Asia/Kolkata',
    venue: 'Kendriya Vidyalaya Examination Centre (Sample)',
    status: 'upcoming',
    notes: 'Sample schedule date — edit once official CBSE datasheet is confirmed.',
    isSample: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  }));

  const chapters: Chapter[] = [];
  preset.subjects.forEach((s, sIdx) => {
    s.sampleChapters.forEach((ch, cIdx) => {
      const isCompleted = cIdx === 0 || (sIdx === 1 && cIdx === 1);
      const isInProgress = !isCompleted && cIdx === 1;
      const isOverdue = sIdx === 1 && cIdx === 2;
      chapters.push({
        id: `demo-ch-${sIdx + 1}-${cIdx + 1}`,
        subjectId: subjects[sIdx].id,
        title: ch.title,
        description: `CBSE Class 12 ${s.name} syllabus unit`,
        difficulty: ch.difficulty,
        priority: ch.priority,
        estimatedHours: ch.estimatedHours,
        targetDate: isOverdue ? addDaysIso(-2) : addDaysIso(4 + cIdx * 4),
        completedAt: isCompleted ? addDaysIso(-3) + 'T10:00:00.000Z' : null,
        status: isCompleted ? 'completed' : isInProgress ? 'in_progress' : 'not_started',
        revisionCount: isCompleted ? 1 : 0,
        practiceDone: isCompleted && cIdx === 0,
        notes: isCompleted ? 'NCERT exercises and key derivations reviewed.' : '',
        position: cIdx,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    });
  });

  const events: ImportantDate[] = [
    {
      id: 'demo-ev-1',
      title: 'Physics & Chemistry Board Practicals (Sample)',
      category: 'practical',
      eventDate: addDaysIso(10),
      eventTime: '09:00',
      timezone: 'Asia/Kolkata',
      description: 'Bring certified lab manual, investigatory project file, and school ID.',
      reminderEnabled: true,
      status: 'pending',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-ev-2',
      title: 'Board Admit Card Collection',
      category: 'admit_card',
      eventDate: addDaysIso(16),
      eventTime: '11:00',
      timezone: 'Asia/Kolkata',
      description: 'Collect principal-signed admit card from school exam office.',
      reminderEnabled: true,
      status: 'pending',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-ev-3',
      title: 'Pre-Board II Mathematics Review',
      category: 'pre_board',
      eventDate: addDaysIso(6),
      eventTime: '10:30',
      timezone: 'Asia/Kolkata',
      description: 'Full 3-hour timed mock paper under examination conditions.',
      reminderEnabled: true,
      status: 'pending',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-ev-4',
      title: 'Computer Science Project Viva Submission',
      category: 'project_submission',
      eventDate: addDaysIso(12),
      eventTime: '13:00',
      timezone: 'Asia/Kolkata',
      description: 'Final Python + SQL project report printout and live demonstration.',
      reminderEnabled: true,
      status: 'pending',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const draft = generateDailyStudyPlanDraft({
    exams,
    subjects,
    chapters,
    dailyStudyHours: 4.25,
    todayIso,
  });

  const studyTasks: StudyTask[] = draft.tasks.map((t, idx) => ({
    id: `demo-task-${idx + 1}`,
    studyPlanId: 'demo-plan-today',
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

  const sessions: StudySession[] = [
    { id: 'demo-s1', subjectId: subjects[1].id, chapterId: chapters[4].id, startTime: addDaysIso(-4) + 'T07:00:00.000Z', endTime: addDaysIso(-4) + 'T09:30:00.000Z', durationMinutes: 150, createdAt: nowIso },
    { id: 'demo-s2', subjectId: subjects[2].id, chapterId: chapters[11].id, startTime: addDaysIso(-3) + 'T08:00:00.000Z', endTime: addDaysIso(-3) + 'T11:00:00.000Z', durationMinutes: 180, createdAt: nowIso },
    { id: 'demo-s3', subjectId: subjects[3].id, chapterId: chapters[17].id, startTime: addDaysIso(-2) + 'T07:30:00.000Z', endTime: addDaysIso(-2) + 'T11:15:00.000Z', durationMinutes: 225, createdAt: nowIso },
    { id: 'demo-s4', subjectId: subjects[1].id, chapterId: chapters[5].id, startTime: addDaysIso(-1) + 'T08:00:00.000Z', endTime: addDaysIso(-1) + 'T11:30:00.000Z', durationMinutes: 210, createdAt: nowIso },
  ];

  const notifications: NotificationItem[] = [
    {
      id: 'demo-n1',
      title: 'Overdue Target: Current Electricity',
      message: 'Your target date for Current Electricity passed 2 days ago. It has been prioritized in Today\'s Study Plan.',
      type: 'deadline',
      isRead: false,
      dismissed: false,
      scheduledAt: null,
      sentAt: nowIso,
      createdAt: nowIso,
    },
    {
      id: 'demo-n2',
      title: 'Upcoming Pre-Board II in 6 days',
      message: 'Pre-Board II Mathematics Review is scheduled in 6 days. Review Derivatives & Integration.',
      type: 'important_date',
      isRead: false,
      dismissed: false,
      scheduledAt: null,
      sentAt: nowIso,
      createdAt: nowIso,
    },
    {
      id: 'demo-n3',
      title: '4-Day Study Streak Active',
      message: 'Complete at least one study task today to extend your active streak to 5 days.',
      type: 'achievement',
      isRead: true,
      dismissed: false,
      scheduledAt: null,
      sentAt: nowIso,
      createdAt: nowIso,
    },
  ];

  return {
    user: {
      id: 'demo-user',
      name: 'Aarav Sharma (Demo)',
      email: 'demo@boardmate.local',
      emailVerified: true,
      timezone: 'Asia/Kolkata',
      createdAt: nowIso,
    },
    profile: {
      board: 'CBSE',
      classLevel: '12',
      stream: 'Science (PCM)',
      schoolName: 'Delhi Public School (Sample)',
      academicSession: '2026-27',
      examYear: 2027,
      dailyStudyHours: 4.25,
      preferredStudyTime: 'Morning',
      onboardingCompleted: true,
    },
    settings: {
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
    },
    subjects,
    exams,
    events,
    chapters,
    studyPlan: {
      id: 'demo-plan-today',
      planDate: todayIso,
      totalPlannedMinutes: draft.totalPlannedMinutes,
      totalCompletedMinutes: 0,
      generatedAt: nowIso,
      updatedAt: nowIso,
      tasks: studyTasks,
    },
    completedHistory: [],
    sessions,
    notifications,
  };
}

export const demoStore = {
  load(): DemoWorkspaceState {
    const saved = storageManager.get<DemoWorkspaceState>(DEMO_KEY);
    if (saved && saved.subjects && saved.exams) return saved;
    const initial = createInitialDemoWorkspace();
    storageManager.set(DEMO_KEY, initial);
    return initial;
  },

  save(state: DemoWorkspaceState): void {
    storageManager.set(DEMO_KEY, state);
  },

  reset(): DemoWorkspaceState {
    const fresh = createInitialDemoWorkspace();
    storageManager.set(DEMO_KEY, fresh);
    return fresh;
  },

  clear(): void {
    storageManager.remove(DEMO_KEY);
  },
};
