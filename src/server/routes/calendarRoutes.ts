import { Router, Response } from 'express';
import { generateIcsCalendar } from '../../lib/ics.ts';
import { AuthRequest, isValidUuid, requireAuth } from '../middleware/auth.ts';
import { chapterRepository } from '../repositories/chapterRepository.ts';
import { eventRepository } from '../repositories/eventRepository.ts';
import { examRepository } from '../repositories/examRepository.ts';

export const calendarRouter = Router();
calendarRouter.use(requireAuth);

calendarRouter.get('/calendar', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.authUser!.id;
    const [exams, events, chapters] = await Promise.all([
      examRepository.findAllByUser(userId),
      eventRepository.findAllByUser(userId),
      chapterRepository.findAllByUser(userId),
    ]);
    return res.json({
      exams,
      events,
      chapterDeadlines: chapters.filter((c) => Boolean(c.targetDate)),
    });
  } catch (error) {
    console.error('GET /calendar error:', error);
    return res.status(500).json({ error: 'Failed to load calendar items.' });
  }
});

calendarRouter.get('/calendar/export/ics', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.authUser!.id;
    const examId = typeof req.query.examId === 'string' ? req.query.examId : undefined;

    if (examId) {
      if (!isValidUuid(examId)) {
        return res.status(400).json({ error: 'Invalid exam ID.' });
      }
      const exam = await examRepository.findById(userId, examId);
      if (!exam) return res.status(404).json({ error: 'Examination not found.' });
      const ics = generateIcsCalendar([exam], []);
      res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="boardmate-exam-${exam.examDate}.ics"`);
      return res.send(ics);
    }

    const [exams, events] = await Promise.all([
      examRepository.findAllByUser(userId),
      eventRepository.findAllByUser(userId),
    ]);
    const ics = generateIcsCalendar(exams, events);
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="boardmate-schedule.ics"');
    return res.send(ics);
  } catch (error) {
    console.error('GET /calendar/export/ics error:', error);
    return res.status(500).json({ error: 'Failed to export calendar file.' });
  }
});
