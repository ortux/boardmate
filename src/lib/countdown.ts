import { Examination } from '../types/boardmate.ts';

export interface CountdownSnapshot {
  status: 'upcoming' | 'today' | 'in_progress' | 'past';
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMilliseconds: number;
  hasTiming: boolean;
  label: string;
}

/**
 * Computes an accurate target timestamp accounting for the exam date,
 * optional start time, and student timezone offset.
 */
export function getExamTargetDate(exam: Pick<Examination, 'examDate' | 'startTime' | 'timezone'>): {
  targetMs: number;
  hasTiming: boolean;
} {
  const datePart = exam.examDate.slice(0, 10); // YYYY-MM-DD
  const hasTiming = Boolean(exam.startTime && /^\d{2}:\d{2}/.test(exam.startTime));
  const timePart = hasTiming ? exam.startTime!.slice(0, 5) : '09:00';

  const [y, m, d] = datePart.split('-').map(Number);
  const [hh, mm] = timePart.split(':').map(Number);

  // Build local wall-clock timestamp in the target timezone if supported by Intl
  try {
    const tz = exam.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
    // Approximate UTC epoch, then correct by timezone wall-clock difference
    const approxUtc = Date.UTC(y, m - 1, d, hh, mm, 0);
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    const parts = formatter.formatToParts(new Date(approxUtc));
    const getNum = (type: string) => Number(parts.find((p) => p.type === type)?.value || 0);
    const tzWallAsUtc = Date.UTC(
      getNum('year'),
      getNum('month') - 1,
      getNum('day'),
      getNum('hour') === 24 ? 0 : getNum('hour'),
      getNum('minute'),
      getNum('second')
    );
    const offsetMs = tzWallAsUtc - approxUtc;
    return { targetMs: approxUtc - offsetMs, hasTiming };
  } catch {
    return { targetMs: new Date(y, m - 1, d, hh, mm, 0).getTime(), hasTiming };
  }
}

export function getCountdownSnapshot(
  exam: Pick<Examination, 'examDate' | 'startTime' | 'endTime' | 'durationMinutes' | 'timezone' | 'status'>,
  nowMs: number = Date.now()
): CountdownSnapshot {
  const { targetMs, hasTiming } = getExamTargetDate(exam);
  const durationMs = Math.max(30, exam.durationMinutes || 180) * 60 * 1000;
  const endMs = targetMs + durationMs;
  const diff = targetMs - nowMs;

  if (exam.status === 'completed' || nowMs > endMs) {
    return {
      status: 'past',
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalMilliseconds: diff,
      hasTiming,
      label: exam.status === 'completed' ? 'Completed' : 'Exam Passed',
    };
  }

  if (nowMs >= targetMs && nowMs <= endMs) {
    const rem = Math.max(0, endMs - nowMs);
    const hours = Math.floor(rem / (1000 * 60 * 60));
    const minutes = Math.floor((rem % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((rem % (1000 * 60)) / 1000);
    return {
      status: 'in_progress',
      days: 0,
      hours,
      minutes,
      seconds,
      totalMilliseconds: rem,
      hasTiming,
      label: 'In Progress',
    };
  }

  const totalSec = Math.max(0, Math.floor(diff / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  const isToday = days === 0;
  return {
    status: isToday ? 'today' : 'upcoming',
    days,
    hours,
    minutes,
    seconds,
    totalMilliseconds: diff,
    hasTiming,
    label: isToday ? 'Today' : `${days}d remaining`,
  };
}

export function findNextExaminations(exams: Examination[], nowMs: number = Date.now()): Examination[] {
  return exams
    .filter((e) => e.status === 'upcoming')
    .map((exam) => ({ exam, snap: getCountdownSnapshot(exam, nowMs) }))
    .filter(({ snap }) => snap.status !== 'past')
    .sort((a, b) => getExamTargetDate(a.exam).targetMs - getExamTargetDate(b.exam).targetMs)
    .map(({ exam }) => exam);
}
