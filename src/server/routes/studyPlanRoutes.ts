import { Router, Response } from 'express';
import { generateDailyStudyPlanDraft, getTodayIso } from '../../lib/plannerEngine.ts';
import { AuthRequest, isValidUuid, requireAuth } from '../middleware/auth.ts';
import { chapterRepository } from '../repositories/chapterRepository.ts';
import { examRepository } from '../repositories/examRepository.ts';
import { profileRepository } from '../repositories/profileRepository.ts';
import { studyPlanRepository } from '../repositories/studyPlanRepository.ts';
import { subjectRepository } from '../repositories/subjectRepository.ts';
import {
  Chapter,
  Examination,
  StudentProfile,
  StudyPlan,
  Subject,
} from '../../types/boardmate.ts';
import { createStudyTaskSchema, updateStudyTaskSchema } from '../validators/schemas.ts';

export const studyPlanRouter = Router();
studyPlanRouter.use(requireAuth);

export interface TodayPlanPrefetchedData {
  existingPlan?: StudyPlan | null;
  profile: StudentProfile;
  exams: Examination[];
  subjects: Subject[];
  chapters: Chapter[];
}

export async function buildOrGenerateTodayPlan(
  userId: string,
  forceRegenerate: boolean,
  prefetched?: TodayPlanPrefetchedData
): Promise<StudyPlan> {
  const todayIso = getTodayIso();
  if (!forceRegenerate) {
    const existing =
      prefetched && prefetched.existingPlan !== undefined
        ? prefetched.existingPlan
        : await studyPlanRepository.getPlanForDate(userId, todayIso);
    if (existing && existing.tasks.length > 0) return existing;
  }

  const [profile, exams, subjects, chapters] = prefetched
    ? [prefetched.profile, prefetched.exams, prefetched.subjects, prefetched.chapters]
    : await Promise.all([
        profileRepository.getProfile(userId),
        examRepository.findAllByUser(userId),
        subjectRepository.findAllByUser(userId),
        chapterRepository.findAllByUser(userId),
      ]);

  const draft = generateDailyStudyPlanDraft({
    exams,
    subjects,
    chapters,
    dailyStudyHours: profile.dailyStudyHours,
    todayIso,
  });

  return studyPlanRepository.saveGeneratedPlan(userId, todayIso, draft.tasks, true);
}

studyPlanRouter.get('/study-plan/today', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.authUser!.id;
    const [plan, history] = await Promise.all([
      buildOrGenerateTodayPlan(userId, false),
      studyPlanRepository.getRecentCompletedTasks(userId, 20),
    ]);
    return res.json({ plan, history });
  } catch (error) {
    console.error('GET /study-plan/today error:', error);
    return res.status(500).json({ error: 'Failed to load today study plan.' });
  }
});

studyPlanRouter.post('/study-plan/generate', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.authUser!.id;
    const plan = await buildOrGenerateTodayPlan(userId, true);
    const history = await studyPlanRepository.getRecentCompletedTasks(userId, 20);
    return res.json({ plan, history });
  } catch (error) {
    console.error('POST /study-plan/generate error:', error);
    return res.status(500).json({ error: 'Failed to generate study plan.' });
  }
});

studyPlanRouter.post('/study-plan/reschedule', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.authUser!.id;
    const plan = await buildOrGenerateTodayPlan(userId, true);
    const history = await studyPlanRepository.getRecentCompletedTasks(userId, 20);
    return res.json({ plan, history });
  } catch (error) {
    console.error('POST /study-plan/reschedule error:', error);
    return res.status(500).json({ error: 'Failed to reschedule study plan.' });
  }
});

studyPlanRouter.post('/study-plan/tasks', async (req: AuthRequest, res: Response) => {
  try {
    const parsed = createStudyTaskSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid task data' });
    }
    const plan = await studyPlanRepository.addCustomTask(req.authUser!.id, getTodayIso(), parsed.data);
    return res.status(201).json({ plan });
  } catch (error) {
    console.error('POST /study-plan/tasks error:', error);
    return res.status(500).json({ error: 'Failed to add custom study task.' });
  }
});

studyPlanRouter.put('/study-tasks/:id', async (req: AuthRequest, res: Response) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid task ID.' });
    }
    const parsed = updateStudyTaskSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid task update' });
    }
    const task = await studyPlanRepository.updateTask(req.authUser!.id, req.params.id, parsed.data);
    if (!task) return res.status(404).json({ error: 'Study task not found.' });
    const [plan, history] = await Promise.all([
      studyPlanRepository.getPlanForDate(req.authUser!.id, getTodayIso()),
      studyPlanRepository.getRecentCompletedTasks(req.authUser!.id, 20),
    ]);
    return res.json({ task, plan, history });
  } catch (error) {
    console.error('PUT /study-tasks/:id error:', error);
    return res.status(500).json({ error: 'Failed to update study task.' });
  }
});

studyPlanRouter.patch('/study-tasks/:id/complete', async (req: AuthRequest, res: Response) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid task ID.' });
    }
    const task = await studyPlanRepository.updateTask(req.authUser!.id, req.params.id, {
      status: 'completed',
    });
    if (!task) return res.status(404).json({ error: 'Study task not found.' });
    const [plan, history] = await Promise.all([
      studyPlanRepository.getPlanForDate(req.authUser!.id, getTodayIso()),
      studyPlanRepository.getRecentCompletedTasks(req.authUser!.id, 20),
    ]);
    return res.json({ task, plan, history });
  } catch (error) {
    console.error('PATCH /study-tasks/:id/complete error:', error);
    return res.status(500).json({ error: 'Failed to complete study task.' });
  }
});
