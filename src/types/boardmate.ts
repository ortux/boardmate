export type BoardType = 'CBSE' | 'ICSE' | 'ISC' | 'State Board' | 'Other';
export type ClassLevel = '10' | '12';
export type ExamStatus = 'upcoming' | 'completed' | 'postponed' | 'cancelled';
export type ChapterDifficulty = 'easy' | 'medium' | 'hard';
export type ChapterPriority = 'low' | 'medium' | 'high';
export type ChapterStatus = 'not_started' | 'in_progress' | 'completed';
export type ImportantDateCategory =
  | 'practical'
  | 'admit_card'
  | 'pre_board'
  | 'internal_assessment'
  | 'project_submission'
  | 'assignment_deadline'
  | 'viva'
  | 'result_declaration'
  | 'other';
export type StudyTaskStatus = 'pending' | 'in_progress' | 'completed' | 'skipped' | 'rescheduled';
export type StudyTaskType = 'study' | 'revision' | 'practice' | 'custom';
export type ThemePreference = 'light' | 'dark' | 'system';

export interface User {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  timezone: string;
  createdAt: string;
}

export interface StudentProfile {
  id?: string;
  userId?: string;
  board: BoardType;
  classLevel: ClassLevel;
  stream: string;
  schoolName: string;
  academicSession: string;
  examYear: number;
  dailyStudyHours: number;
  preferredStudyTime: 'Morning' | 'Afternoon' | 'Evening' | 'Night';
  onboardingCompleted: boolean;
}

export interface ReminderPreferences {
  examReminders: boolean;
  importantDateReminders: boolean;
  chapterDeadlines: boolean;
  dailyStudyReminder: boolean;
  incompletePlanWarnings: boolean;
  reminderLeadDays: number;
  dailyReminderTime: string;
}

export interface UserSettings {
  theme: ThemePreference;
  notificationsEnabled: boolean;
  reminderPreferences: ReminderPreferences;
  updatedAt?: string;
}

export interface Subject {
  id: string;
  userId?: string;
  name: string;
  subjectCode: string;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface Examination {
  id: string;
  userId?: string;
  subjectId: string | null;
  subjectName?: string;
  subjectCode?: string;
  subjectColor?: string;
  title: string;
  examDate: string; // YYYY-MM-DD
  startTime: string | null; // HH:mm
  endTime: string | null; // HH:mm
  durationMinutes: number;
  timezone: string;
  venue: string;
  status: ExamStatus;
  notes: string;
  isSample: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ImportantDate {
  id: string;
  userId?: string;
  title: string;
  category: ImportantDateCategory;
  eventDate: string; // YYYY-MM-DD
  eventTime: string | null;
  timezone: string;
  description: string;
  reminderEnabled: boolean;
  status: 'pending' | 'completed';
  createdAt: string;
  updatedAt: string;
}

export interface Chapter {
  id: string;
  userId?: string;
  subjectId: string;
  title: string;
  description: string;
  difficulty: ChapterDifficulty;
  priority: ChapterPriority;
  estimatedHours: number;
  targetDate: string | null; // YYYY-MM-DD
  completedAt: string | null;
  status: ChapterStatus;
  revisionCount: number;
  practiceDone: boolean;
  notes: string;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export interface StudyTask {
  id: string;
  studyPlanId: string;
  chapterId: string | null;
  subjectId: string | null;
  subjectName?: string;
  subjectColor?: string;
  title: string;
  description: string;
  taskType: StudyTaskType;
  scheduledStart: string | null;
  durationMinutes: number;
  elapsedSeconds: number;
  status: StudyTaskStatus;
  completedAt: string | null;
  createdAt: string;
}

export interface StudyPlan {
  id: string;
  planDate: string; // YYYY-MM-DD
  totalPlannedMinutes: number;
  totalCompletedMinutes: number;
  generatedAt: string;
  updatedAt: string;
  tasks: StudyTask[];
}

export interface StudySession {
  id: string;
  subjectId: string | null;
  chapterId: string | null;
  startTime: string;
  endTime: string | null;
  durationMinutes: number;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'exam' | 'important_date' | 'deadline' | 'study_plan' | 'warning' | 'achievement' | 'reminder';
  isRead: boolean;
  dismissed: boolean;
  scheduledAt: string | null;
  sentAt: string | null;
  createdAt: string;
}

export interface StudyStreak {
  currentStreak: number;
  longestStreak: number;
  lastStudyDate: string | null;
}

export interface SubjectReadiness {
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  color: string;
  totalChapters: number;
  completedChapters: number;
  inProgressChapters: number;
  pendingChapters: number;
  overdueChapters: number;
  progressPercent: number;
  readinessScore: number;
  breakdown: {
    chapterCompletion: number; // max 45
    targetAdherence: number; // max 20
    revisionCompletion: number; // max 20
    practiceCompletion: number; // max 15
  };
  nextExamDate: string | null;
  daysUntilExam: number | null;
  suggestedNextAction: string;
}

export interface SmartWarning {
  id: string;
  severity: 'danger' | 'warning' | 'info';
  category:
    | 'close_exams'
    | 'pending_before_exam'
    | 'overdue_chapters'
    | 'excessive_workload'
    | 'insufficient_time';
  title: string;
  message: string;
  actionLabel: string;
  actionRoute: string;
  subjectId?: string;
}

export interface DashboardAnalytics {
  overallProgressPercent: number;
  overallReadinessScore: number;
  totalSubjects: number;
  totalChapters: number;
  completedChapters: number;
  pendingChapters: number;
  overdueChapters: number;
  missedDeadlines: Array<{
    chapterId: string;
    subjectId: string;
    subjectName: string;
    title: string;
    targetDate: string;
    daysOverdue: number;
  }>;
  streak: StudyStreak;
  subjectReadiness: SubjectReadiness[];
  dailyStudyHours: Array<{ date: string; label: string; hours: number; minutes: number }>;
  weeklyActivity: Array<{ week: string; minutes: number; tasksCompleted: number }>;
  warnings: SmartWarning[];
  readinessDisclaimer: string;
}

export interface ExamPresetTemplate {
  id: string;
  board: BoardType;
  classLevel: ClassLevel;
  stream: string;
  presetName: string;
  academicSession: string;
  disclaimer: string;
  subjects: Array<{
    name: string;
    subjectCode: string;
    color: string;
    offsetDaysFromStart: number;
    startTime: string;
    endTime: string;
    durationMinutes: number;
    sampleChapters: Array<{
      title: string;
      difficulty: ChapterDifficulty;
      priority: ChapterPriority;
      estimatedHours: number;
    }>;
  }>;
}
