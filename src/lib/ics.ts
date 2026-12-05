import { Examination, ImportantDate } from '../types/boardmate.ts';

function escapeIcsText(value: string): string {
  return (value || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function formatIcsDateTime(dateStr: string, timeStr: string | null): string {
  const cleanDate = dateStr.slice(0, 10).replace(/-/g, '');
  if (!timeStr || !/^\d{2}:\d{2}/.test(timeStr)) {
    return cleanDate;
  }
  const [hh, mm] = timeStr.slice(0, 5).split(':');
  return `${cleanDate}T${hh}${mm}00`;
}

function addMinutesToTime(timeStr: string, minutesToAdd: number): string {
  const [hh, mm] = timeStr.slice(0, 5).split(':').map(Number);
  const total = hh * 60 + mm + minutesToAdd;
  const endH = String(Math.floor(total / 60) % 24).padStart(2, '0');
  const endM = String(total % 60).padStart(2, '0');
  return `${endH}:${endM}`;
}

function getDtstamp(): string {
  return new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
}

export function buildExamIcsEvent(exam: Examination): string {
  const hasTime = Boolean(exam.startTime && /^\d{2}:\d{2}/.test(exam.startTime));
  const startLine = hasTime
    ? `DTSTART:${formatIcsDateTime(exam.examDate, exam.startTime)}`
    : `DTSTART;VALUE=DATE:${formatIcsDateTime(exam.examDate, null)}`;
  const endTime =
    exam.endTime && /^\d{2}:\d{2}/.test(exam.endTime)
      ? exam.endTime
      : hasTime
        ? addMinutesToTime(exam.startTime!, exam.durationMinutes || 180)
        : null;
  const endLine = hasTime
    ? `DTEND:${formatIcsDateTime(exam.examDate, endTime)}`
    : `DTEND;VALUE=DATE:${formatIcsDateTime(exam.examDate, null)}`;

  const summary = exam.subjectCode ? `${exam.title} (${exam.subjectCode})` : exam.title;
  const descParts = [
    exam.isSample ? 'Sample schedule item — verify with official board timetable.' : '',
    exam.notes || '',
  ].filter(Boolean);

  return [
    'BEGIN:VEVENT',
    `UID:boardmate-exam-${exam.id}@boardmate.app`,
    `DTSTAMP:${getDtstamp()}`,
    startLine,
    endLine,
    `SUMMARY:${escapeIcsText(summary)}`,
    exam.venue ? `LOCATION:${escapeIcsText(exam.venue)}` : '',
    descParts.length > 0 ? `DESCRIPTION:${escapeIcsText(descParts.join(' '))}` : '',
    'BEGIN:VALARM',
    'TRIGGER:-P1D',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`Board Exam Tomorrow: ${exam.title}`)}`,
    'END:VALARM',
    'END:VEVENT',
  ]
    .filter(Boolean)
    .join('\r\n');
}

export function buildImportantDateIcsEvent(item: ImportantDate): string {
  const hasTime = Boolean(item.eventTime && /^\d{2}:\d{2}/.test(item.eventTime));
  const startLine = hasTime
    ? `DTSTART:${formatIcsDateTime(item.eventDate, item.eventTime)}`
    : `DTSTART;VALUE=DATE:${formatIcsDateTime(item.eventDate, null)}`;
  const endLine = hasTime
    ? `DTEND:${formatIcsDateTime(item.eventDate, addMinutesToTime(item.eventTime!, 60))}`
    : `DTEND;VALUE=DATE:${formatIcsDateTime(item.eventDate, null)}`;

  return [
    'BEGIN:VEVENT',
    `UID:boardmate-event-${item.id}@boardmate.app`,
    `DTSTAMP:${getDtstamp()}`,
    startLine,
    endLine,
    `SUMMARY:${escapeIcsText(item.title)}`,
    `CATEGORIES:${escapeIcsText(item.category.toUpperCase())}`,
    item.description ? `DESCRIPTION:${escapeIcsText(item.description)}` : '',
    'END:VEVENT',
  ]
    .filter(Boolean)
    .join('\r\n');
}

export function generateIcsCalendar(exams: Examination[], importantDates: ImportantDate[] = []): string {
  const events = [
    ...exams.map(buildExamIcsEvent),
    ...importantDates.map(buildImportantDateIcsEvent),
  ];

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//BoardMate//Board Examination Schedule//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:BoardMate Exam Schedule',
    ...events,
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

export function triggerIcsDownload(icsContent: string, filename: string): void {
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.ics') ? filename : `${filename}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
