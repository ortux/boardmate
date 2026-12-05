import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { AppRoute, AppShell } from '../components/layout/AppShell.tsx';
import { Button, Surface } from '../components/ui/Primitives.tsx';
import { useBoardMate } from '../context/BoardMateContext.tsx';
import { getTodayIso } from '../lib/plannerEngine.ts';

interface CalendarPageProps {
  navigate: (to: AppRoute) => void;
}

interface CalendarEntry {
  id: string;
  date: string;
  title: string;
  kind: 'exam' | 'event' | 'chapter';
  meta: string;
  color: string;
  examId?: string;
}

export const CalendarPage: React.FC<CalendarPageProps> = ({ navigate }) => {
  const { exams, events, chapters, subjects, exportIcs } = useBoardMate();
  const [view, setView] = useState<'month' | 'week' | 'agenda'>('month');
  const [cursorDate, setCursorDate] = useState<Date>(() => new Date());

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const allEntries = useMemo<CalendarEntry[]>(() => {
    const items: CalendarEntry[] = [];
    for (const exam of exams) {
      items.push({
        id: `ex-${exam.id}`,
        date: exam.examDate,
        title: exam.title,
        kind: 'exam',
        meta: exam.startTime ? `Exam · ${exam.startTime}` : 'Board Exam',
        color: '#0A0A0A',
        examId: exam.id,
      });
    }
    for (const ev of events) {
      items.push({
        id: `ev-${ev.id}`,
        date: ev.eventDate,
        title: ev.title,
        kind: 'event',
        meta: ev.category.replace(/_/g, ' '),
        color: '#525252',
      });
    }
    for (const ch of chapters) {
      if (!ch.targetDate) continue;
      const subj = subjectMap.get(ch.subjectId);
      items.push({
        id: `ch-${ch.id}`,
        date: ch.targetDate,
        title: `${ch.title}`,
        kind: 'chapter',
        meta: `${subj?.name || 'Chapter'} target`,
        color: ch.status === 'completed' ? '#A3A3A3' : '#737373',
      });
    }
    return items.sort((a, b) => a.date.localeCompare(b.date));
  }, [exams, events, chapters, subjectMap]);

  const entriesByDate = useMemo(() => {
    const map = new Map<string, CalendarEntry[]>();
    for (const item of allEntries) {
      const list = map.get(item.date) || [];
      list.push(item);
      map.set(item.date, list);
    }
    return map;
  }, [allEntries]);

  const todayIso = getTodayIso();

  // Month grid cells
  const monthGrid = useMemo(() => {
    const year = cursorDate.getFullYear();
    const month = cursorDate.getMonth();
    const first = new Date(year, month, 1);
    const startWeekday = first.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ date: Date; iso: string; inMonth: boolean }> = [];

    for (let i = startWeekday - 1; i >= 0; i--) {
      const d = new Date(year, month, -i);
      cells.push({ date: d, iso: getTodayIso(d), inMonth: false });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(year, month, day);
      cells.push({ date: d, iso: getTodayIso(d), inMonth: true });
    }
    while (cells.length % 7 !== 0) {
      const d = new Date(year, month + 1, cells.length - (startWeekday + daysInMonth) + 1);
      cells.push({ date: d, iso: getTodayIso(d), inMonth: false });
    }
    return cells;
  }, [cursorDate]);

  // Week grid cells
  const weekDays = useMemo(() => {
    const base = new Date(cursorDate);
    const start = new Date(base);
    start.setDate(base.getDate() - base.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return { date: d, iso: getTodayIso(d) };
    });
  }, [cursorDate]);

  const stepCalendar = (dir: -1 | 1) => {
    const next = new Date(cursorDate);
    if (view === 'week') {
      next.setDate(next.getDate() + dir * 7);
    } else {
      next.setMonth(next.getMonth() + dir);
    }
    setCursorDate(next);
  };

  const upcomingAgenda = allEntries.filter((e) => e.date >= todayIso);

  return (
    <AppShell
      route="/calendar"
      navigate={navigate}
      title="Calendar"
      actions={
        <Button size="sm" variant="secondary" onClick={() => exportIcs()}>
          <Download className="h-3.5 w-3.5" />
          Export ICS
        </Button>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button size="icon" variant="secondary" onClick={() => stepCalendar(-1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <h2 className="font-display text-lg font-semibold min-w-[180px] text-center">
              {cursorDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </h2>
            <Button size="icon" variant="secondary" onClick={() => stepCalendar(1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setCursorDate(new Date())}>
              Today
            </Button>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-neutral-100 dark:bg-neutral-900 p-1 self-start">
            {(['month', 'week', 'agenda'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`px-3 py-1 text-xs font-medium rounded-md capitalize cursor-pointer ${
                  view === v
                    ? 'bg-white dark:bg-[#121214] text-[#0A0A0A] dark:text-[#FAFAFA] shadow-xs'
                    : 'text-neutral-500'
                }`}
              >
                {v === 'agenda' ? 'Upcoming List' : `${v}ly`}
              </button>
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-5 text-xs text-neutral-500 dark:text-neutral-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#0A0A0A] dark:bg-[#FAFAFA]" />
            Board Examinations
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-neutral-500" />
            Practicals &amp; Academic Dates
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full border border-neutral-500 bg-transparent" />
            Chapter Deadlines
          </span>
        </div>

        {view === 'month' && (
          <Surface className="overflow-hidden">
            <div className="grid grid-cols-7 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-center text-xs font-medium text-neutral-500 py-2.5">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 divide-x divide-y divide-neutral-100 dark:divide-neutral-800">
              {monthGrid.map((cell) => {
                const items = entriesByDate.get(cell.iso) || [];
                const isToday = cell.iso === todayIso;
                return (
                  <div
                    key={cell.iso}
                    className={`min-h-[104px] p-2 ${
                      cell.inMonth ? '' : 'bg-neutral-50/70 dark:bg-neutral-950/60 opacity-45'
                    }`}
                  >
                    <div
                      className={`font-mono text-xs tabular-nums mb-1.5 inline-flex h-6 w-6 items-center justify-center rounded-md ${
                        isToday
                          ? 'bg-[#0A0A0A] text-white dark:bg-[#FAFAFA] dark:text-[#0A0A0A] font-semibold'
                          : 'text-neutral-600 dark:text-neutral-300'
                      }`}
                    >
                      {cell.date.getDate()}
                    </div>
                    <div className="space-y-1">
                      {items.slice(0, 3).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            if (item.examId) navigate(`/exams/${item.examId}`);
                            else if (item.kind === 'event') navigate('/important-dates');
                            else navigate('/chapters');
                          }}
                          className={`block w-full truncate rounded px-1.5 py-0.5 text-left text-[11px] font-medium cursor-pointer ${
                            item.kind === 'exam'
                              ? 'bg-[#0A0A0A] text-white dark:bg-[#FAFAFA] dark:text-[#0A0A0A]'
                              : item.kind === 'event'
                                ? 'bg-neutral-200 text-[#0A0A0A] dark:bg-neutral-800 dark:text-[#FAFAFA]'
                                : 'border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 bg-white dark:bg-[#0A0A0A]'
                          }`}
                          title={`${item.title} (${item.meta})`}
                        >
                          {item.title}
                        </button>
                      ))}
                      {items.length > 3 && (
                        <div className="text-[11px] text-neutral-400 pl-1">
                          +{items.length - 3} more
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Surface>
        )}

        {view === 'week' && (
          <Surface className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {weekDays.map((wd) => {
              const items = entriesByDate.get(wd.iso) || [];
              return (
                <div key={wd.iso} className="p-4 sm:px-6 grid gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-3">
                    <div className="text-sm font-semibold">
                      {wd.date.toLocaleDateString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </div>
                    <div className="font-mono text-xs text-neutral-400">{wd.iso}</div>
                  </div>
                  <div className="sm:col-span-9 space-y-2">
                    {items.length === 0 ? (
                      <span className="text-xs text-neutral-400">No scheduled milestones</span>
                    ) : (
                      items.map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2 text-sm">
                            <span
                              className={`h-2 w-2 rounded-full shrink-0 ${
                                item.kind === 'exam'
                                  ? 'bg-[#0A0A0A] dark:bg-[#FAFAFA]'
                                  : item.kind === 'event'
                                    ? 'bg-neutral-500'
                                    : 'border border-neutral-500 bg-transparent'
                              }`}
                            />
                            <span className="font-medium">{item.title}</span>
                          </div>
                          <span className="text-xs text-neutral-500 capitalize">{item.meta}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </Surface>
        )}

        {view === 'agenda' && (
          <Surface className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {upcomingAgenda.length === 0 ? (
              <div className="p-8 text-center text-sm text-neutral-500">
                No upcoming examinations, events, or chapter deadlines scheduled.
              </div>
            ) : (
              upcomingAgenda.map((item) => (
                <div
                  key={item.id}
                  className="p-4 sm:px-6 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                        item.kind === 'exam'
                          ? 'bg-[#0A0A0A] dark:bg-[#FAFAFA]'
                          : item.kind === 'event'
                            ? 'bg-neutral-500'
                            : 'border border-neutral-500 bg-transparent'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{item.title}</div>
                      <div className="text-xs text-neutral-500 capitalize">{item.meta}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-xs text-neutral-500 tabular-nums">
                      {item.date}
                    </span>
                    {item.examId && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => exportIcs(item.examId)}
                      >
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </Surface>
        )}
      </div>
    </AppShell>
  );
};
