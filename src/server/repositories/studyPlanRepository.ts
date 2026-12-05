import { query, withTransaction } from '../../db/index.ts';
import { GeneratedTaskDraft, computeStreakFromDates, getTodayIso } from '../../lib/plannerEngine.ts';
import {
  StudyPlan,
  StudySession,
  StudyTask,
  StudyTaskStatus,
  StudyTaskType,
} from '../../types/boardmate.ts';

interface PlanRow {
  id: string;
  plan_date: string;
  total_planned_minutes: number;
  total_completed_minutes: number;
  generated_at: Date;
  updated_at: Date;
}

interface TaskRow {
  id: string;
  study_plan_id: string;
  chapter_id: string | null;
  subject_id: string | null;
  subject_name: string | null;
  subject_color: string | null;
  title: string;
  description: string;
  task_type: StudyTaskType;
  scheduled_start: Date | null;
  duration_minutes: number;
  elapsed_seconds: number;
  status: StudyTaskStatus;
  completed_at: Date | null;
  created_at: Date;
}

function mapTask(row: TaskRow): StudyTask {
  return {
    id: row.id,
    studyPlanId: row.study_plan_id,
    chapterId: row.chapter_id,
    subjectId: row.subject_id,
    subjectName: row.subject_name || undefined,
    subjectColor: row.subject_color || undefined,
    title: row.title,
    description: row.description,
    taskType: row.task_type,
    scheduledStart: row.scheduled_start ? row.scheduled_start.toISOString() : null,
    durationMinutes: row.duration_minutes,
    elapsedSeconds: row.elapsed_seconds,
    status: row.status,
    completedAt: row.completed_at ? row.completed_at.toISOString() : null,
    createdAt: row.created_at.toISOString(),
  };
}

export const studyPlanRepository = {
  async getPlanForDate(userId: string, planDate: string): Promise<StudyPlan | null> {
    const planRes = await query<PlanRow>(
      `SELECT id, TO_CHAR(plan_date, 'YYYY-MM-DD') AS plan_date,
              total_planned_minutes, total_completed_minutes, generated_at, updated_at
       FROM study_plans
       WHERE user_id = $1 AND plan_date = $2::date`,
      [userId, planDate]
    );
    const plan = planRes.rows[0];
    if (!plan) return null;

    const tasksRes = await query<TaskRow>(
      `SELECT t.id, t.study_plan_id, t.chapter_id, t.subject_id,
              s.name AS subject_name, s.color AS subject_color,
              t.title, t.description, t.task_type, t.scheduled_start,
              t.duration_minutes, t.elapsed_seconds, t.status, t.completed_at, t.created_at
       FROM study_tasks t
       LEFT JOIN subjects s ON s.id = t.subject_id AND s.user_id = t.user_id
       WHERE t.study_plan_id = $1 AND t.user_id = $2
       ORDER BY t.created_at ASC`,
      [plan.id, userId]
    );

    return {
      id: plan.id,
      planDate: plan.plan_date,
      totalPlannedMinutes: plan.total_planned_minutes,
      totalCompletedMinutes: plan.total_completed_minutes,
      generatedAt: plan.generated_at.toISOString(),
      updatedAt: plan.updated_at.toISOString(),
      tasks: tasksRes.rows.map(mapTask),
    };
  },

  async saveGeneratedPlan(
    userId: string,
    planDate: string,
    drafts: GeneratedTaskDraft[],
    preserveCompleted: boolean = true
  ): Promise<StudyPlan> {
    await withTransaction(async (client) => {
      const planRes = await client.query<{ id: string }>(
        `INSERT INTO study_plans (user_id, plan_date, total_planned_minutes, total_completed_minutes)
         VALUES ($1, $2::date, 0, 0)
         ON CONFLICT (user_id, plan_date) DO UPDATE SET updated_at = NOW()
         RETURNING id`,
        [userId, planDate]
      );
      const planId = planRes.rows[0].id;

      if (preserveCompleted) {
        await client.query(
          `DELETE FROM study_tasks
           WHERE study_plan_id = $1 AND user_id = $2 AND status <> 'completed'`,
          [planId, userId]
        );
      } else {
        await client.query(`DELETE FROM study_tasks WHERE study_plan_id = $1 AND user_id = $2`, [
          planId,
          userId,
        ]);
      }

      for (const draft of drafts) {
        await client.query(
          `INSERT INTO study_tasks (
             study_plan_id, user_id, chapter_id, subject_id, title, description, task_type, duration_minutes, status
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending')`,
          [
            planId,
            userId,
            draft.chapterId,
            draft.subjectId,
            draft.title,
            draft.description,
            draft.taskType,
            draft.durationMinutes,
          ]
        );
      }

      await client.query(
        `UPDATE study_plans
         SET total_planned_minutes = COALESCE((SELECT SUM(duration_minutes) FROM study_tasks WHERE study_plan_id = $1 AND status <> 'skipped'), 0),
             total_completed_minutes = COALESCE((SELECT SUM(duration_minutes) FROM study_tasks WHERE study_plan_id = $1 AND status = 'completed'), 0),
             generated_at = NOW(),
             updated_at = NOW()
         WHERE id = $1`,
        [planId]
      );
    });

    const plan = await this.getPlanForDate(userId, planDate);
    return plan!;
  },

  async addCustomTask(
    userId: string,
    planDate: string,
    data: {
      subjectId?: string | null;
      chapterId?: string | null;
      title: string;
      description: string;
      taskType: StudyTaskType;
      durationMinutes: number;
    }
  ): Promise<StudyPlan> {
    await withTransaction(async (client) => {
      const planRes = await client.query<{ id: string }>(
        `INSERT INTO study_plans (user_id, plan_date, total_planned_minutes, total_completed_minutes)
         VALUES ($1, $2::date, 0, 0)
         ON CONFLICT (user_id, plan_date) DO UPDATE SET updated_at = NOW()
         RETURNING id`,
        [userId, planDate]
      );
      const planId = planRes.rows[0].id;

      await client.query(
        `INSERT INTO study_tasks (
           study_plan_id, user_id, chapter_id, subject_id, title, description, task_type, duration_minutes, status
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending')`,
        [
          planId,
          userId,
          data.chapterId || null,
          data.subjectId || null,
          data.title,
          data.description || '',
          data.taskType || 'custom',
          data.durationMinutes,
        ]
      );

      await client.query(
        `UPDATE study_plans
         SET total_planned_minutes = COALESCE((SELECT SUM(duration_minutes) FROM study_tasks WHERE study_plan_id = $1 AND status <> 'skipped'), 0),
             updated_at = NOW()
         WHERE id = $1`,
        [planId]
      );
    });

    const plan = await this.getPlanForDate(userId, planDate);
    return plan!;
  },

  async updateTask(
    userId: string,
    taskId: string,
    data: {
      title?: string;
      description?: string;
      durationMinutes?: number;
      elapsedSeconds?: number;
      status?: StudyTaskStatus;
    }
  ): Promise<StudyTask | null> {
    return withTransaction(async (client) => {
      const existing = await client.query<{
        id: string;
        study_plan_id: string;
        subject_id: string | null;
        chapter_id: string | null;
        duration_minutes: number;
        status: StudyTaskStatus;
        task_type: StudyTaskType;
      }>(
        `SELECT id, study_plan_id, subject_id, chapter_id, duration_minutes, status, task_type
         FROM study_tasks WHERE id = $1 AND user_id = $2`,
        [taskId, userId]
      );
      if (!existing.rows[0]) return null;
      const prev = existing.rows[0];
      const nextStatus = data.status ?? prev.status;

      await client.query(
        `UPDATE study_tasks
         SET title = COALESCE($3, title),
             description = COALESCE($4, description),
             duration_minutes = COALESCE($5, duration_minutes),
             elapsed_seconds = COALESCE($6, elapsed_seconds),
             status = $7,
             completed_at = CASE
               WHEN $7 = 'completed' AND completed_at IS NULL THEN NOW()
               WHEN $7 <> 'completed' THEN NULL
               ELSE completed_at
             END
         WHERE id = $1 AND user_id = $2`,
        [
          taskId,
          userId,
          data.title ?? null,
          data.description ?? null,
          data.durationMinutes ?? null,
          data.elapsedSeconds ?? null,
          nextStatus,
        ]
      );

      // Update parent study plan totals
      await client.query(
        `UPDATE study_plans
         SET total_planned_minutes = COALESCE((SELECT SUM(duration_minutes) FROM study_tasks WHERE study_plan_id = $1 AND status <> 'skipped'), 0),
             total_completed_minutes = COALESCE((SELECT SUM(duration_minutes) FROM study_tasks WHERE study_plan_id = $1 AND status = 'completed'), 0),
             updated_at = NOW()
         WHERE id = $1`,
        [prev.study_plan_id]
      );

      // If newly completed, log study session, update revision/practice on chapter if applicable, and recalculate streak
      if (nextStatus === 'completed' && prev.status !== 'completed') {
        const mins = data.durationMinutes ?? prev.duration_minutes;
        await client.query(
          `INSERT INTO study_sessions (user_id, subject_id, chapter_id, start_time, end_time, duration_minutes)
           VALUES ($1, $2, $3, NOW() - ($4 || ' minutes')::interval, NOW(), $4)`,
          [userId, prev.subject_id, prev.chapter_id, mins]
        );

        if (prev.chapter_id && prev.task_type === 'revision') {
          await client.query(
            `UPDATE chapters SET revision_count = revision_count + 1, updated_at = NOW()
             WHERE id = $1 AND user_id = $2`,
            [prev.chapter_id, userId]
          );
        } else if (prev.chapter_id && prev.task_type === 'practice') {
          await client.query(
            `UPDATE chapters SET practice_done = TRUE, updated_at = NOW()
             WHERE id = $1 AND user_id = $2`,
            [prev.chapter_id, userId]
          );
        }

        const datesRes = await client.query<{ d: string }>(
          `SELECT DISTINCT TO_CHAR(start_time AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS d
           FROM study_sessions WHERE user_id = $1 ORDER BY d ASC`,
          [userId]
        );
        const streak = computeStreakFromDates(
          datesRes.rows.map((r) => r.d),
          getTodayIso()
        );
        await client.query(
          `INSERT INTO study_streaks (user_id, current_streak, longest_streak, last_study_date, updated_at)
           VALUES ($1, $2, $3, $4::date, NOW())
           ON CONFLICT (user_id) DO UPDATE SET
             current_streak = EXCLUDED.current_streak,
             longest_streak = GREATEST(study_streaks.longest_streak, EXCLUDED.longest_streak),
             last_study_date = EXCLUDED.last_study_date,
             updated_at = NOW()`,
          [userId, streak.currentStreak, streak.longestStreak, streak.lastStudyDate]
        );
      }

      const updated = await client.query<TaskRow>(
        `SELECT t.id, t.study_plan_id, t.chapter_id, t.subject_id,
                s.name AS subject_name, s.color AS subject_color,
                t.title, t.description, t.task_type, t.scheduled_start,
                t.duration_minutes, t.elapsed_seconds, t.status, t.completed_at, t.created_at
         FROM study_tasks t
         LEFT JOIN subjects s ON s.id = t.subject_id AND s.user_id = t.user_id
         WHERE t.id = $1 AND t.user_id = $2`,
        [taskId, userId]
      );
      return updated.rows[0] ? mapTask(updated.rows[0]) : null;
    });
  },

  async getRecentCompletedTasks(userId: string, limit: number = 20): Promise<StudyTask[]> {
    const res = await query<TaskRow>(
      `SELECT t.id, t.study_plan_id, t.chapter_id, t.subject_id,
              s.name AS subject_name, s.color AS subject_color,
              t.title, t.description, t.task_type, t.scheduled_start,
              t.duration_minutes, t.elapsed_seconds, t.status, t.completed_at, t.created_at
       FROM study_tasks t
       LEFT JOIN subjects s ON s.id = t.subject_id AND s.user_id = t.user_id
       WHERE t.user_id = $1 AND t.status = 'completed'
       ORDER BY t.completed_at DESC NULLS LAST
       LIMIT $2`,
      [userId, limit]
    );
    return res.rows.map(mapTask);
  },

  async getSessionsLastDays(userId: string, days: number = 28): Promise<StudySession[]> {
    const res = await query<{
      id: string;
      subject_id: string | null;
      chapter_id: string | null;
      start_time: Date;
      end_time: Date | null;
      duration_minutes: number;
      created_at: Date;
    }>(
      `SELECT id, subject_id, chapter_id, start_time, end_time, duration_minutes, created_at
       FROM study_sessions
       WHERE user_id = $1 AND start_time >= NOW() - ($2 || ' days')::interval
       ORDER BY start_time ASC`,
      [userId, days]
    );
    return res.rows.map((r) => ({
      id: r.id,
      subjectId: r.subject_id,
      chapterId: r.chapter_id,
      startTime: r.start_time.toISOString(),
      endTime: r.end_time ? r.end_time.toISOString() : null,
      durationMinutes: r.duration_minutes,
      createdAt: r.created_at.toISOString(),
    }));
  },
};
