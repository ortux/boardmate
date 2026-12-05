import { query } from '../../db/index.ts';
import { Subject } from '../../types/boardmate.ts';

interface SubjectRow {
  id: string;
  user_id: string;
  name: string;
  subject_code: string;
  color: string;
  created_at: Date;
  updated_at: Date;
}

function mapSubject(row: SubjectRow): Subject {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    subjectCode: row.subject_code,
    color: row.color,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

export const subjectRepository = {
  async findAllByUser(userId: string): Promise<Subject[]> {
    const res = await query<SubjectRow>(
      `SELECT id, user_id, name, subject_code, color, created_at, updated_at
       FROM subjects
       WHERE user_id = $1
       ORDER BY created_at ASC`,
      [userId]
    );
    return res.rows.map(mapSubject);
  },

  async findById(userId: string, subjectId: string): Promise<Subject | null> {
    const res = await query<SubjectRow>(
      `SELECT id, user_id, name, subject_code, color, created_at, updated_at
       FROM subjects
       WHERE id = $1 AND user_id = $2`,
      [subjectId, userId]
    );
    return res.rows[0] ? mapSubject(res.rows[0]) : null;
  },

  async create(
    userId: string,
    data: { name: string; subjectCode: string; color: string }
  ): Promise<Subject> {
    const res = await query<SubjectRow>(
      `INSERT INTO subjects (user_id, name, subject_code, color)
       VALUES ($1, $2, $3, $4)
       RETURNING id, user_id, name, subject_code, color, created_at, updated_at`,
      [userId, data.name, data.subjectCode || '', data.color || '#171717']
    );
    return mapSubject(res.rows[0]);
  },

  async update(
    userId: string,
    subjectId: string,
    data: { name: string; subjectCode: string; color: string }
  ): Promise<Subject | null> {
    const res = await query<SubjectRow>(
      `UPDATE subjects
       SET name = $3, subject_code = $4, color = $5, updated_at = NOW()
       WHERE id = $1 AND user_id = $2
       RETURNING id, user_id, name, subject_code, color, created_at, updated_at`,
      [subjectId, userId, data.name, data.subjectCode || '', data.color || '#171717']
    );
    return res.rows[0] ? mapSubject(res.rows[0]) : null;
  },

  async remove(userId: string, subjectId: string): Promise<boolean> {
    const res = await query(`DELETE FROM subjects WHERE id = $1 AND user_id = $2`, [
      subjectId,
      userId,
    ]);
    return (res.rowCount || 0) > 0;
  },
};
