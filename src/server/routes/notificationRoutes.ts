import { Router, Response } from 'express';
import { AuthRequest, isValidUuid, requireAuth } from '../middleware/auth.ts';
import { notificationRepository } from '../repositories/notificationRepository.ts';
import { syncUserReminders } from '../services/reminderService.ts';

export const notificationRouter = Router();
notificationRouter.use(requireAuth);

notificationRouter.get('/notifications', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.authUser!.id;
    await syncUserReminders(userId);
    const notifications = await notificationRepository.findAllByUser(userId);
    return res.json({ notifications });
  } catch (error) {
    console.error('GET /notifications error:', error);
    return res.status(500).json({ error: 'Failed to load notifications.' });
  }
});

notificationRouter.patch('/notifications/:id/read', async (req: AuthRequest, res: Response) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid notification ID.' });
    }
    const isRead = typeof req.body?.isRead === 'boolean' ? req.body.isRead : true;
    await notificationRepository.markRead(req.authUser!.id, req.params.id, isRead);
    return res.json({ ok: true });
  } catch (error) {
    console.error('PATCH /notifications/:id/read error:', error);
    return res.status(500).json({ error: 'Failed to update notification.' });
  }
});

notificationRouter.post('/notifications/read-all', async (req: AuthRequest, res: Response) => {
  try {
    await notificationRepository.markAllRead(req.authUser!.id);
    return res.json({ ok: true });
  } catch (error) {
    console.error('POST /notifications/read-all error:', error);
    return res.status(500).json({ error: 'Failed to mark notifications read.' });
  }
});

notificationRouter.patch('/notifications/:id/dismiss', async (req: AuthRequest, res: Response) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid notification ID.' });
    }
    await notificationRepository.dismiss(req.authUser!.id, req.params.id);
    return res.json({ ok: true });
  } catch (error) {
    console.error('PATCH /notifications/:id/dismiss error:', error);
    return res.status(500).json({ error: 'Failed to dismiss notification.' });
  }
});
