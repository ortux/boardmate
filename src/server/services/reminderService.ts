import { diffDays, getTodayIso } from '../../lib/plannerEngine.ts';
import {
  Chapter,
  Examination,
  ImportantDate,
  StudyPlan,
  UserSettings,
} from '../../types/boardmate.ts';
import { chapterRepository } from '../repositories/chapterRepository.ts';
import { eventRepository } from '../repositories/eventRepository.ts';
import { examRepository } from '../repositories/examRepository.ts';
import { notificationRepository } from '../repositories/notificationRepository.ts';
import { profileRepository } from '../repositories/profileRepository.ts';
import { studyPlanRepository } from '../repositories/studyPlanRepository.ts';

export interface ReminderPrefetchedData {
  settings: UserSettings;
  exams: Examination[];
  events: ImportantDate[];
  chapters: Chapter[];
  todayPlan: StudyPlan | null;
}

/**
 * Deterministic reminder synchronization service.
 * Scans upcoming exams, important dates, chapter deadlines, and today's study plan
 * to generate deduplicated persistent notifications in PostgreSQL.
 */
export async function syncUserReminders(
  userId: string,
  prefetched?: ReminderPrefetchedData
): Promise<void> {
  const [settings, exams, events, chapters, todayPlan] = prefetched
    ? [
        prefetched.settings,
        prefetched.exams,
        prefetched.events,
        prefetched.chapters,
        prefetched.todayPlan,
      ]
    : await Promise.all([
        profileRepository.getSettings(userId),
        examRepository.findAllByUser(userId),
        eventRepository.findAllByUser(userId),
        chapterRepository.findAllByUser(userId),
        studyPlanRepository.getPlanForDate(userId, getTodayIso()),
      ]);

  if (!settings.notificationsEnabled) return;
  const prefs = settings.reminderPreferences;
  const todayIso = getTodayIso();
  const leadDays = prefs.reminderLeadDays || 3;

  // 1. Examination reminders
  if (prefs.examReminders) {
    for (const exam of exams) {
      if (exam.status !== 'upcoming') continue;
      const days = diffDays(todayIso, exam.examDate);
      if (days >= 0 && days <= leadDays) {
        await notificationRepository.createUnique(userId, {
          title: days === 0 ? `Exam Today: ${exam.title}` : `Upcoming Exam in ${days}d: ${exam.title}`,
          message:
            days === 0
              ? `${exam.title} is scheduled today${exam.startTime ? ` at ${exam.startTime}` : ''}${exam.venue ? ` (${exam.venue})` : ''}.`
              : `${exam.title} is on ${exam.examDate}. Review your high-priority revision notes.`,
          type: 'exam',
          dedupKey: `exam:${exam.id}:${todayIso}`,
        });
      }
    }
  }

  // 2. Important date reminders
  if (prefs.importantDateReminders) {
    for (const ev of events) {
      if (ev.status === 'completed' || !ev.reminderEnabled) continue;
      const days = diffDays(todayIso, ev.eventDate);
      if (days >= 0 && days <= leadDays) {
        await notificationRepository.createUnique(userId, {
          title: days === 0 ? `Due Today: ${ev.title}` : `Academic Event in ${days}d: ${ev.title}`,
          message: `${ev.title} (${ev.category.replace(/_/g, ' ')}) is scheduled for ${ev.eventDate}.`,
          type: 'important_date',
          dedupKey: `event:${ev.id}:${todayIso}`,
        });
      }
    }
  }

  // 3. Chapter deadline reminders
  if (prefs.chapterDeadlines) {
    const overdueCount = chapters.filter(
      (c) => c.status !== 'completed' && c.targetDate && diffDays(todayIso, c.targetDate) < 0
    ).length;
    if (overdueCount > 0) {
      await notificationRepository.createUnique(userId, {
        title: `${overdueCount} Overdue Chapter ${overdueCount === 1 ? 'Target' : 'Targets'}`,
        message: `You have ${overdueCount} pending chapter(s) past their target completion date. Check your Preparation Timeline to reschedule.`,
        type: 'deadline',
        dedupKey: `overdue:${todayIso}:${overdueCount}`,
      });
    }
  }

  // 4. Incomplete plan warning
  if (prefs.incompletePlanWarnings && todayPlan && todayPlan.tasks.length > 0) {
    const pendingTasks = todayPlan.tasks.filter((t) => t.status === 'pending' || t.status === 'in_progress');
    if (pendingTasks.length > 0 && new Date().getHours() >= 18) {
      await notificationRepository.createUnique(userId, {
        title: 'Incomplete Study Plan for Today',
        message: `You still have ${pendingTasks.length} pending study task(s) left in today's plan.`,
        type: 'study_plan',
        dedupKey: `incomplete-plan:${todayIso}`,
      });
    }
  }

  // 5. Achievement notification
  const completedChapters = chapters.filter((c) => c.status === 'completed').length;
  if (completedChapters > 0 && completedChapters % 5 === 0) {
    await notificationRepository.createUnique(userId, {
      title: `Milestone Reached: ${completedChapters} Chapters Completed`,
      message: `Great consistency! You have completed ${completedChapters} syllabus chapters toward your board examinations.`,
      type: 'achievement',
      dedupKey: `achievement:chapters:${completedChapters}`,
    });
  }
}
