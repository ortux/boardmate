import { Router, Response } from 'express';
import { EXAM_PRESETS } from '../../lib/presets.ts';
import { AuthRequest, isValidUuid, requireAuth } from '../middleware/auth.ts';
import { chapterRepository } from '../repositories/chapterRepository.ts';
import { examRepository } from '../repositories/examRepository.ts';
import { subjectRepository } from '../repositories/subjectRepository.ts';
import { applyPresetSchema, examSchema } from '../validators/schemas.ts';

export const examRouter = Router();
examRouter.use(requireAuth);

examRouter.get('/exams', async (req: AuthRequest, res: Response) => {
  try {
    const exams = await examRepository.findAllByUser(req.authUser!.id);
    return res.json({ exams });
  } catch (error) {
    console.error('GET /exams error:', error);
    return res.status(500).json({ error: 'Failed to load examinations.' });
  }
});

examRouter.get('/exams/:id', async (req: AuthRequest, res: Response) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid examination ID.' });
    }
    const exam = await examRepository.findById(req.authUser!.id, req.params.id);
    if (!exam) return res.status(404).json({ error: 'Examination not found.' });
    return res.json({ exam });
  } catch (error) {
    console.error('GET /exams/:id error:', error);
    return res.status(500).json({ error: 'Failed to load examination details.' });
  }
});

examRouter.post('/exams', async (req: AuthRequest, res: Response) => {
  try {
    const parsed = examSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid exam data' });
    }
    const userId = req.authUser!.id;
    const data = parsed.data;

    if (data.subjectId) {
      const ownsSubject = await subjectRepository.findById(userId, data.subjectId);
      if (!ownsSubject) {
        return res.status(400).json({ error: 'Selected subject does not exist.' });
      }
    }

    const exam = await examRepository.create(userId, {
      ...data,
      startTime: data.startTime || null,
      endTime: data.endTime || null,
    });
    return res.status(201).json({ exam });
  } catch (error) {
    console.error('POST /exams error:', error);
    return res.status(500).json({ error: 'Failed to create examination.' });
  }
});

examRouter.put('/exams/:id', async (req: AuthRequest, res: Response) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid examination ID.' });
    }
    const parsed = examSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid exam data' });
    }

    const userId = req.authUser!.id;
    const data = parsed.data;
    if (data.subjectId) {
      const ownsSubject = await subjectRepository.findById(userId, data.subjectId);
      if (!ownsSubject) {
        return res.status(400).json({ error: 'Selected subject does not exist.' });
      }
    }

    const exam = await examRepository.update(userId, req.params.id, {
      ...data,
      startTime: data.startTime || null,
      endTime: data.endTime || null,
    });
    if (!exam) return res.status(404).json({ error: 'Examination not found.' });
    return res.json({ exam });
  } catch (error) {
    console.error('PUT /exams/:id error:', error);
    return res.status(500).json({ error: 'Failed to update examination.' });
  }
});

examRouter.post('/exams/:id/duplicate', async (req: AuthRequest, res: Response) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid examination ID.' });
    }
    const exam = await examRepository.duplicate(req.authUser!.id, req.params.id);
    if (!exam) return res.status(404).json({ error: 'Examination not found.' });
    return res.status(201).json({ exam });
  } catch (error) {
    console.error('POST /exams/:id/duplicate error:', error);
    return res.status(500).json({ error: 'Failed to duplicate examination.' });
  }
});

examRouter.delete('/exams/:id', async (req: AuthRequest, res: Response) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid examination ID.' });
    }
    const ok = await examRepository.remove(req.authUser!.id, req.params.id);
    if (!ok) return res.status(404).json({ error: 'Examination not found.' });
    return res.json({ ok: true });
  } catch (error) {
    console.error('DELETE /exams/:id error:', error);
    return res.status(500).json({ error: 'Failed to delete examination.' });
  }
});

examRouter.post('/exams/apply-preset', async (req: AuthRequest, res: Response) => {
  try {
    const parsed = applyPresetSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid preset selection.' });
    }

    const preset = EXAM_PRESETS.find((p) => p.id === parsed.data.presetId);
    if (!preset) {
      return res.status(404).json({ error: 'Selected preset not found.' });
    }

    const userId = req.authUser!.id;
    const existingSubjects = await subjectRepository.findAllByUser(userId);
    const subjectByName = new Map(existingSubjects.map((s) => [s.name.toLowerCase(), s]));

    const baseDate = parsed.data.startDate ? new Date(`${parsed.data.startDate}T00:00:00Z`) : new Date();
    const createdExams = [];
    const createdSubjects = [];

    for (const item of preset.subjects) {
      let subject = subjectByName.get(item.name.toLowerCase());
      if (!subject) {
        subject = await subjectRepository.create(userId, {
          name: item.name,
          subjectCode: item.subjectCode,
          color: item.color,
        });
        subjectByName.set(item.name.toLowerCase(), subject);
        createdSubjects.push(subject);

        // Seed sample editable syllabus chapters
        const examDateObj = new Date(baseDate.getTime() + item.offsetDaysFromStart * 86400000);
        for (let idx = 0; idx < item.sampleChapters.length; idx++) {
          const ch = item.sampleChapters[idx];
          const daysBeforeExam = Math.max(4, Math.round(((item.sampleChapters.length - idx) / item.sampleChapters.length) * (item.offsetDaysFromStart - 5)));
          const targetObj = new Date(examDateObj.getTime() - daysBeforeExam * 86400000);
          const targetIso = targetObj.toISOString().slice(0, 10);

          await chapterRepository.create(userId, subject.id, {
            title: ch.title,
            description: `${preset.board} Class ${preset.classLevel} syllabus topic`,
            difficulty: ch.difficulty,
            priority: ch.priority,
            estimatedHours: ch.estimatedHours,
            targetDate: targetIso,
            status: 'not_started',
            notes: '',
            position: idx,
          });
        }
      }

      const examDateObj = new Date(baseDate.getTime() + item.offsetDaysFromStart * 86400000);
      const examDateIso = examDateObj.toISOString().slice(0, 10);

      const exam = await examRepository.create(userId, {
        subjectId: subject.id,
        title: `${item.name} Board Examination`,
        examDate: examDateIso,
        startTime: item.startTime,
        endTime: item.endTime,
        durationMinutes: item.durationMinutes,
        timezone: req.authUser!.timezone || 'Asia/Kolkata',
        venue: 'Board Examination Center (Update from Admit Card)',
        status: 'upcoming',
        notes: 'Sample schedule date — edit once official board timetable is confirmed.',
        isSample: true,
      });
      createdExams.push(exam);
    }

    return res.status(201).json({
      presetName: preset.presetName,
      disclaimer: preset.disclaimer,
      createdExamsCount: createdExams.length,
      createdSubjectsCount: createdSubjects.length,
    });
  } catch (error) {
    console.error('POST /exams/apply-preset error:', error);
    return res.status(500).json({ error: 'Failed to apply sample schedule preset.' });
  }
});
