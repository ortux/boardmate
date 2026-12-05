import { query, withTransaction } from '../../db/index.ts';
import {
  Chapter,
  ChapterDifficulty,
  ChapterPriority,
  ChapterStatus,
} from '../../types/boardmate.ts';

interface ChapterRow {
  id: string;
  user_id: string;
  subject_id: string;
  title: string;
  description: string;
  difficulty: ChapterDifficulty;
  priority: ChapterPriority;
  estimated_hours: number;
  target_date: string | null;
  completed_at: Date | null;
  status: ChapterStatus;
  revision_count: number;
  practice_done: boolean;
  notes: string;
  position: number;
  created_at: Date;
  updated_at: Date;
}

function mapChapter(row: ChapterRow): Chapter {
  return {
    id: row.id,
    userId: row.user_id,
    subjectId: row.subject_id,
    title: row.title,
    description: row.description,
    difficulty: row.difficulty,
    priority: row.priority,
    estimatedHours: Number(row.estimated_hours),
    targetDate: row.target_date || null,
    completedAt: row.completed_at ? row.completed_at.toISOString() : null,
    status: row.status,
    revisionCount: row.revision_count,
    practiceDone: row.practice_done,
    notes: row.notes,
    position: row.position,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

const SELECT_CHAPTER_COLS = `
  id, user_id, subject_id, title, description, difficulty, priority, estimated_hours,
  TO_CHAR(target_date, 'YYYY-MM-DD') AS target_date, completed_at, status,
  revision_count, practice_done, notes, position, created_at, updated_at
`;

export const chapterRepository = {
  async findAllByUser(userId: string): Promise<Chapter[]> {
    const res = await query<ChapterRow>(
      `SELECT ${SELECT_CHAPTER_COLS}
       FROM chapters
       WHERE user_id = $1
       ORDER BY subject_id ASC, position ASC, created_at ASC`,
      [userId]
    );
    return res.rows.map(mapChapter);
  },

  async findBySubject(userId: string, subjectId: string): Promise<Chapter[]> {
    const res = await query<ChapterRow>(
      `SELECT ${SELECT_CHAPTER_COLS}
       FROM chapters
       WHERE user_id = $1 AND subject_id = $2
       ORDER BY position ASC, created_at ASC`,
      [userId, subjectId]
    );
    return res.rows.map(mapChapter);
  },

  async create(
    userId: string,
    subjectId: string,
    data: {
      title: string;
      description: string;
      difficulty: ChapterDifficulty;
      priority: ChapterPriority;
      estimatedHours: number;
      targetDate?: string | null;
      status: ChapterStatus;
      revisionCount?: number;
      practiceDone?: boolean;
      notes: string;
      position?: number;
    }
  ): Promise<Chapter> {
    let pos = data.position;
    if (pos === undefined) {
      const maxRes = await query<{ max_pos: number }>(
        `SELECT COALESCE(MAX(position), -1) AS max_pos FROM chapters WHERE user_id = $1 AND subject_id = $2`,
        [userId, subjectId]
      );
      pos = Number(maxRes.rows[0]?.max_pos ?? -1) + 1;
    }

    const completedAt = data.status === 'completed' ? new Date() : null;
    const res = await query<ChapterRow>(
      `INSERT INTO chapters (
         user_id, subject_id, title, description, difficulty, priority, estimated_hours,
         target_date, completed_at, status, revision_count, practice_done, notes, position
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::date, $9, $10, $11, $12, $13, $14)
       RETURNING ${SELECT_CHAPTER_COLS}`,
      [
        userId,
        subjectId,
        data.title,
        data.description || '',
        data.difficulty,
        data.priority,
        data.estimatedHours,
        data.targetDate || null,
        completedAt,
        data.status,
        data.revisionCount || 0,
        Boolean(data.practiceDone),
        data.notes || '',
        pos,
      ]
    );
    return mapChapter(res.rows[0]);
  },

  async update(
    userId: string,
    chapterId: string,
    data: {
      title: string;
      description: string;
      difficulty: ChapterDifficulty;
      priority: ChapterPriority;
      estimatedHours: number;
      targetDate?: string | null;
      status: ChapterStatus;
      revisionCount?: number;
      practiceDone?: boolean;
      notes: string;
    }
  ): Promise<Chapter | null> {
    const res = await query<ChapterRow>(
      `UPDATE chapters
       SET title = $3,
           description = $4,
           difficulty = $5,
           priority = $6,
           estimated_hours = $7,
           target_date = $8::date,
           status = $9,
           completed_at = CASE
             WHEN $9 = 'completed' AND completed_at IS NULL THEN NOW()
             WHEN $9 <> 'completed' THEN NULL
             ELSE completed_at
           END,
           revision_count = COALESCE($10, revision_count),
           practice_done = COALESCE($11, practice_done),
           notes = $12,
           updated_at = NOW()
       WHERE id = $1 AND user_id = $2
       RETURNING ${SELECT_CHAPTER_COLS}`,
      [
        chapterId,
        userId,
        data.title,
        data.description || '',
        data.difficulty,
        data.priority,
        data.estimatedHours,
        data.targetDate || null,
        data.status,
        data.revisionCount ?? null,
        data.practiceDone ?? null,
        data.notes || '',
      ]
    );
    return res.rows[0] ? mapChapter(res.rows[0]) : null;
  },

  async toggleComplete(
    userId: string,
    chapterId: string,
    status: ChapterStatus
  ): Promise<Chapter | null> {
    const res = await query<ChapterRow>(
      `UPDATE chapters
       SET status = $3,
           completed_at = CASE WHEN $3 = 'completed' THEN NOW() ELSE NULL END,
           updated_at = NOW()
       WHERE id = $1 AND user_id = $2
       RETURNING ${SELECT_CHAPTER_COLS}`,
      [chapterId, userId, status]
    );
    return res.rows[0] ? mapChapter(res.rows[0]) : null;
  },

  async reorder(userId: string, subjectId: string, chapterIds: string[]): Promise<void> {
    await withTransaction(async (client) => {
      for (let i = 0; i < chapterIds.length; i++) {
        await client.query(
          `UPDATE chapters SET position = $1, updated_at = NOW()
           WHERE id = $2 AND user_id = $3 AND subject_id = $4`,
          [i, chapterIds[i], userId, subjectId]
        );
      }
    });
  },

  async remove(userId: string, chapterId: string): Promise<boolean> {
    const res = await query(`DELETE FROM chapters WHERE id = $1 AND user_id = $2`, [
      chapterId,
      userId,
    ]);
    return (res.rowCount || 0) > 0;
  },
};
