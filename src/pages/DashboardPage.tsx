import React from 'react';
import { AlertTriangle, ArrowRight, Calendar, CheckCircle2, Flame, Plus } from 'lucide-react';
import { AppRoute, AppShell } from '../components/layout/AppShell.tsx';
import { LiveCountdown } from '../components/shared/LiveCountdown.tsx';
import { Button, EmptyState, ProgressBar, Surface } from '../components/ui/Primitives.tsx';
import { useBoardMate } from '../context/BoardMateContext.tsx';
import { findNextExaminations } from '../lib/countdown.ts';
import { formatMinutesAsHoursMinutes, getGreetingForHour } from '../lib/plannerEngine.ts';

interface DashboardPageProps {
  navigate: (to: AppRoute) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ navigate }) => {
  const { user, profile, exams, events, studyPlan, analytics } = useBoardMate();

  const upcomingExams = findNextExaminations(exams);
  const nextExam = upcomingExams[0] || null;
  const sameDayExams = nextExam
    ? upcomingExams.filter((e) => e.examDate === nextExam.examDate)
    : [];

  const upcomingEvents = events
    .filter((ev) => ev.status !== 'completed')
    .sort((a, b) => a.eventDate.localeCompare(b.eventDate))
    .slice(0, 4);

  const todayTasks = studyPlan?.tasks || [];
  const completedTodayCount = todayTasks.filter((t) => t.status === 'completed').length;

  return (
    <AppShell
      route="/dashboard"
      navigate={navigate}
      title="Dashboard"
      actions={
        <Button size="sm" onClick={() => navigate('/exams')}>
          <Plus className="h-4 w-4" />
          Add Exam
        </Button>
      }
    >
      <div className="space-y-8">
        {/* Greeting Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#0A0A0A] dark:text-white">
              {getGreetingForHour()}, {user?.name?.split(' ')[0] || 'Student'}
            </h2>
            <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
              {profile
                ? `${profile.board} · Class ${profile.classLevel}${profile.classLevel === '12' ? ` · ${profile.stream}` : ''} · Daily target ${profile.dailyStudyHours}h`
                : 'Track your board examination schedule and chapter readiness.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => navigate('/study-plan')}>
              Open Today&apos;s Study Plan
            </Button>
          </div>
        </div>

        {/* Focal Anchor: Next Examination Live Countdown */}
        {nextExam ? (
          <Surface className="p-6">
            <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-6 space-y-2">
                <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                  Next Scheduled Examination{nextExam.isSample ? ' · Sample Schedule' : ''}
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/exams/${nextExam.id}`)}
                  className="text-left font-display text-2xl font-bold tracking-tight text-[#0A0A0A] dark:text-white hover:underline underline-offset-4 cursor-pointer"
                >
                  {nextExam.title}
                </button>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-500 dark:text-neutral-400">
                  <span className="font-mono">{nextExam.examDate}</span>
                  {nextExam.startTime && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">
                        {nextExam.startTime}
                        {nextExam.endTime ? ` – ${nextExam.endTime}` : ''}
                      </span>
                    </>
                  )}
                  {nextExam.venue && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{nextExam.venue}</span>
                    </>
                  )}
                </div>
                {sameDayExams.length > 1 && (
                  <p className="text-xs font-medium text-[#0A0A0A] dark:text-white">
                    Note: You have {sameDayExams.length} examinations scheduled on {nextExam.examDate}.
                  </p>
                )}
              </div>

              <div className="lg:col-span-6">
                <LiveCountdown exam={nextExam} variant="hero" />
              </div>
            </div>
          </Surface>
        ) : (
          <EmptyState
            title="No upcoming board examinations scheduled"
            description="Add your official board datasheet or load an editable CBSE, ICSE, or ISC sample preset to start live countdowns and automated study plans."
            actionLabel="Add Examination"
            onAction={() => navigate('/exams')}
            secondaryLabel="Configure Profile"
            onSecondary={() => navigate('/onboarding')}
          />
        )}

        {/* 4-Column KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-[#121214] divide-y sm:divide-y-0 sm:divide-x divide-neutral-200 dark:divide-neutral-800">
          <div className="p-5">
            <div className="text-xs text-neutral-500 dark:text-neutral-400">Overall Readiness</div>
            <div className="mt-2 font-mono text-2xl font-semibold text-[#0A0A0A] dark:text-white tabular-nums">
              {analytics.overallReadinessScore}
              <span className="text-sm font-normal text-neutral-400"> / 100</span>
            </div>
            <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              Preparation estimate across {analytics.totalSubjects} subjects
            </div>
          </div>

          <div className="p-5">
            <div className="text-xs text-neutral-500 dark:text-neutral-400">Syllabus Progress</div>
            <div className="mt-2 font-mono text-2xl font-semibold text-[#0A0A0A] dark:text-white tabular-nums">
              {analytics.overallProgressPercent}%
            </div>
            <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
              {analytics.completedChapters} of {analytics.totalChapters} chapters completed
            </div>
          </div>

          <div className="p-5">
            <div className="text-xs text-neutral-500 dark:text-neutral-400">Today&apos;s Plan</div>
            <div className="mt-2 font-mono text-2xl font-semibold text-[#0A0A0A] dark:text-white tabular-nums">
              {completedTodayCount} / {todayTasks.length}
            </div>
            <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              {studyPlan ? formatMinutesAsHoursMinutes(studyPlan.totalPlannedMinutes) : '0 minutes'} planned
            </div>
          </div>

          <div className="p-5">
            <div className="text-xs text-neutral-500 dark:text-neutral-400">Study Streak</div>
            <div className="mt-2 flex items-center gap-2 font-mono text-2xl font-semibold text-[#0A0A0A] dark:text-white tabular-nums">
              <Flame className="h-5 w-5 text-[#0A0A0A] dark:text-white" />
              {analytics.streak.currentStreak}d
            </div>
            <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
              Longest streak: {analytics.streak.longestStreak} days
            </div>
          </div>
        </div>

        {/* Smart Warnings */}
        {analytics.warnings.length > 0 && (
          <Surface className="p-5">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-neutral-200 dark:border-neutral-800">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-[#0A0A0A] dark:text-white" />
                <h3 className="font-display text-sm font-semibold">
                  Smart Preparation Warnings ({analytics.warnings.length})
                </h3>
              </div>
              <span className="text-xs text-neutral-500 dark:text-neutral-400">
                Updated automatically from your syllabus &amp; dates
              </span>
            </div>
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
              {analytics.warnings.map((w) => (
                <div key={w.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-medium">
                      <span className="font-mono text-xs font-semibold text-[#0A0A0A] dark:text-white">
                        {w.severity === 'danger' ? 'High Risk' : 'Attention'}
                      </span>
                      <span aria-hidden="true" className="text-neutral-300 dark:text-neutral-700">·</span>
                      <span className="text-[#0A0A0A] dark:text-white">{w.title}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">{w.message}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => navigate(w.actionRoute as AppRoute)}
                  >
                    {w.actionLabel}
                  </Button>
                </div>
              ))}
            </div>
          </Surface>
        )}

        {/* Two-Column Content Grid */}
        <div className="grid gap-8 lg:grid-cols-12">
          <Surface className="lg:col-span-7 p-6">
            <div className="flex items-center justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-4">
              <div>
                <h3 className="font-display text-base font-semibold">Today&apos;s Study Plan</h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Daily target: {formatMinutesAsHoursMinutes(studyPlan?.totalPlannedMinutes || 0)}
                </p>
              </div>
              <Button size="sm" variant="ghost" onClick={() => navigate('/study-plan')}>
                Full Plan
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>

            {todayTasks.length === 0 ? (
              <div className="py-8 text-center text-sm text-neutral-500 dark:text-neutral-400">
                Add subjects and chapters to generate today&apos;s prioritized study schedule.
              </div>
            ) : (
              <div className="mt-4 divide-y divide-neutral-100 dark:divide-neutral-800">
                {todayTasks.slice(0, 6).map((task) => (
                  <div key={task.id} className="py-3 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        {task.status === 'completed' && (
                          <CheckCircle2 className="h-4 w-4 text-[#0A0A0A] dark:text-white shrink-0" />
                        )}
                        <span
                          className={
                            task.status === 'completed'
                              ? 'line-through text-neutral-400 truncate'
                              : 'text-[#0A0A0A] dark:text-white truncate'
                          }
                        >
                          {task.title}
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                        {task.subjectName || 'General'} · {task.taskType}
                      </div>
                    </div>
                    <span className="font-mono text-xs text-neutral-600 dark:text-neutral-300 tabular-nums shrink-0">
                      {task.durationMinutes} min
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Surface>

          <Surface className="lg:col-span-5 p-6">
            <div className="flex items-center justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-4">
              <h3 className="font-display text-base font-semibold">Upcoming Milestones</h3>
              <Button size="sm" variant="ghost" onClick={() => navigate('/calendar')}>
                <Calendar className="h-3.5 w-3.5" />
                Calendar
              </Button>
            </div>

            <div className="mt-4 space-y-5">
              <div>
                <div className="text-xs font-medium text-neutral-400 dark:text-neutral-500 mb-2">
                  Next Examinations
                </div>
                {upcomingExams.length === 0 ? (
                  <p className="text-xs text-neutral-500">No upcoming examinations.</p>
                ) : (
                  <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                    {upcomingExams.slice(0, 4).map((exam) => (
                      <button
                        key={exam.id}
                        type="button"
                        onClick={() => navigate(`/exams/${exam.id}`)}
                        className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:opacity-75 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium truncate text-[#0A0A0A] dark:text-white">
                            {exam.title}
                          </div>
                          <div className="font-mono text-xs text-neutral-500 tabular-nums">
                            {exam.examDate}
                          </div>
                        </div>
                        <LiveCountdown exam={exam} variant="compact" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="border-t border-neutral-200 dark:border-neutral-800 pt-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-neutral-400 dark:text-neutral-500">
                    Important Academic Dates
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate('/important-dates')}
                    className="text-xs font-medium text-[#0A0A0A] dark:text-white underline underline-offset-4 cursor-pointer"
                  >
                    Manage
                  </button>
                </div>
                {upcomingEvents.length === 0 ? (
                  <p className="text-xs text-neutral-500">No pending academic dates.</p>
                ) : (
                  <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                    {upcomingEvents.map((ev) => (
                      <div key={ev.id} className="py-2 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-medium truncate">{ev.title}</div>
                          <div className="text-xs text-neutral-500 capitalize">
                            {ev.category.replace(/_/g, ' ')}
                          </div>
                        </div>
                        <span className="font-mono text-xs text-neutral-500 tabular-nums shrink-0">
                          {ev.eventDate}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </Surface>
        </div>

        {/* Subject Readiness Breakdown */}
        <Surface className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-200 dark:border-neutral-800 pb-4">
            <div>
              <h3 className="font-display text-base font-semibold">Subject-Wise Readiness</h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                {analytics.readinessDisclaimer}
              </p>
            </div>
            <Button size="sm" variant="secondary" onClick={() => navigate('/subjects')}>
              Manage Subjects
            </Button>
          </div>

          {analytics.subjectReadiness.length === 0 ? (
            <div className="py-8 text-center text-sm text-neutral-500">
              No subjects added yet.
            </div>
          ) : (
            <div className="mt-4 divide-y divide-neutral-100 dark:divide-neutral-800">
              {analytics.subjectReadiness.map((sr) => (
                <div
                  key={sr.subjectId}
                  className="py-4 grid gap-4 md:grid-cols-12 md:items-center"
                >
                  <div className="md:col-span-4">
                    <div className="font-medium text-sm text-[#0A0A0A] dark:text-white">
                      {sr.subjectName}
                      {sr.subjectCode && (
                        <span className="ml-2 font-mono text-xs text-neutral-400">
                          {sr.subjectCode}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                      {sr.completedChapters}/{sr.totalChapters} chapters · {sr.pendingChapters} pending
                      {sr.overdueChapters > 0 ? ` · ${sr.overdueChapters} overdue` : ''}
                    </div>
                  </div>

                  <div className="md:col-span-3 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-neutral-500">Readiness</span>
                      <span className="font-mono font-semibold tabular-nums">
                        {sr.readinessScore}/100
                      </span>
                    </div>
                    <ProgressBar value={sr.readinessScore} />
                  </div>

                  <div className="md:col-span-5 text-xs text-neutral-600 dark:text-neutral-300">
                    <span className="font-medium text-[#0A0A0A] dark:text-white">Next action: </span>
                    {sr.suggestedNextAction}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Surface>
      </div>
    </AppShell>
  );
};
