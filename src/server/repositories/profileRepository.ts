import { query } from '../../db/index.ts';
import {
  BoardType,
  ClassLevel,
  ReminderPreferences,
  StudentProfile,
  ThemePreference,
  UserSettings,
} from '../../types/boardmate.ts';

interface ProfileRow {
  id: string;
  user_id: string;
  board: BoardType;
  class_level: ClassLevel;
  stream: string;
  school_name: string;
  academic_session: string;
  exam_year: number;
  daily_study_hours: number;
  preferred_study_time: StudentProfile['preferredStudyTime'];
  onboarding_completed: boolean;
}

interface SettingsRow {
  theme: ThemePreference;
  notifications_enabled: boolean;
  reminder_preferences: ReminderPreferences;
  updated_at: Date;
}

const DEFAULT_REMINDERS: ReminderPreferences = {
  examReminders: true,
  importantDateReminders: true,
  chapterDeadlines: true,
  dailyStudyReminder: true,
  incompletePlanWarnings: true,
  reminderLeadDays: 3,
  dailyReminderTime: '08:00',
};

function mapProfile(row: ProfileRow): StudentProfile {
  return {
    id: row.id,
    userId: row.user_id,
    board: row.board,
    classLevel: row.class_level,
    stream: row.stream,
    schoolName: row.school_name,
    academicSession: row.academic_session,
    examYear: row.exam_year,
    dailyStudyHours: Number(row.daily_study_hours),
    preferredStudyTime: row.preferred_study_time,
    onboardingCompleted: row.onboarding_completed,
  };
}

export const profileRepository = {
  async getProfile(userId: string): Promise<StudentProfile> {
    const res = await query<ProfileRow>(
      `SELECT id, user_id, board, class_level, stream, school_name, academic_session,
              exam_year, daily_study_hours, preferred_study_time, onboarding_completed
       FROM student_profiles WHERE user_id = $1`,
      [userId]
    );
    if (res.rows[0]) return mapProfile(res.rows[0]);

    const created = await query<ProfileRow>(
      `INSERT INTO student_profiles (user_id) VALUES ($1)
       ON CONFLICT (user_id) DO UPDATE SET updated_at = NOW()
       RETURNING id, user_id, board, class_level, stream, school_name, academic_session,
                 exam_year, daily_study_hours, preferred_study_time, onboarding_completed`,
      [userId]
    );
    return mapProfile(created.rows[0]);
  },

  async upsertProfile(userId: string, data: StudentProfile): Promise<StudentProfile> {
    const res = await query<ProfileRow>(
      `INSERT INTO student_profiles (
         user_id, board, class_level, stream, school_name, academic_session,
         exam_year, daily_study_hours, preferred_study_time, onboarding_completed, updated_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())
       ON CONFLICT (user_id) DO UPDATE SET
         board = EXCLUDED.board,
         class_level = EXCLUDED.class_level,
         stream = EXCLUDED.stream,
         school_name = EXCLUDED.school_name,
         academic_session = EXCLUDED.academic_session,
         exam_year = EXCLUDED.exam_year,
         daily_study_hours = EXCLUDED.daily_study_hours,
         preferred_study_time = EXCLUDED.preferred_study_time,
         onboarding_completed = EXCLUDED.onboarding_completed,
         updated_at = NOW()
       RETURNING id, user_id, board, class_level, stream, school_name, academic_session,
                 exam_year, daily_study_hours, preferred_study_time, onboarding_completed`,
      [
        userId,
        data.board,
        data.classLevel,
        data.stream,
        data.schoolName,
        data.academicSession,
        data.examYear,
        data.dailyStudyHours,
        data.preferredStudyTime,
        data.onboardingCompleted,
      ]
    );
    return mapProfile(res.rows[0]);
  },

  async getSettings(userId: string): Promise<UserSettings> {
    const res = await query<SettingsRow>(
      `SELECT theme, notifications_enabled, reminder_preferences, updated_at
       FROM user_settings WHERE user_id = $1`,
      [userId]
    );
    if (res.rows[0]) {
      return {
        theme: res.rows[0].theme,
        notificationsEnabled: res.rows[0].notifications_enabled,
        reminderPreferences: { ...DEFAULT_REMINDERS, ...(res.rows[0].reminder_preferences || {}) },
        updatedAt: res.rows[0].updated_at.toISOString(),
      };
    }
    return {
      theme: 'system',
      notificationsEnabled: true,
      reminderPreferences: DEFAULT_REMINDERS,
    };
  },

  async updateSettings(userId: string, data: Partial<UserSettings>): Promise<UserSettings> {
    const current = await this.getSettings(userId);
    const nextTheme = data.theme ?? current.theme;
    const nextEnabled = data.notificationsEnabled ?? current.notificationsEnabled;
    const nextPrefs = data.reminderPreferences
      ? { ...current.reminderPreferences, ...data.reminderPreferences }
      : current.reminderPreferences;

    const res = await query<SettingsRow>(
      `INSERT INTO user_settings (user_id, theme, notifications_enabled, reminder_preferences, updated_at)
       VALUES ($1, $2, $3, $4::jsonb, NOW())
       ON CONFLICT (user_id) DO UPDATE SET
         theme = EXCLUDED.theme,
         notifications_enabled = EXCLUDED.notifications_enabled,
         reminder_preferences = EXCLUDED.reminder_preferences,
         updated_at = NOW()
       RETURNING theme, notifications_enabled, reminder_preferences, updated_at`,
      [userId, nextTheme, nextEnabled, JSON.stringify(nextPrefs)]
    );
    return {
      theme: res.rows[0].theme,
      notificationsEnabled: res.rows[0].notifications_enabled,
      reminderPreferences: { ...DEFAULT_REMINDERS, ...(res.rows[0].reminder_preferences || {}) },
      updatedAt: res.rows[0].updated_at.toISOString(),
    };
  },
};
