import { query } from '../../db/index.ts';
import { NotificationItem } from '../../types/boardmate.ts';

interface NotificationRow {
  id: string;
  title: string;
  message: string;
  type: NotificationItem['type'];
  is_read: boolean;
  dismissed: boolean;
  scheduled_at: Date | null;
  sent_at: Date | null;
  created_at: Date;
}

function mapNotification(row: NotificationRow): NotificationItem {
  return {
    id: row.id,
    title: row.title,
    message: row.message,
    type: row.type,
    isRead: row.is_read,
    dismissed: row.dismissed,
    scheduledAt: row.scheduled_at ? row.scheduled_at.toISOString() : null,
    sentAt: row.sent_at ? row.sent_at.toISOString() : null,
    createdAt: row.created_at.toISOString(),
  };
}

export const notificationRepository = {
  async findAllByUser(userId: string): Promise<NotificationItem[]> {
    const res = await query<NotificationRow>(
      `SELECT id, title, message, type, is_read, dismissed, scheduled_at, sent_at, created_at
       FROM notifications
       WHERE user_id = $1 AND dismissed = FALSE
       ORDER BY created_at DESC
       LIMIT 60`,
      [userId]
    );
    return res.rows.map(mapNotification);
  },

  async createUnique(
    userId: string,
    data: {
      title: string;
      message: string;
      type: NotificationItem['type'];
      dedupKey: string;
    }
  ): Promise<void> {
    const existing = await query<{ id: string }>(
      `SELECT id FROM notifications WHERE user_id = $1 AND dedup_key = $2 LIMIT 1`,
      [userId, data.dedupKey]
    );
    if (existing.rows.length > 0) return;

    await query(
      `INSERT INTO notifications (user_id, title, message, type, dedup_key, sent_at)
       VALUES ($1, $2, $3, $4, $5, NOW())`,
      [userId, data.title, data.message, data.type, data.dedupKey]
    );
  },

  async markRead(userId: string, notificationId: string, isRead: boolean): Promise<boolean> {
    const res = await query(
      `UPDATE notifications SET is_read = $3 WHERE id = $1 AND user_id = $2`,
      [notificationId, userId, isRead]
    );
    return (res.rowCount || 0) > 0;
  },

  async markAllRead(userId: string): Promise<void> {
    await query(`UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND dismissed = FALSE`, [
      userId,
    ]);
  },

  async dismiss(userId: string, notificationId: string): Promise<boolean> {
    const res = await query(
      `UPDATE notifications SET dismissed = TRUE, is_read = TRUE WHERE id = $1 AND user_id = $2`,
      [notificationId, userId]
    );
    return (res.rowCount || 0) > 0;
  },
};
