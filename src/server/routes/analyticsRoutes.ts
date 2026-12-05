import { Router, Response } from 'express';
import { AuthRequest, requireAuth } from '../middleware/auth.ts';
import { analyticsRepository } from '../repositories/analyticsRepository.ts';

export const analyticsRouter = Router();
analyticsRouter.use(requireAuth);

analyticsRouter.get('/analytics/dashboard', async (req: AuthRequest, res: Response) => {
  try {
    const analytics = await analyticsRepository.getDashboardAnalytics(req.authUser!.id);
    return res.json(analytics);
  } catch (error) {
    console.error('GET /analytics/dashboard error:', error);
    return res.status(500).json({ error: 'Failed to compute analytics dashboard.' });
  }
});

analyticsRouter.get('/analytics/subjects', async (req: AuthRequest, res: Response) => {
  try {
    const analytics = await analyticsRepository.getDashboardAnalytics(req.authUser!.id);
    return res.json({
      subjectReadiness: analytics.subjectReadiness,
      readinessDisclaimer: analytics.readinessDisclaimer,
    });
  } catch (error) {
    console.error('GET /analytics/subjects error:', error);
    return res.status(500).json({ error: 'Failed to load subject analytics.' });
  }
});

analyticsRouter.get('/analytics/streaks', async (req: AuthRequest, res: Response) => {
  try {
    const streak = await analyticsRepository.getStreak(req.authUser!.id);
    return res.json({ streak });
  } catch (error) {
    console.error('GET /analytics/streaks error:', error);
    return res.status(500).json({ error: 'Failed to load study streaks.' });
  }
});

analyticsRouter.get('/analytics/readiness', async (req: AuthRequest, res: Response) => {
  try {
    const analytics = await analyticsRepository.getDashboardAnalytics(req.authUser!.id);
    return res.json({
      overallReadinessScore: analytics.overallReadinessScore,
      subjectReadiness: analytics.subjectReadiness,
      readinessDisclaimer: analytics.readinessDisclaimer,
    });
  } catch (error) {
    console.error('GET /analytics/readiness error:', error);
    return res.status(500).json({ error: 'Failed to calculate readiness.' });
  }
});
