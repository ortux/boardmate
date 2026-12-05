import { Router, Response } from 'express';
import { AuthRequest, isValidUuid, requireAuth } from '../middleware/auth.ts';
import { eventRepository } from '../repositories/eventRepository.ts';
import { importantDateSchema } from '../validators/schemas.ts';

export const eventRouter = Router();
eventRouter.use(requireAuth);

eventRouter.get('/events', async (req: AuthRequest, res: Response) => {
  try {
    const events = await eventRepository.findAllByUser(req.authUser!.id);
    return res.json({ events });
  } catch (error) {
    console.error('GET /events error:', error);
    return res.status(500).json({ error: 'Failed to load important dates.' });
  }
});

eventRouter.post('/events', async (req: AuthRequest, res: Response) => {
  try {
    const parsed = importantDateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid event data' });
    }
    const event = await eventRepository.create(req.authUser!.id, {
      ...parsed.data,
      eventTime: parsed.data.eventTime || null,
    });
    return res.status(201).json({ event });
  } catch (error) {
    console.error('POST /events error:', error);
    return res.status(500).json({ error: 'Failed to create academic event.' });
  }
});

eventRouter.put('/events/:id', async (req: AuthRequest, res: Response) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid event ID.' });
    }
    const parsed = importantDateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid event data' });
    }
    const event = await eventRepository.update(req.authUser!.id, req.params.id, {
      ...parsed.data,
      eventTime: parsed.data.eventTime || null,
    });
    if (!event) return res.status(404).json({ error: 'Important date not found.' });
    return res.json({ event });
  } catch (error) {
    console.error('PUT /events/:id error:', error);
    return res.status(500).json({ error: 'Failed to update academic event.' });
  }
});

eventRouter.delete('/events/:id', async (req: AuthRequest, res: Response) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid event ID.' });
    }
    const ok = await eventRepository.remove(req.authUser!.id, req.params.id);
    if (!ok) return res.status(404).json({ error: 'Important date not found.' });
    return res.json({ ok: true });
  } catch (error) {
    console.error('DELETE /events/:id error:', error);
    return res.status(500).json({ error: 'Failed to delete academic event.' });
  }
});
