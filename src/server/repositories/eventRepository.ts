import { query } from '../../db/index.ts';
import { ImportantDate, ImportantDateCategory } from '../../types/boardmate.ts';

interface EventRow {
  id: string;
  user_id: string;
  title: string;
  category: ImportantDateCategory;
  event_date: string;
  event_time: string | null;
  timezone: string;
  description: string;
  reminder_enabled: boolean;
  status: 'pending' | 'completed';
  created_at: Date;
  updated_at: Date;
}

function mapEvent(row: EventRow): ImportantDate {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    category: row.category,
    eventDate: row.event_date,
    eventTime: row.event_time || null,
    timezone: row.timezone,
    description: row.description,
    reminderEnabled: row.reminder_enabled,
    status: row.status,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

export const eventRepository = {
  async findAllByUser(userId: string): Promise<ImportantDate[]> {
    const res = await query<EventRow>(
      `SELECT id, user_id, title, category, TO_CHAR(event_date, 'YYYY-MM-DD') AS event_date,
              event_time, timezone, description, reminder_enabled, status, created_at, updated_at
       FROM important_dates
       WHERE user_id = $1
       ORDER BY event_date ASC, event_time ASC NULLS LAST`,
      [userId]
    );
    return res.rows.map(mapEvent);
  },

  async create(
    userId: string,
    data: {
      title: string;
      category: ImportantDateCategory;
      eventDate: string;
      eventTime?: string | null;
      timezone: string;
      description: string;
      reminderEnabled: boolean;
      status: 'pending' | 'completed';
    }
  ): Promise<ImportantDate> {
    const res = await query<EventRow>(
      `INSERT INTO important_dates (
         user_id, title, category, event_date, event_time, timezone, description, reminder_enabled, status
       )
       VALUES ($1, $2, $3, $4::date, $5, $6, $7, $8, $9)
       RETURNING id, user_id, title, category, TO_CHAR(event_date, 'YYYY-MM-DD') AS event_date,
                 event_time, timezone, description, reminder_enabled, status, created_at, updated_at`,
      [
        userId,
        data.title,
        data.category,
        data.eventDate,
        data.eventTime || null,
        data.timezone || 'Asia/Kolkata',
        data.description || '',
        data.reminderEnabled,
        data.status || 'pending',
      ]
    );
    return mapEvent(res.rows[0]);
  },

  async update(
    userId: string,
    eventId: string,
    data: {
      title: string;
      category: ImportantDateCategory;
      eventDate: string;
      eventTime?: string | null;
      timezone: string;
      description: string;
      reminderEnabled: boolean;
      status: 'pending' | 'completed';
    }
  ): Promise<ImportantDate | null> {
    const res = await query<EventRow>(
      `UPDATE important_dates
       SET title = $3, category = $4, event_date = $5::date, event_time = $6,
           timezone = $7, description = $8, reminder_enabled = $9, status = $10, updated_at = NOW()
       WHERE id = $1 AND user_id = $2
       RETURNING id, user_id, title, category, TO_CHAR(event_date, 'YYYY-MM-DD') AS event_date,
                 event_time, timezone, description, reminder_enabled, status, created_at, updated_at`,
      [
        eventId,
        userId,
        data.title,
        data.category,
        data.eventDate,
        data.eventTime || null,
        data.timezone || 'Asia/Kolkata',
        data.description || '',
        data.reminderEnabled,
        data.status,
      ]
    );
    return res.rows[0] ? mapEvent(res.rows[0]) : null;
  },

  async remove(userId: string, eventId: string): Promise<boolean> {
    const res = await query(`DELETE FROM important_dates WHERE id = $1 AND user_id = $2`, [
      eventId,
      userId,
    ]);
    return (res.rowCount || 0) > 0;
  },
};
