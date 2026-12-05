import { query } from '../../db/index.ts';
import { ExamStatus, Examination } from '../../types/boardmate.ts';

interface ExamRow {
  id: string;
  user_id: string;
  subject_id: string | null;
  subject_name: string | null;
  subject_code: string | null;
  subject_color: string | null;
  title: string;
  exam_date: string;
  start_time: string | null;
  end_time: string | null;
  duration_minutes: number;
  timezone: string;
  venue: string;
  status: ExamStatus;
  notes: string;
  is_sample: boolean;
  created_at: Date;
  updated_at: Date;
}

function mapExam(row: ExamRow): Examination {
  return {
    id: row.id,
    userId: row.user_id,
    subjectId: row.subject_id,
    subjectName: row.subject_name || undefined,
    subjectCode: row.subject_code || undefined,
    subjectColor: row.subject_color || undefined,
    title: row.title,
    examDate: row.exam_date,
    startTime: row.start_time || null,
    endTime: row.end_time || null,
    durationMinutes: row.duration_minutes,
    timezone: row.timezone,
    venue: row.venue,
    status: row.status,
    notes: row.notes,
    isSample: row.is_sample,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

const SELECT_EXAM_COLS = `
  e.id, e.user_id, e.subject_id,
  s.name AS subject_name, s.subject_code, s.color AS subject_color,
  e.title, TO_CHAR(e.exam_date, 'YYYY-MM-DD') AS exam_date,
  e.start_time, e.end_time, e.duration_minutes, e.timezone,
  e.venue, e.status, e.notes, e.is_sample, e.created_at, e.updated_at
`;

export const examRepository = {
  async findAllByUser(userId: string): Promise<Examination[]> {
    const res = await query<ExamRow>(
      `SELECT ${SELECT_EXAM_COLS}
       FROM examinations e
       LEFT JOIN subjects s ON s.id = e.subject_id AND s.user_id = e.user_id
       WHERE e.user_id = $1
       ORDER BY e.exam_date ASC, e.start_time ASC NULLS LAST`,
      [userId]
    );
    return res.rows.map(mapExam);
  },

  async findById(userId: string, examId: string): Promise<Examination | null> {
    const res = await query<ExamRow>(
      `SELECT ${SELECT_EXAM_COLS}
       FROM examinations e
       LEFT JOIN subjects s ON s.id = e.subject_id AND s.user_id = e.user_id
       WHERE e.id = $1 AND e.user_id = $2`,
      [examId, userId]
    );
    return res.rows[0] ? mapExam(res.rows[0]) : null;
  },

  async create(
    userId: string,
    data: {
      subjectId?: string | null;
      title: string;
      examDate: string;
      startTime?: string | null;
      endTime?: string | null;
      durationMinutes: number;
      timezone: string;
      venue: string;
      status: ExamStatus;
      notes: string;
      isSample?: boolean;
    }
  ): Promise<Examination> {
    const inserted = await query<{ id: string }>(
      `INSERT INTO examinations (
         user_id, subject_id, title, exam_date, start_time, end_time,
         duration_minutes, timezone, venue, status, notes, is_sample
       )
       VALUES ($1, $2, $3, $4::date, $5, $6, $7, $8, $9, $10, $11, $12)
       RETURNING id`,
      [
        userId,
        data.subjectId || null,
        data.title,
        data.examDate,
        data.startTime || null,
        data.endTime || null,
        data.durationMinutes,
        data.timezone || 'Asia/Kolkata',
        data.venue || '',
        data.status || 'upcoming',
        data.notes || '',
        Boolean(data.isSample),
      ]
    );
    const exam = await this.findById(userId, inserted.rows[0].id);
    return exam!;
  },

  async update(
    userId: string,
    examId: string,
    data: {
      subjectId?: string | null;
      title: string;
      examDate: string;
      startTime?: string | null;
      endTime?: string | null;
      durationMinutes: number;
      timezone: string;
      venue: string;
      status: ExamStatus;
      notes: string;
      isSample?: boolean;
    }
  ): Promise<Examination | null> {
    const res = await query(
      `UPDATE examinations
       SET subject_id = $3, title = $4, exam_date = $5::date, start_time = $6,
           end_time = $7, duration_minutes = $8, timezone = $9, venue = $10,
           status = $11, notes = $12, is_sample = $13, updated_at = NOW()
       WHERE id = $1 AND user_id = $2`,
      [
        examId,
        userId,
        data.subjectId || null,
        data.title,
        data.examDate,
        data.startTime || null,
        data.endTime || null,
        data.durationMinutes,
        data.timezone || 'Asia/Kolkata',
        data.venue || '',
        data.status || 'upcoming',
        data.notes || '',
        Boolean(data.isSample),
      ]
    );
    if ((res.rowCount || 0) === 0) return null;
    return this.findById(userId, examId);
  },

  async duplicate(userId: string, examId: string): Promise<Examination | null> {
    const existing = await this.findById(userId, examId);
    if (!existing) return null;
    return this.create(userId, {
      subjectId: existing.subjectId,
      title: `${existing.title} (Copy)`,
      examDate: existing.examDate,
      startTime: existing.startTime,
      endTime: existing.endTime,
      durationMinutes: existing.durationMinutes,
      timezone: existing.timezone,
      venue: existing.venue,
      status: 'upcoming',
      notes: existing.notes,
      isSample: existing.isSample,
    });
  },

  async remove(userId: string, examId: string): Promise<boolean> {
    const res = await query(`DELETE FROM examinations WHERE id = $1 AND user_id = $2`, [
      examId,
      userId,
    ]);
    return (res.rowCount || 0) > 0;
  },
};
