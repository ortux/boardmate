import { query } from '../../db/index.ts';
import {
  READINESS_DISCLAIMER,
  calculateSubjectReadiness,
  diffDays,
  generateSmartWarnings,
  getTodayIso,
} from '../../lib/plannerEngine.ts';
import {
  Chapter,
  DashboardAnalytics,
  Examination,
  StudentProfile,
  StudySession,
  StudyStreak,
  Subject,
} from '../../types/boardmate.ts';
import { chapterRepository } from './chapterRepository.ts';
import { examRepository } from './examRepository.ts';
import { profileRepository } from './profileRepository.ts';
import { studyPlanRepository } from './studyPlanRepository.ts';
import { subjectRepository } from './subjectRepository.ts';

export function computeDashboardAnalytics(params: {
  profile: StudentProfile;
  subjects: Subject[];
  exams: Examination[];
  chapters: Chapter[];
  streak: StudyStreak;
  sessions: StudySession[];
}): DashboardAnalytics {
  const { profile, subjects, exams, chapters, streak, sessions } = params;
  const todayIso = getTodayIso();
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  const subjectReadiness = subjects.map((subject) => {
    const sChapters = chapters.filter((c) => c.subjectId === subject.id);
    const sExams = exams.filter((e) => e.subjectId === subject.id);
    return calculateSubjectReadiness(subject, sChapters, sExams, todayIso);
  });

  const totalChapters = chapters.length;
  const completedChapters = chapters.filter((c) => c.status === 'completed').length;
  const pendingChapters = totalChapters - completedChapters;
  const overallProgressPercent =
    totalChapters > 0 ? Math.round((completedChapters / totalChapters) * 100) : 0;

  const overallReadinessScore =
    subjectReadiness.length > 0
      ? Math.round(
          subjectReadiness.reduce((sum, r) => sum + r.readinessScore, 0) / subjectReadiness.length
        )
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

  // Daily study hours over last 7 days
  const dailyMap = new Map<string, number>();
  const now = new Date();
  const dailyStudyHours: DashboardAnalytics['dailyStudyHours'] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const iso = getTodayIso(d);
    dailyMap.set(iso, 0);
    dailyStudyHours.push({
      date: iso,
      label: d.toLocaleDateString('en-US', { weekday: 'short' }),
      hours: 0,
      minutes: 0,
    });
  }

  for (const s of sessions) {
    const iso = s.startTime.slice(0, 10);
    if (dailyMap.has(iso)) {
      dailyMap.set(iso, (dailyMap.get(iso) || 0) + s.durationMinutes);
    }
  }

  for (const entry of dailyStudyHours) {
    const mins = dailyMap.get(entry.date) || 0;
    entry.minutes = mins;
    entry.hours = Number((mins / 60).toFixed(2));
  }

  // Weekly study activity across 4 weeks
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
    dailyStudyHours: profile.dailyStudyHours,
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

export const analyticsRepository = {
  async getStreak(userId: string): Promise<StudyStreak> {
    const res = await query<{
      current_streak: number;
      longest_streak: number;
      last_study_date: string | null;
    }>(
      `SELECT current_streak, longest_streak, TO_CHAR(last_study_date, 'YYYY-MM-DD') AS last_study_date
       FROM study_streaks WHERE user_id = $1`,
      [userId]
    );
    if (!res.rows[0]) {
      return { currentStreak: 0, longestStreak: 0, lastStudyDate: null };
    }
    return {
      currentStreak: res.rows[0].current_streak,
      longestStreak: res.rows[0].longest_streak,
      lastStudyDate: res.rows[0].last_study_date,
    };
  },

  async recordReadinessSnapshots(
    userId: string,
    scores: Array<{ subjectId: string; score: number }>
  ): Promise<void> {
    for (const item of scores) {
      await query(
        `INSERT INTO readiness_snapshots (user_id, subject_id, score) VALUES ($1, $2, $3)`,
        [userId, item.subjectId, item.score]
      );
    }
  },

  async getDashboardAnalytics(userId: string): Promise<DashboardAnalytics> {
    const [profile, subjects, exams, chapters, streak, sessions] = await Promise.all([
      profileRepository.getProfile(userId),
      subjectRepository.findAllByUser(userId),
      examRepository.findAllByUser(userId),
      chapterRepository.findAllByUser(userId),
      this.getStreak(userId),
      studyPlanRepository.getSessionsLastDays(userId, 28),
    ]);

    return computeDashboardAnalytics({
      profile,
      subjects,
      exams,
      chapters,
      streak,
      sessions,
    });
  },
};
