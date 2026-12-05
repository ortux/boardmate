import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Flame } from 'lucide-react';
import { AppRoute, AppShell } from '../components/layout/AppShell.tsx';
import { ProgressBar, Surface } from '../components/ui/Primitives.tsx';
import { useBoardMate } from '../context/BoardMateContext.tsx';

interface AnalyticsPageProps {
  navigate: (to: AppRoute) => void;
}

export const AnalyticsPage: React.FC<AnalyticsPageProps> = ({ navigate }) => {
  const { analytics, resolvedDark } = useBoardMate();

  const gridStroke = resolvedDark ? '#262626' : '#E5E5E5';
  const axisColor = resolvedDark ? '#A3A3A3' : '#737373';
  const primaryBar = resolvedDark ? '#FAFAFA' : '#0A0A0A';
  const secondaryBar = resolvedDark ? '#404040' : '#D4D4D4';
  const tooltipStyle = {
    backgroundColor: resolvedDark ? '#121214' : '#FFFFFF',
    borderColor: resolvedDark ? '#262626' : '#E5E5E5',
    borderRadius: '8px',
    fontSize: '12px',
    color: resolvedDark ? '#FAFAFA' : '#0A0A0A',
  };

  const subjectChartData = analytics.subjectReadiness.map((s) => ({
    name: s.subjectName.length > 12 ? `${s.subjectName.slice(0, 12)}…` : s.subjectName,
    completed: s.completedChapters,
    pending: s.pendingChapters,
    progress: s.progressPercent,
    readiness: s.readinessScore,
  }));

  return (
    <AppShell route="/analytics" navigate={navigate} title="Analytics">
      <div className="space-y-8">
        {/* Top KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-[#121214] divide-y sm:divide-y-0 sm:divide-x divide-neutral-200 dark:divide-neutral-800">
          <div className="p-5">
            <div className="text-xs text-neutral-500">Overall Preparation</div>
            <div className="mt-2 font-mono text-2xl font-semibold tabular-nums">
              {analytics.overallProgressPercent}%
            </div>
            <div className="mt-1 text-xs text-neutral-500 tabular-nums">
              {analytics.completedChapters} completed · {analytics.pendingChapters} pending
            </div>
          </div>

          <div className="p-5">
            <div className="text-xs text-neutral-500">Average Readiness</div>
            <div className="mt-2 font-mono text-2xl font-semibold text-[#0A0A0A] dark:text-[#FAFAFA] tabular-nums">
              {analytics.overallReadinessScore} / 100
            </div>
            <div className="mt-1 text-xs text-neutral-500">Preparation estimate only</div>
          </div>

          <div className="p-5">
            <div className="text-xs text-neutral-500">Study Streak</div>
            <div className="mt-2 flex items-center gap-2 font-mono text-2xl font-semibold tabular-nums">
              <Flame className="h-5 w-5 text-[#0A0A0A] dark:text-[#FAFAFA]" />
              {analytics.streak.currentStreak} days
            </div>
            <div className="mt-1 text-xs text-neutral-500 tabular-nums">
              Longest: {analytics.streak.longestStreak} days
            </div>
          </div>

          <div className="p-5">
            <div className="text-xs text-neutral-500">Missed Deadlines</div>
            <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#0A0A0A] dark:text-[#FAFAFA]">
              {analytics.overdueChapters}
            </div>
            <div className="mt-1 text-xs text-neutral-500">Overdue chapter targets</div>
          </div>
        </div>

        {/* Charts Row 1 */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Surface className="p-6">
            <h3 className="font-display text-base font-semibold">Completed vs Pending Chapters</h3>
            <p className="text-xs text-neutral-500 mt-0.5">Calculated live from your chapter records</p>
            <div className="mt-6 h-64">
              {subjectChartData.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-neutral-400">
                  Add subjects and chapters to populate this chart.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={subjectChartData} barSize={24}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="completed" name="Completed" stackId="a" fill={primaryBar} radius={[0, 0, 4, 4]} />
                    <Bar dataKey="pending" name="Pending" stackId="a" fill={secondaryBar} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </Surface>

          <Surface className="p-6">
            <h3 className="font-display text-base font-semibold">Daily Study Hours (Last 7 Days)</h3>
            <p className="text-xs text-neutral-500 mt-0.5">Logged from completed daily plan tasks</p>
            <div className="mt-6 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.dailyStudyHours}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} unit="h" />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area
                    type="monotone"
                    dataKey="hours"
                    name="Study Hours"
                    stroke={primaryBar}
                    fill={primaryBar}
                    fillOpacity={0.1}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Surface>
        </div>

        {/* Charts Row 2 */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Surface className="p-6">
            <h3 className="font-display text-base font-semibold">Weekly Study Activity (Minutes)</h3>
            <p className="text-xs text-neutral-500 mt-0.5">Total logged study time across the past 4 weeks</p>
            <div className="mt-6 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.weeklyActivity} barSize={32}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="week" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="minutes" name="Minutes Studied" fill={primaryBar} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Surface>

          <Surface className="p-6">
            <h3 className="font-display text-base font-semibold">Readiness Breakdown</h3>
            <p className="text-xs text-neutral-500 mt-0.5">{analytics.readinessDisclaimer}</p>
            <div className="mt-5 space-y-4">
              {analytics.subjectReadiness.length === 0 ? (
                <div className="py-10 text-center text-xs text-neutral-400">
                  No subject readiness data yet.
                </div>
              ) : (
                analytics.subjectReadiness.map((s) => (
                  <div key={s.subjectId} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium">{s.subjectName}</span>
                      <span className="font-mono tabular-nums text-neutral-500">
                        {s.readinessScore}/100 (Ch {s.breakdown.chapterCompletion} · Target{' '}
                        {s.breakdown.targetAdherence} · Rev {s.breakdown.revisionCompletion} · Prac{' '}
                        {s.breakdown.practiceCompletion})
                      </span>
                    </div>
                    <ProgressBar value={s.readinessScore} />
                  </div>
                ))
              )}
            </div>
          </Surface>
        </div>

        {/* Missed Deadlines Table */}
        <Surface className="p-6">
          <h3 className="font-display text-base font-semibold border-b border-neutral-200 dark:border-neutral-800 pb-3">
            Missed Chapter Deadlines ({analytics.missedDeadlines.length})
          </h3>
          {analytics.missedDeadlines.length === 0 ? (
            <p className="mt-4 text-sm text-neutral-600 dark:text-neutral-400">
              All chapter targets are currently on track.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-neutral-100 dark:divide-neutral-800">
              {analytics.missedDeadlines.map((m) => (
                <div key={m.chapterId} className="py-3 flex items-center justify-between gap-4 text-sm">
                  <div>
                    <div className="font-medium">{m.title}</div>
                    <div className="text-xs text-neutral-500">{m.subjectName}</div>
                  </div>
                  <div className="text-right font-mono text-xs tabular-nums">
                    <div className="text-[#0A0A0A] dark:text-[#FAFAFA] font-semibold underline underline-offset-2">
                      {m.daysOverdue}d overdue
                    </div>
                    <div className="text-neutral-400">Target {m.targetDate}</div>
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
