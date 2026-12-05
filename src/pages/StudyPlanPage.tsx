import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  SkipForward,
} from 'lucide-react';
import { toast } from 'sonner';
import { AppRoute, AppShell } from '../components/layout/AppShell.tsx';
import {
  Button,
  EmptyState,
  Input,
  Label,
  Modal,
  ProgressBar,
  Select,
  Surface,
} from '../components/ui/Primitives.tsx';
import { useBoardMate } from '../context/BoardMateContext.tsx';
import {
  formatMinutesAsHoursMinutes,
  getGreetingForHour,
  groupTasksBySubject,
} from '../lib/plannerEngine.ts';
import { settingsStorage } from '../lib/storage/settingsStorage.ts';
import { StudyTask } from '../types/boardmate.ts';

interface StudyPlanPageProps {
  navigate: (to: AppRoute) => void;
}

function formatTimerClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const StudyPlanPage: React.FC<StudyPlanPageProps> = ({ navigate }) => {
  const {
    studyPlan,
    completedHistory,
    subjects,
    regenerateStudyPlan,
    addCustomStudyTask,
    updateStudyTask,
  } = useBoardMate();

  const [activeTaskId, setActiveTaskId] = useState<string | null>(() => {
    const saved = settingsStorage.getActiveTimer();
    return saved?.taskId || null;
  });
  const [isRunning, setIsRunning] = useState<boolean>(() => {
    const saved = settingsStorage.getActiveTimer();
    return Boolean(saved?.isRunning);
  });
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(() => {
    const saved = settingsStorage.getActiveTimer();
    if (!saved) return 0;
    if (saved.isRunning) {
      return saved.accumulatedSeconds + Math.floor((Date.now() - saved.startedAtMs) / 1000);
    }
    return saved.accumulatedSeconds;
  });

  const [regenerating, setRegenerating] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customSubjectId, setCustomSubjectId] = useState('');
  const [customDuration, setCustomDuration] = useState('45');
  const [customType, setCustomType] = useState<StudyTask['taskType']>('custom');

  useEffect(() => {
    if (!isRunning || !activeTaskId) return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isRunning, activeTaskId]);

  const handleStart = async (task: StudyTask) => {
    const baseSeconds = activeTaskId === task.id ? elapsedSeconds : task.elapsedSeconds || 0;
    setActiveTaskId(task.id);
    setElapsedSeconds(baseSeconds);
    setIsRunning(true);
    settingsStorage.saveActiveTimer({
      taskId: task.id,
      startedAtMs: Date.now(),
      accumulatedSeconds: baseSeconds,
      isRunning: true,
    });
    if (task.status !== 'in_progress') {
      await updateStudyTask(task.id, { status: 'in_progress', elapsedSeconds: baseSeconds });
    }
  };

  const handlePause = async (task: StudyTask) => {
    setIsRunning(false);
    settingsStorage.saveActiveTimer({
      taskId: task.id,
      startedAtMs: Date.now(),
      accumulatedSeconds: elapsedSeconds,
      isRunning: false,
    });
    await updateStudyTask(task.id, { elapsedSeconds, status: 'in_progress' });
  };

  const handleComplete = async (task: StudyTask) => {
    if (activeTaskId === task.id) {
      setIsRunning(false);
      setActiveTaskId(null);
      setElapsedSeconds(0);
      settingsStorage.saveActiveTimer(null);
    }
    await updateStudyTask(task.id, {
      status: 'completed',
      elapsedSeconds: activeTaskId === task.id ? elapsedSeconds : task.durationMinutes * 60,
    });
    toast.success(`Completed "${task.title}" (${task.durationMinutes} min).`);
  };

  const handleSkip = async (task: StudyTask) => {
    if (activeTaskId === task.id) {
      setIsRunning(false);
      setActiveTaskId(null);
      setElapsedSeconds(0);
      settingsStorage.saveActiveTimer(null);
    }
    await updateStudyTask(task.id, { status: 'skipped' });
    toast.info(`Skipped "${task.title}" for today.`);
  };

  const handleRescheduleTask = async (task: StudyTask) => {
    if (activeTaskId === task.id) {
      setIsRunning(false);
      setActiveTaskId(null);
      setElapsedSeconds(0);
      settingsStorage.saveActiveTimer(null);
    }
    await updateStudyTask(task.id, { status: 'rescheduled' });
    toast.info(`Rescheduled "${task.title}" to upcoming sessions.`);
  };

  const handleRegenerate = async () => {
    setRegenerating(true);
    try {
      await regenerateStudyPlan();
    } finally {
      setRegenerating(false);
    }
  };

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    const ok = await addCustomStudyTask({
      subjectId: customSubjectId || null,
      title: customTitle.trim(),
      durationMinutes: Math.max(10, Math.min(300, Number(customDuration) || 45)),
      taskType: customType,
    });
    if (ok) {
      setCustomTitle('');
      setCustomDuration('45');
      setAddModalOpen(false);
    }
  };

  const tasks = studyPlan?.tasks || [];
  const grouped = groupTasksBySubject(tasks);
  const totalPlanned = studyPlan?.totalPlannedMinutes || 0;
  const totalCompleted = studyPlan?.totalCompletedMinutes || 0;
  const completionPct = totalPlanned > 0 ? Math.round((totalCompleted / totalPlanned) * 100) : 0;

  return (
    <AppShell
      route="/study-plan"
      navigate={navigate}
      title="Today's Study Plan"
      actions={
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={handleRegenerate}
            disabled={regenerating}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${regenerating ? 'animate-spin' : ''}`} />
            Recalculate Plan
          </Button>
          <Button size="sm" onClick={() => setAddModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Custom Task
          </Button>
        </div>
      }
    >
      <div className="space-y-8">
        {/* Daily Target Banner */}
        <Surface className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight">
                {getGreetingForHour()}!
              </h2>
              <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                Your study plan for today · Ranked by exam proximity, overdue targets, priority, and revision needs.
              </p>
            </div>
            <div className="sm:text-right">
              <div className="text-xs text-neutral-500 dark:text-neutral-400">Daily Target</div>
              <div className="font-mono text-lg font-semibold text-[#0A0A0A] dark:text-[#FAFAFA] tabular-nums">
                {formatMinutesAsHoursMinutes(totalPlanned)}
              </div>
            </div>
          </div>

          <div className="mt-5 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 font-mono tabular-nums">
              <span>Completed: {formatMinutesAsHoursMinutes(totalCompleted)}</span>
              <span>{completionPct}%</span>
            </div>
            <ProgressBar value={completionPct} />
          </div>
        </Surface>

        {/* Grouped Subject Plan */}
        {tasks.length === 0 ? (
          <EmptyState
            title="No study tasks scheduled for today"
            description="Add syllabus chapters with estimated hours or add a custom study task to build today's plan."
            actionLabel="Add Custom Task"
            onAction={() => setAddModalOpen(true)}
            secondaryLabel="Manage Chapters"
            onSecondary={() => navigate('/chapters')}
          />
        ) : (
          <div className="space-y-5">
            {grouped.map((group) => (
              <Surface key={group.subjectId} className="overflow-hidden">
                <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] px-5 py-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-[#0A0A0A] dark:bg-[#FAFAFA]" />
                    <h3 className="font-display text-sm font-semibold text-[#0A0A0A] dark:text-[#FAFAFA]">
                      {group.subjectName}
                    </h3>
                  </div>
                  <span className="font-mono text-xs text-neutral-500 tabular-nums">
                    {group.tasks
                      .filter((t) => t.status !== 'skipped')
                      .reduce((sum, t) => sum + t.durationMinutes, 0)}{' '}
                    min
                  </span>
                </div>

                <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {group.tasks.map((task) => {
                    const isActive = activeTaskId === task.id;
                    const isDone = task.status === 'completed';
                    const isMuted = task.status === 'skipped' || task.status === 'rescheduled';

                    return (
                      <div
                        key={task.id}
                        className="p-4 sm:px-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            {isDone && (
                              <CheckCircle2 className="h-4 w-4 text-[#0A0A0A] dark:text-[#FAFAFA] shrink-0" />
                            )}
                            <span
                              className={`text-sm font-medium ${
                                isDone || isMuted
                                  ? 'line-through text-neutral-400'
                                  : 'text-[#0A0A0A] dark:text-[#FAFAFA]'
                              }`}
                            >
                              {task.title}
                            </span>
                            <span className="font-mono text-xs text-neutral-500 tabular-nums shrink-0">
                              — {task.durationMinutes} minutes
                            </span>
                          </div>
                          {task.description && (
                            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                              {task.description}
                            </p>
                          )}
                          {isActive && (
                            <div className="mt-2 inline-flex items-center gap-2 font-mono text-xs font-semibold text-[#0A0A0A] dark:text-[#FAFAFA] tabular-nums">
                              <span>Session Timer: {formatTimerClock(elapsedSeconds)}</span>
                              <span className="font-sans font-normal text-neutral-400">
                                / {task.durationMinutes}:00
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          {!isDone && !isMuted && (
                            <>
                              {isActive && isRunning ? (
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => handlePause(task)}
                                >
                                  <Pause className="h-3.5 w-3.5" />
                                  Pause
                                </Button>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => handleStart(task)}
                                >
                                  <Play className="h-3.5 w-3.5" />
                                  Start
                                </Button>
                              )}

                              <Button
                                size="sm"
                                variant="primary"
                                onClick={() => handleComplete(task)}
                              >
                                Complete
                              </Button>

                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleSkip(task)}
                                title="Skip task for today"
                              >
                                <SkipForward className="h-3.5 w-3.5" />
                                Skip
                              </Button>

                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleRescheduleTask(task)}
                                title="Reschedule task"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Reschedule
                              </Button>
                            </>
                          )}

                          {isDone && (
                            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                              Completed
                            </span>
                          )}
                          {isMuted && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => updateStudyTask(task.id, { status: 'pending' })}
                            >
                              Restore
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Surface>
            ))}
          </div>
        )}

        {/* Preserved Completed Task History */}
        <Surface className="p-6">
          <h3 className="font-display text-base font-semibold border-b border-neutral-200 dark:border-neutral-800 pb-3">
            Completed Task History
          </h3>
          {completedHistory.length === 0 ? (
            <p className="mt-4 text-xs text-neutral-500 dark:text-neutral-400">
              Completed study sessions appear here and automatically count toward your daily study hours and streak.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-neutral-100 dark:divide-neutral-800">
              {completedHistory.slice(0, 10).map((item) => (
                <div key={item.id} className="py-2.5 flex items-center justify-between gap-4 text-sm">
                  <div className="min-w-0">
                    <div className="font-medium truncate">{item.title}</div>
                    <div className="text-xs text-neutral-500">
                      {item.subjectName || 'Custom Study'} ·{' '}
                      {item.completedAt ? item.completedAt.slice(0, 10) : 'Today'}
                    </div>
                  </div>
                  <span className="font-mono text-xs text-[#0A0A0A] dark:text-[#FAFAFA] tabular-nums shrink-0">
                    {item.durationMinutes} min
                  </span>
                </div>
              ))}
            </div>
          )}
        </Surface>
      </div>

      {/* Add Custom Task Modal */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add Custom Study Task"
        subtitle="Add a timed paper, formula sheet review, or custom practice block to today's plan."
      >
        <form onSubmit={handleAddCustom} className="space-y-4">
          <div>
            <Label htmlFor="ct-title">Task Title</Label>
            <Input
              id="ct-title"
              placeholder="e.g. Solve 2025 CBSE Physics Sample Paper Section C"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="ct-subj">Subject (optional)</Label>
              <Select
                id="ct-subj"
                value={customSubjectId}
                onChange={(e) => setCustomSubjectId(e.target.value)}
              >
                <option value="">General / Cross-Subject</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="ct-dur">Duration (minutes)</Label>
              <Input
                id="ct-dur"
                type="number"
                min={10}
                max={300}
                step={5}
                value={customDuration}
                onChange={(e) => setCustomDuration(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="ct-type">Session Type</Label>
            <Select
              id="ct-type"
              value={customType}
              onChange={(e) => setCustomType(e.target.value as StudyTask['taskType'])}
            >
              <option value="custom">Custom Study</option>
              <option value="study">Chapter Study</option>
              <option value="revision">Revision</option>
              <option value="practice">Sample Paper / Practice</option>
            </Select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setAddModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Add to Today&apos;s Plan</Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
};
