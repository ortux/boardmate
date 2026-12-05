import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Circle,
  Clock,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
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
  Textarea,
} from '../components/ui/Primitives.tsx';
import { useBoardMate } from '../context/BoardMateContext.tsx';
import { diffDays, getTodayIso } from '../lib/plannerEngine.ts';
import {
  Chapter,
  ChapterDifficulty,
  ChapterPriority,
  ChapterStatus,
} from '../types/boardmate.ts';

interface ChapterManagerPageProps {
  navigate: (to: AppRoute) => void;
  initialSubjectId?: string;
}

export const ChapterManagerPage: React.FC<ChapterManagerPageProps> = ({
  navigate,
  initialSubjectId,
}) => {
  const {
    subjects,
    chapters,
    createChapter,
    updateChapter,
    toggleChapterStatus,
    reorderChapters,
    deleteChapter,
  } = useBoardMate();

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    initialSubjectId || subjects[0]?.id || ''
  );
  const [statusFilter, setStatusFilter] = useState<'all' | ChapterStatus>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingChapter, setEditingChapter] = useState<Chapter | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    difficulty: 'medium' as ChapterDifficulty,
    priority: 'medium' as ChapterPriority,
    estimatedHours: '2',
    targetDate: '',
    status: 'not_started' as ChapterStatus,
    revisionCount: '0',
    practiceDone: false,
    notes: '',
  });

  useEffect(() => {
    if (initialSubjectId && subjects.some((s) => s.id === initialSubjectId)) {
      setSelectedSubjectId(initialSubjectId);
    } else if (!selectedSubjectId && subjects.length > 0) {
      setSelectedSubjectId(subjects[0].id);
    }
  }, [initialSubjectId, subjects, selectedSubjectId]);

  const activeSubject = subjects.find((s) => s.id === selectedSubjectId) || subjects[0] || null;
  const todayIso = getTodayIso();

  const subjectChapters = useMemo(() => {
    if (!activeSubject) return [];
    return chapters
      .filter((c) => c.subjectId === activeSubject.id)
      .sort((a, b) => a.position - b.position);
  }, [chapters, activeSubject]);

  const visibleChapters = useMemo(
    () =>
      subjectChapters.filter((c) => (statusFilter === 'all' ? true : c.status === statusFilter)),
    [subjectChapters, statusFilter]
  );

  const completedCount = subjectChapters.filter((c) => c.status === 'completed').length;
  const progressPct =
    subjectChapters.length > 0 ? Math.round((completedCount / subjectChapters.length) * 100) : 0;

  const openCreate = () => {
    setEditingChapter(null);
    setForm({
      title: '',
      description: '',
      difficulty: 'medium',
      priority: 'high',
      estimatedHours: '2.5',
      targetDate: new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10),
      status: 'not_started',
      revisionCount: '0',
      practiceDone: false,
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (ch: Chapter) => {
    setEditingChapter(ch);
    setForm({
      title: ch.title,
      description: ch.description,
      difficulty: ch.difficulty,
      priority: ch.priority,
      estimatedHours: String(ch.estimatedHours),
      targetDate: ch.targetDate || '',
      status: ch.status,
      revisionCount: String(ch.revisionCount || 0),
      practiceDone: Boolean(ch.practiceDone),
      notes: ch.notes || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSubject || !form.title.trim()) return;
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        difficulty: form.difficulty,
        priority: form.priority,
        estimatedHours: Math.max(0.25, Number(form.estimatedHours) || 2),
        targetDate: form.targetDate || null,
        status: form.status,
        revisionCount: Math.max(0, Number(form.revisionCount) || 0),
        practiceDone: form.practiceDone,
        notes: form.notes.trim(),
      };
      const ok = editingChapter
        ? await updateChapter(editingChapter.id, payload)
        : await createChapter(activeSubject.id, payload);
      if (ok) setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const moveChapter = async (index: number, delta: -1 | 1) => {
    if (!activeSubject) return;
    const nextIndex = index + delta;
    if (nextIndex < 0 || nextIndex >= subjectChapters.length) return;
    const ordered = [...subjectChapters];
    const [moved] = ordered.splice(index, 1);
    ordered.splice(nextIndex, 0, moved);
    await reorderChapters(
      activeSubject.id,
      ordered.map((c) => c.id)
    );
  };

  const logRevision = async (ch: Chapter) => {
    await updateChapter(ch.id, {
      title: ch.title,
      description: ch.description,
      difficulty: ch.difficulty,
      priority: ch.priority,
      estimatedHours: ch.estimatedHours,
      targetDate: ch.targetDate,
      status: ch.status,
      revisionCount: (ch.revisionCount || 0) + 1,
      practiceDone: ch.practiceDone,
      notes: ch.notes,
    });
  };

  const togglePractice = async (ch: Chapter) => {
    await updateChapter(ch.id, {
      title: ch.title,
      description: ch.description,
      difficulty: ch.difficulty,
      priority: ch.priority,
      estimatedHours: ch.estimatedHours,
      targetDate: ch.targetDate,
      status: ch.status,
      revisionCount: ch.revisionCount,
      practiceDone: !ch.practiceDone,
      notes: ch.notes,
    });
  };

  return (
    <AppShell
      route="/chapters"
      navigate={navigate}
      title="Chapter Manager"
      actions={
        activeSubject ? (
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Chapter
          </Button>
        ) : undefined
      }
    >
      {subjects.length === 0 ? (
        <EmptyState
          title="Add a subject before creating chapters"
          description="Chapters belong to subjects so BoardMate can calculate subject readiness and generate daily plans."
          actionLabel="Go to Subjects"
          onAction={() => navigate('/subjects')}
        />
      ) : (
        <div className="space-y-6">
          {/* Subject Selector + Progress Summary */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {subjects.map((subj) => {
                const active = activeSubject?.id === subj.id;
                return (
                  <button
                    key={subj.id}
                    type="button"
                    onClick={() => setSelectedSubjectId(subj.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#0A0A0A] text-white dark:bg-[#FAFAFA] dark:text-[#0A0A0A]'
                        : 'bg-white dark:bg-[#121214] border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:border-neutral-400'
                    }`}
                  >
                    {subj.name}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-neutral-100 dark:bg-neutral-900 p-1 self-start">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'not_started', label: 'Not Started' },
                  { id: 'in_progress', label: 'In Progress' },
                  { id: 'completed', label: 'Completed' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                    statusFilter === tab.id
                      ? 'bg-white dark:bg-[#121214] text-[#0A0A0A] dark:text-[#FAFAFA] shadow-xs'
                      : 'text-neutral-500 dark:text-neutral-400'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {activeSubject && (
            <Surface className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <div className="text-sm font-semibold">
                  {activeSubject.name}{' '}
                  <span className="font-normal text-neutral-500">
                    ({completedCount} of {subjectChapters.length} chapters completed)
                  </span>
                </div>
                <span className="font-mono text-sm font-semibold tabular-nums text-[#0A0A0A] dark:text-[#FAFAFA]">
                  {progressPct}%
                </span>
              </div>
              <ProgressBar value={progressPct} />
            </Surface>
          )}

          {visibleChapters.length === 0 ? (
            <EmptyState
              title="No chapters in this view"
              description="Add chapters with estimated study hours, priority, and target dates to feed the daily study planner."
              actionLabel="Add Chapter"
              onAction={openCreate}
            />
          ) : (
            <Surface className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {visibleChapters.map((ch) => {
                const fullIdx = subjectChapters.findIndex((item) => item.id === ch.id);
                const isOverdue =
                  ch.status !== 'completed' && ch.targetDate && diffDays(todayIso, ch.targetDate) < 0;
                const nextCycleStatus: ChapterStatus =
                  ch.status === 'not_started'
                    ? 'in_progress'
                    : ch.status === 'in_progress'
                      ? 'completed'
                      : 'not_started';

                return (
                  <div
                    key={ch.id}
                    className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleChapterStatus(ch.id, nextCycleStatus)}
                        title="Cycle chapter status"
                        className="mt-0.5 shrink-0 cursor-pointer"
                      >
                        {ch.status === 'completed' ? (
                          <CheckCircle2 className="h-5 w-5 text-[#0A0A0A] dark:text-[#FAFAFA]" />
                        ) : ch.status === 'in_progress' ? (
                          <Clock className="h-5 w-5 text-neutral-700 dark:text-neutral-300" />
                        ) : (
                          <Circle className="h-5 w-5 text-neutral-300 dark:text-neutral-600 hover:text-[#0A0A0A] dark:hover:text-white" />
                        )}
                      </button>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="font-mono text-xs text-neutral-400 tabular-nums">
                            {String(fullIdx + 1).padStart(2, '0')}.
                          </span>
                          <span
                            className={`text-sm font-medium ${
                              ch.status === 'completed'
                                ? 'line-through text-neutral-400'
                                : 'text-[#0A0A0A] dark:text-[#FAFAFA]'
                            }`}
                          >
                            {ch.title}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                          <span className="capitalize">{ch.difficulty}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              ch.priority === 'high'
                                ? 'text-[#0A0A0A] dark:text-[#FAFAFA] font-semibold capitalize'
                                : 'capitalize'
                            }
                          >
                            {ch.priority} priority
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{ch.estimatedHours}h</span>
                          {ch.targetDate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span
                                className={`font-mono tabular-nums ${
                                  isOverdue ? 'text-[#0A0A0A] dark:text-[#FAFAFA] font-semibold underline underline-offset-2' : ''
                                }`}
                              >
                                Target {ch.targetDate}
                                {isOverdue ? ' (Overdue)' : ''}
                              </span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>Revisions: {ch.revisionCount}</span>
                          <span aria-hidden="true">·</span>
                          <span>Practice: {ch.practiceDone ? 'Done' : 'Pending'}</span>
                        </div>
                        {ch.notes && (
                          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 line-clamp-1">
                            {ch.notes}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <Select
                        value={ch.status}
                        onChange={(e) =>
                          toggleChapterStatus(ch.id, e.target.value as ChapterStatus)
                        }
                        className="h-8 w-32 text-xs"
                      >
                        <option value="not_started">Not Started</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                      </Select>

                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => logRevision(ch)}
                        title="Record a revision session"
                      >
                        <RotateCcw className="h-3 w-3" />
                        +Rev
                      </Button>

                      <Button
                        size="sm"
                        variant={ch.practiceDone ? 'success' : 'secondary'}
                        onClick={() => togglePractice(ch)}
                        title="Toggle past-year practice completion"
                      >
                        Practice
                      </Button>

                      {statusFilter === 'all' && (
                        <>
                          <Button
                            size="icon"
                            variant="ghost"
                            disabled={fullIdx === 0}
                            onClick={() => moveChapter(fullIdx, -1)}
                            title="Move up"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            disabled={fullIdx === subjectChapters.length - 1}
                            onClick={() => moveChapter(fullIdx, 1)}
                            title="Move down"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </Button>
                        </>
                      )}

                      <Button size="icon" variant="ghost" onClick={() => openEdit(ch)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => deleteChapter(ch.id)}>
                        <Trash2 className="h-3.5 w-3.5 text-neutral-500 hover:text-[#0A0A0A] dark:hover:text-white" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </Surface>
          )}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingChapter ? 'Edit Chapter' : `Add Chapter to ${activeSubject?.name || ''}`}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <Label htmlFor="ch-title">Chapter Title</Label>
            <Input
              id="ch-title"
              placeholder="e.g. Current Electricity"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>
          <div>
            <Label htmlFor="ch-desc">Key Topics / Description</Label>
            <Input
              id="ch-desc"
              placeholder="Ohm's Law, Kirchhoff's Rules, Wheatstone Bridge"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="ch-diff">Difficulty</Label>
              <Select
                id="ch-diff"
                value={form.difficulty}
                onChange={(e) =>
                  setForm({ ...form, difficulty: e.target.value as ChapterDifficulty })
                }
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="ch-prio">Priority</Label>
              <Select
                id="ch-prio"
                value={form.priority}
                onChange={(e) =>
                  setForm({ ...form, priority: e.target.value as ChapterPriority })
                }
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="ch-hrs">Estimated Study Hours</Label>
              <Input
                id="ch-hrs"
                type="number"
                step="0.25"
                min="0.25"
                max="50"
                value={form.estimatedHours}
                onChange={(e) => setForm({ ...form, estimatedHours: e.target.value })}
                required
              />
            </div>
            <div>
              <Label htmlFor="ch-date">Target Completion Date</Label>
              <Input
                id="ch-date"
                type="date"
                value={form.targetDate}
                onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="ch-status">Status</Label>
              <Select
                id="ch-status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as ChapterStatus })}
              >
                <option value="not_started">Not Started</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="ch-revs">Revisions Completed</Label>
              <Input
                id="ch-revs"
                type="number"
                min="0"
                max="50"
                value={form.revisionCount}
                onChange={(e) => setForm({ ...form, revisionCount: e.target.value })}
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-300 cursor-pointer">
            <input
              type="checkbox"
              checked={form.practiceDone}
              onChange={(e) => setForm({ ...form, practiceDone: e.target.checked })}
              className="h-4 w-4 rounded border-neutral-300 accent-[#0A0A0A] dark:accent-[#FAFAFA]"
            />
            Past-year board questions / practice exercises completed
          </label>

          <div>
            <Label htmlFor="ch-notes">Study Notes</Label>
            <Textarea
              id="ch-notes"
              placeholder="Formulas to remember, tricky numericals, page references..."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editingChapter ? 'Save Changes' : 'Add Chapter'}
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
};
