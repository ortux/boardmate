import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Circle } from 'lucide-react';
import { AppRoute, AppShell } from '../components/layout/AppShell.tsx';
import { EmptyState, ProgressBar, Surface } from '../components/ui/Primitives.tsx';
import { useBoardMate } from '../context/BoardMateContext.tsx';
import { diffDays, getTodayIso } from '../lib/plannerEngine.ts';

interface TimelinePageProps {
  navigate: (to: AppRoute) => void;
}

export const TimelinePage: React.FC<TimelinePageProps> = ({ navigate }) => {
  const { subjects, chapters, exams, toggleChapterStatus } = useBoardMate();
  const [viewMode, setViewMode] = useState<'timeline' | 'calendar'>('timeline');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');

  const todayIso = getTodayIso();

  const visibleSubjects = useMemo(
    () =>
      subjectFilter === 'all' ? subjects : subjects.filter((s) => s.id === subjectFilter),
    [subjects, subjectFilter]
  );

  // Calendar-grouped chapters by targetDate
  const chaptersByDate = useMemo(() => {
    const filtered = chapters.filter((c) => {
      if (subjectFilter !== 'all' && c.subjectId !== subjectFilter) return false;
      return Boolean(c.targetDate);
    });
    const map = new Map<string, typeof filtered>();
    filtered
      .sort((a, b) => (a.targetDate || '').localeCompare(b.targetDate || ''))
      .forEach((ch) => {
        const key = ch.targetDate!;
        const list = map.get(key) || [];
        list.push(ch);
        map.set(key, list);
      });
    return Array.from(map.entries());
  }, [chapters, subjectFilter]);

  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  return (
    <AppShell
      route="/timeline"
      navigate={navigate}
      title="Preparation Timeline"
      actions={
        <div className="flex items-center gap-1 rounded-lg bg-neutral-100 dark:bg-neutral-900 p-1">
          <button
            type="button"
            onClick={() => setViewMode('timeline')}
            className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
              viewMode === 'timeline'
                ? 'bg-white dark:bg-[#121214] text-[#0A0A0A] dark:text-[#FAFAFA] shadow-xs'
                : 'text-neutral-500'
            }`}
          >
            Timeline View
          </button>
          <button
            type="button"
            onClick={() => setViewMode('calendar')}
            className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
              viewMode === 'calendar'
                ? 'bg-white dark:bg-[#121214] text-[#0A0A0A] dark:text-[#FAFAFA] shadow-xs'
                : 'text-neutral-500'
            }`}
          >
            Deadline Schedule
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSubjectFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              subjectFilter === 'all'
                ? 'bg-[#0A0A0A] text-white dark:bg-[#FAFAFA] dark:text-[#0A0A0A]'
                : 'bg-white dark:bg-[#121214] border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300'
            }`}
          >
            All Subjects
          </button>
          {subjects.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSubjectFilter(s.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                subjectFilter === s.id
                  ? 'bg-[#0A0A0A] text-white dark:bg-[#FAFAFA] dark:text-[#0A0A0A]'
                  : 'bg-white dark:bg-[#121214] border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300'
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>

        {subjects.length === 0 ? (
          <EmptyState
            title="No preparation timeline yet"
            description="Add subjects and chapter target dates to visualize your study milestones ahead of each board examination."
            actionLabel="Manage Chapters"
            onAction={() => navigate('/chapters')}
          />
        ) : viewMode === 'timeline' ? (
          <div className="space-y-6">
            {visibleSubjects.map((subj) => {
              const list = chapters
                .filter((c) => c.subjectId === subj.id)
                .sort((a, b) =>
                  (a.targetDate || '9999-99-99').localeCompare(b.targetDate || '9999-99-99')
                );
              const doneCount = list.filter((c) => c.status === 'completed').length;
              const pct = list.length > 0 ? Math.round((doneCount / list.length) * 100) : 0;
              const exam = exams
                .filter((e) => e.subjectId === subj.id && e.status === 'upcoming')
                .sort((a, b) => a.examDate.localeCompare(b.examDate))[0];

              return (
                <Surface key={subj.id} className="p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-neutral-200 dark:border-neutral-800">
                    <div>
                      <h3 className="font-display text-base font-semibold">{subj.name}</h3>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400">
                        {doneCount}/{list.length} chapters complete
                        {exam ? ` · Board exam on ${exam.examDate}` : ''}
                      </div>
                    </div>
                    <div className="w-full sm:w-48 space-y-1">
                      <div className="flex justify-between text-xs font-mono tabular-nums">
                        <span className="text-neutral-400">Progress</span>
                        <span className="font-semibold">{pct}%</span>
                      </div>
                      <ProgressBar value={pct} />
                    </div>
                  </div>

                  {list.length === 0 ? (
                    <p className="pt-4 text-xs text-neutral-500">No chapters added for {subj.name}.</p>
                  ) : (
                    <div className="mt-5 relative pl-6 border-l border-neutral-200 dark:border-neutral-800 space-y-4">
                      {list.map((ch) => {
                        const isDone = ch.status === 'completed';
                        const isOverdue =
                          !isDone && ch.targetDate && diffDays(todayIso, ch.targetDate) < 0;
                        return (
                          <div key={ch.id} className="relative flex items-start justify-between gap-4">
                            <button
                              type="button"
                              onClick={() =>
                                toggleChapterStatus(ch.id, isDone ? 'in_progress' : 'completed')
                              }
                              className="absolute -left-[33px] top-0.5 bg-white dark:bg-[#121214] cursor-pointer"
                            >
                              {isDone ? (
                                <CheckCircle2 className="h-4 w-4 text-[#0A0A0A] dark:text-[#FAFAFA]" />
                              ) : isOverdue ? (
                                <AlertTriangle className="h-4 w-4 text-[#0A0A0A] dark:text-[#FAFAFA]" />
                              ) : (
                                <Circle className="h-4 w-4 text-neutral-300 dark:text-neutral-600" />
                              )}
                            </button>

                            <div className="min-w-0">
                              <div
                                className={`text-sm font-medium ${
                                  isDone ? 'line-through text-neutral-400' : 'text-[#0A0A0A] dark:text-[#FAFAFA]'
                                }`}
                              >
                                {ch.title}
                              </div>
                              <div className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                                {ch.difficulty} difficulty · {ch.priority} priority · {ch.estimatedHours}h
                                {isOverdue && (
                                  <span className="ml-2 text-[#0A0A0A] dark:text-[#FAFAFA] font-semibold underline underline-offset-2">
                                    Overdue by {Math.abs(diffDays(todayIso, ch.targetDate!))}d
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="font-mono text-xs text-neutral-500 tabular-nums shrink-0">
                              {ch.targetDate || 'No date'}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </Surface>
              );
            })}
          </div>
        ) : (
          <Surface className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {chaptersByDate.length === 0 ? (
              <div className="p-8 text-center text-sm text-neutral-500">
                Assign target completion dates to chapters to view them chronologically here.
              </div>
            ) : (
              chaptersByDate.map(([dateStr, items]) => {
                const days = diffDays(todayIso, dateStr);
                return (
                  <div key={dateStr} className="p-5 grid gap-4 md:grid-cols-12">
                    <div className="md:col-span-3">
                      <div className="font-mono text-sm font-semibold tabular-nums">{dateStr}</div>
                      <div
                        className={`text-xs ${
                          days < 0
                            ? 'text-[#0A0A0A] dark:text-[#FAFAFA] font-semibold underline underline-offset-2'
                            : days === 0
                              ? 'text-[#0A0A0A] dark:text-[#FAFAFA] font-semibold'
                              : 'text-neutral-500'
                        }`}
                      >
                        {days < 0
                          ? `${Math.abs(days)}d ago`
                          : days === 0
                            ? 'Due today'
                            : `In ${days} days`}
                      </div>
                    </div>
                    <div className="md:col-span-9 space-y-2">
                      {items.map((ch) => {
                        const subj = subjectMap.get(ch.subjectId);
                        const done = ch.status === 'completed';
                        return (
                          <div
                            key={ch.id}
                            className="flex items-center justify-between gap-3 py-1"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                toggleChapterStatus(ch.id, done ? 'in_progress' : 'completed')
                              }
                              className="flex items-center gap-2 text-left text-sm cursor-pointer"
                            >
                              {done ? (
                                <CheckCircle2 className="h-4 w-4 text-[#0A0A0A] dark:text-[#FAFAFA]" />
                              ) : (
                                <Circle className="h-4 w-4 text-neutral-300 dark:text-neutral-600" />
                              )}
                              <span className={done ? 'line-through text-neutral-400' : 'font-medium'}>
                                {ch.title}
                              </span>
                              <span className="text-xs text-neutral-400">
                                · {subj?.name}
                              </span>
                            </button>
                            <span className="font-mono text-xs text-neutral-500 tabular-nums">
                              {ch.estimatedHours}h
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </Surface>
        )}
      </div>
    </AppShell>
  );
};
