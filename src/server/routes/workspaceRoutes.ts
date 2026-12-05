import { Router, Response } from 'express';
import { getTodayIso } from '../../lib/plannerEngine.ts';
import { AuthRequest, requireAuth } from '../middleware/auth.ts';
import { analyticsRepository, computeDashboardAnalytics } from '../repositories/analyticsRepository.ts';
import { chapterRepository } from '../repositories/chapterRepository.ts';
import { eventRepository } from '../repositories/eventRepository.ts';
import { examRepository } from '../repositories/examRepository.ts';
import { notificationRepository } from '../repositories/notificationRepository.ts';
import { profileRepository } from '../repositories/profileRepository.ts';
import { studyPlanRepository } from '../repositories/studyPlanRepository.ts';
import { subjectRepository } from '../repositories/subjectRepository.ts';
import { syncUserReminders } from '../services/reminderService.ts';
import { buildOrGenerateTodayPlan } from './studyPlanRoutes.ts';

export const workspaceRouter = Router();
workspaceRouter.use(requireAuth);

/**
 * GET /api/workspace
 * Single combined bootstrap endpoint that loads all authenticated student workspace data
 * in one HTTP request and zero duplicate SQL queries, preventing serverless connection storms.
 */
workspaceRouter.get('/workspace', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.authUser!.id;
    const todayIso = getTodayIso();

    const [
      profile,
      settings,
      subjects,
      chapters,
      exams,
      events,
      existingPlan,
      history,
      streak,
      sessions,
    ] = await Promise.all([
      profileRepository.getProfile(userId),
      profileRepository.getSettings(userId),
      subjectRepository.findAllByUser(userId),
      chapterRepository.findAllByUser(userId),
      examRepository.findAllByUser(userId),
      eventRepository.findAllByUser(userId),
      studyPlanRepository.getPlanForDate(userId, todayIso),
      studyPlanRepository.getRecentCompletedTasks(userId, 20),
      analyticsRepository.getStreak(userId),
      studyPlanRepository.getSessionsLastDays(userId, 28),
    ]);

    const plan = await buildOrGenerateTodayPlan(userId, false, {
      existingPlan,
      profile,
      exams,
      subjects,
      chapters,
    });

    await syncUserReminders(userId, {
      settings,
      exams,
      events,
      chapters,
      todayPlan: plan,
    });

    const notifications = await notificationRepository.findAllByUser(userId);
    const analytics = computeDashboardAnalytics({
      profile,
      subjects,
      exams,
      chapters,
      streak,
      sessions,
    });

    return res.json({
      subjects,
      chapters,
      exams,
      events,
      plan,
      history,
      notifications,
      analytics,
    });
  } catch (error) {
    console.error('GET /workspace error:', error);
    return res.status(500).json({ error: 'Failed to load student workspace.' });
  }
});
