import { Router, Response } from 'express';
import { AuthRequest, isValidUuid, requireAuth } from '../middleware/auth.ts';
import { chapterRepository } from '../repositories/chapterRepository.ts';
import { subjectRepository } from '../repositories/subjectRepository.ts';
import { chapterSchema, reorderChaptersSchema, subjectSchema } from '../validators/schemas.ts';

export const subjectRouter = Router();
subjectRouter.use(requireAuth);

subjectRouter.get('/subjects', async (req: AuthRequest, res: Response) => {
  try {
    const [subjects, chapters] = await Promise.all([
      subjectRepository.findAllByUser(req.authUser!.id),
      chapterRepository.findAllByUser(req.authUser!.id),
    ]);
    return res.json({ subjects, chapters });
  } catch (error) {
    console.error('GET /subjects error:', error);
    return res.status(500).json({ error: 'Failed to load subjects.' });
  }
});

subjectRouter.post('/subjects', async (req: AuthRequest, res: Response) => {
  try {
    const parsed = subjectSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid subject data' });
    }
    const subject = await subjectRepository.create(req.authUser!.id, parsed.data);
    return res.status(201).json({ subject });
  } catch (error) {
    console.error('POST /subjects error:', error);
    return res.status(500).json({ error: 'Failed to create subject.' });
  }
});

subjectRouter.put('/subjects/:id', async (req: AuthRequest, res: Response) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid subject ID.' });
    }
    const parsed = subjectSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid subject data' });
    }
    const subject = await subjectRepository.update(req.authUser!.id, req.params.id, parsed.data);
    if (!subject) return res.status(404).json({ error: 'Subject not found.' });
    return res.json({ subject });
  } catch (error) {
    console.error('PUT /subjects/:id error:', error);
    return res.status(500).json({ error: 'Failed to update subject.' });
  }
});

subjectRouter.delete('/subjects/:id', async (req: AuthRequest, res: Response) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid subject ID.' });
    }
    const ok = await subjectRepository.remove(req.authUser!.id, req.params.id);
    if (!ok) return res.status(404).json({ error: 'Subject not found.' });
    return res.json({ ok: true });
  } catch (error) {
    console.error('DELETE /subjects/:id error:', error);
    return res.status(500).json({ error: 'Failed to delete subject.' });
  }
});

subjectRouter.get('/subjects/:id/chapters', async (req: AuthRequest, res: Response) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid subject ID.' });
    }
    const chapters = await chapterRepository.findBySubject(req.authUser!.id, req.params.id);
    return res.json({ chapters });
  } catch (error) {
    console.error('GET /subjects/:id/chapters error:', error);
    return res.status(500).json({ error: 'Failed to load chapters.' });
  }
});

subjectRouter.post('/subjects/:id/chapters', async (req: AuthRequest, res: Response) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid subject ID.' });
    }
    const subject = await subjectRepository.findById(req.authUser!.id, req.params.id);
    if (!subject) return res.status(404).json({ error: 'Subject not found.' });

    const parsed = chapterSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid chapter data' });
    }
    const chapter = await chapterRepository.create(req.authUser!.id, req.params.id, {
      ...parsed.data,
      targetDate: parsed.data.targetDate || null,
    });
    return res.status(201).json({ chapter });
  } catch (error) {
    console.error('POST /subjects/:id/chapters error:', error);
    return res.status(500).json({ error: 'Failed to create chapter.' });
  }
});

subjectRouter.put('/subjects/:id/chapters/reorder', async (req: AuthRequest, res: Response) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid subject ID.' });
    }
    const parsed = reorderChaptersSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid chapter order list.' });
    }
    await chapterRepository.reorder(req.authUser!.id, req.params.id, parsed.data.chapterIds);
    return res.json({ ok: true });
  } catch (error) {
    console.error('PUT /subjects/:id/chapters/reorder error:', error);
    return res.status(500).json({ error: 'Failed to reorder chapters.' });
  }
});

subjectRouter.put('/chapters/:id', async (req: AuthRequest, res: Response) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid chapter ID.' });
    }
    const parsed = chapterSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid chapter data' });
    }
    const chapter = await chapterRepository.update(req.authUser!.id, req.params.id, {
      ...parsed.data,
      targetDate: parsed.data.targetDate || null,
    });
    if (!chapter) return res.status(404).json({ error: 'Chapter not found.' });
    return res.json({ chapter });
  } catch (error) {
    console.error('PUT /chapters/:id error:', error);
    return res.status(500).json({ error: 'Failed to update chapter.' });
  }
});

subjectRouter.patch('/chapters/:id/complete', async (req: AuthRequest, res: Response) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid chapter ID.' });
    }
    const status = req.body?.status;
    if (!['not_started', 'in_progress', 'completed'].includes(status)) {
      return res.status(400).json({ error: 'Invalid chapter status.' });
    }
    const chapter = await chapterRepository.toggleComplete(req.authUser!.id, req.params.id, status);
    if (!chapter) return res.status(404).json({ error: 'Chapter not found.' });
    return res.json({ chapter });
  } catch (error) {
    console.error('PATCH /chapters/:id/complete error:', error);
    return res.status(500).json({ error: 'Failed to update chapter status.' });
  }
});

subjectRouter.delete('/chapters/:id', async (req: AuthRequest, res: Response) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid chapter ID.' });
    }
    const ok = await chapterRepository.remove(req.authUser!.id, req.params.id);
    if (!ok) return res.status(404).json({ error: 'Chapter not found.' });
    return res.json({ ok: true });
  } catch (error) {
    console.error('DELETE /chapters/:id error:', error);
    return res.status(500).json({ error: 'Failed to delete chapter.' });
  }
});
