import { z } from 'zod';

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().email('Please enter a valid email address').max(255),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password is too long'),
  timezone: z.string().trim().min(2).max(80).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  timezone: z.string().trim().min(2).max(80).optional(),
  board: z.enum(['CBSE', 'ICSE', 'ISC', 'State Board', 'Other']),
  classLevel: z.enum(['10', '12']),
  stream: z.string().trim().min(1).max(100),
  schoolName: z.string().trim().max(180).default(''),
  academicSession: z.string().trim().min(4).max(32),
  examYear: z.coerce.number().int().min(2024).max(2035),
  dailyStudyHours: z.coerce.number().min(0.5).max(16),
  preferredStudyTime: z.enum(['Morning', 'Afternoon', 'Evening', 'Night']),
  onboardingCompleted: z.boolean().optional(),
});

export const settingsSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']).optional(),
  notificationsEnabled: z.boolean().optional(),
  reminderPreferences: z
    .object({
      examReminders: z.boolean(),
      importantDateReminders: z.boolean(),
      chapterDeadlines: z.boolean(),
      dailyStudyReminder: z.boolean(),
      incompletePlanWarnings: z.boolean(),
      reminderLeadDays: z.number().int().min(1).max(30),
      dailyReminderTime: z.string().regex(timeRegex),
    })
    .optional(),
});

export const subjectSchema = z.object({
  name: z.string().trim().min(1, 'Subject name is required').max(120),
  subjectCode: z.string().trim().max(32).optional().default(''),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid hex color')
    .optional()
    .default('#171717'),
});

export const examSchema = z.object({
  subjectId: z.string().uuid().nullable().optional(),
  title: z.string().trim().min(1, 'Examination title is required').max(180),
  examDate: z.string().regex(isoDateRegex, 'Date must be YYYY-MM-DD'),
  startTime: z.string().regex(timeRegex).nullable().optional().or(z.literal('')),
  endTime: z.string().regex(timeRegex).nullable().optional().or(z.literal('')),
  durationMinutes: z.coerce.number().int().min(15).max(600).optional().default(180),
  timezone: z.string().trim().min(2).max(80).optional().default('Asia/Kolkata'),
  venue: z.string().trim().max(240).optional().default(''),
  status: z.enum(['upcoming', 'completed', 'postponed', 'cancelled']).optional().default('upcoming'),
  notes: z.string().trim().max(2000).optional().default(''),
  isSample: z.boolean().optional().default(false),
});

export const importantDateSchema = z.object({
  title: z.string().trim().min(1, 'Event title is required').max(180),
  category: z.enum([
    'practical',
    'admit_card',
    'pre_board',
    'internal_assessment',
    'project_submission',
    'assignment_deadline',
    'viva',
    'result_declaration',
    'other',
  ]),
  eventDate: z.string().regex(isoDateRegex, 'Date must be YYYY-MM-DD'),
  eventTime: z.string().regex(timeRegex).nullable().optional().or(z.literal('')),
  timezone: z.string().trim().min(2).max(80).optional().default('Asia/Kolkata'),
  description: z.string().trim().max(2000).optional().default(''),
  reminderEnabled: z.boolean().optional().default(true),
  status: z.enum(['pending', 'completed']).optional().default('pending'),
});

export const chapterSchema = z.object({
  title: z.string().trim().min(1, 'Chapter title is required').max(200),
  description: z.string().trim().max(2000).optional().default(''),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional().default('medium'),
  priority: z.enum(['low', 'medium', 'high']).optional().default('medium'),
  estimatedHours: z.coerce.number().min(0.25).max(100).optional().default(2),
  targetDate: z.string().regex(isoDateRegex).nullable().optional().or(z.literal('')),
  status: z.enum(['not_started', 'in_progress', 'completed']).optional().default('not_started'),
  revisionCount: z.coerce.number().int().min(0).max(50).optional().default(0),
  practiceDone: z.boolean().optional().default(false),
  notes: z.string().trim().max(4000).optional().default(''),
  position: z.coerce.number().int().min(0).optional(),
});

export const reorderChaptersSchema = z.object({
  chapterIds: z.array(z.string().uuid()).min(1),
});

export const createStudyTaskSchema = z.object({
  subjectId: z.string().uuid().nullable().optional(),
  chapterId: z.string().uuid().nullable().optional(),
  title: z.string().trim().min(1, 'Task title is required').max(200),
  description: z.string().trim().max(1000).optional().default(''),
  taskType: z.enum(['study', 'revision', 'practice', 'custom']).optional().default('custom'),
  durationMinutes: z.coerce.number().int().min(10).max(360).default(45),
});

export const updateStudyTaskSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(1000).optional(),
  durationMinutes: z.coerce.number().int().min(10).max(360).optional(),
  elapsedSeconds: z.coerce.number().int().min(0).optional(),
  status: z.enum(['pending', 'in_progress', 'completed', 'skipped', 'rescheduled']).optional(),
});

export const applyPresetSchema = z.object({
  presetId: z.string().trim().min(1).max(100),
  startDate: z.string().regex(isoDateRegex).optional(),
  replaceExisting: z.boolean().optional().default(false),
});
