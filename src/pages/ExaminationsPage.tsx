import React, { useMemo, useState } from 'react';
import {
  Copy,
  Download,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AppRoute, AppShell } from '../components/layout/AppShell.tsx';
import { LiveCountdown } from '../components/shared/LiveCountdown.tsx';
import {
  Button,
  EmptyState,
  Input,
  Label,
  Modal,
  Select,
  Surface,
  Textarea,
} from '../components/ui/Primitives.tsx';
import { useBoardMate } from '../context/BoardMateContext.tsx';
import { EXAM_PRESETS, PRESET_DISCLAIMER } from '../lib/presets.ts';
import { ExamStatus, Examination } from '../types/boardmate.ts';

interface ExaminationsPageProps {
  navigate: (to: AppRoute) => void;
}

const EMPTY_FORM = {
  subjectId: '',
  title: '',
  examDate: '',
  startTime: '10:30',
  endTime: '13:30',
  durationMinutes: '180',
  venue: '',
  status: 'upcoming' as ExamStatus,
  notes: '',
};

export const ExaminationsPage: React.FC<ExaminationsPageProps> = ({ navigate }) => {
  const {
    user,
    exams,
    subjects,
    createExam,
    updateExam,
    duplicateExam,
    deleteExam,
    applyPreset,
    exportIcs,
  } = useBoardMate();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ExamStatus>('all');
  const [sortBy, setSortBy] = useState<'date_asc' | 'date_desc' | 'title'>('date_asc');

  const [modalOpen, setModalOpen] = useState(false);
  const [presetModalOpen, setPresetModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [selectedPreset, setSelectedPreset] = useState(EXAM_PRESETS[0].id);
  const [presetStartDate, setPresetStartDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );

  const filteredExams = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...exams]
      .filter((e) => {
        if (statusFilter !== 'all' && e.status !== statusFilter) return false;
        if (!q) return true;
        return (
          e.title.toLowerCase().includes(q) ||
          (e.subjectName || '').toLowerCase().includes(q) ||
          (e.venue || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'date_asc') return a.examDate.localeCompare(b.examDate);
        if (sortBy === 'date_desc') return b.examDate.localeCompare(a.examDate);
        return a.title.localeCompare(b.title);
      });
  }, [exams, search, statusFilter, sortBy]);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      subjectId: subjects[0]?.id || '',
      examDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    });
    setModalOpen(true);
  };

  const openEdit = (exam: Examination) => {
    setEditingId(exam.id);
    setForm({
      subjectId: exam.subjectId || '',
      title: exam.title,
      examDate: exam.examDate,
      startTime: exam.startTime || '',
      endTime: exam.endTime || '',
      durationMinutes: String(exam.durationMinutes || 180),
      venue: exam.venue || '',
      status: exam.status,
      notes: exam.notes || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.examDate) return;
    setSaving(true);
    try {
      const payload = {
        subjectId: form.subjectId || null,
        title: form.title.trim(),
        examDate: form.examDate,
        startTime: form.startTime || null,
        endTime: form.endTime || null,
        durationMinutes: Math.max(15, Number(form.durationMinutes) || 180),
        timezone: user?.timezone || 'Asia/Kolkata',
        venue: form.venue.trim(),
        status: form.status,
        notes: form.notes.trim(),
        isSample: false,
      };
      const ok = editingId
        ? await updateExam(editingId, payload)
        : Boolean(await createExam(payload));
      if (ok) setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleApplyPreset = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const ok = await applyPreset(selectedPreset, presetStartDate);
      if (ok) setPresetModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      route="/exams"
      navigate={navigate}
      title="Examinations"
      actions={
        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => setPresetModalOpen(true)}>
            <Sparkles className="h-3.5 w-3.5" />
            Sample Presets
          </Button>
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Exam
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Toolbar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <Input
              placeholder="Search examinations, subjects, or venues..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg bg-neutral-100 dark:bg-neutral-900 p-1">
              {(['all', 'upcoming', 'completed', 'postponed'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer ${
                    statusFilter === st
                      ? 'bg-white dark:bg-[#121214] text-[#0A0A0A] dark:text-[#FAFAFA] shadow-xs'
                      : 'text-neutral-600 dark:text-neutral-400 hover:text-[#0A0A0A] dark:hover:text-white'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <Select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="w-40 h-9 text-xs"
            >
              <option value="date_asc">Date (Earliest)</option>
              <option value="date_desc">Date (Latest)</option>
              <option value="title">Title (A–Z)</option>
            </Select>

            {exams.length > 0 && (
              <Button size="sm" variant="secondary" onClick={() => exportIcs()}>
                <Download className="h-3.5 w-3.5" />
                Export All ICS
              </Button>
            )}
          </div>
        </div>

        {/* Examinations Table */}
        {filteredExams.length === 0 ? (
          <EmptyState
            title="No examinations match your filter"
            description="Add an official board examination date or load an editable CBSE, ICSE, or ISC sample preset."
            actionLabel="Add Examination"
            onAction={openCreate}
            secondaryLabel="Load Sample Preset"
            onSecondary={() => setPresetModalOpen(true)}
          />
        ) : (
          <Surface className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-xs text-neutral-500 dark:text-neutral-400">
                  <tr>
                    <th className="px-5 py-3 font-medium">Examination</th>
                    <th className="px-4 py-3 font-medium">Date &amp; Timing</th>
                    <th className="px-4 py-3 font-medium">Live Countdown</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
                  {filteredExams.map((exam) => (
                    <tr
                      key={exam.id}
                      className="hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition-colors"
                    >
                      <td className="px-5 py-3.5">
                        <button
                          type="button"
                          onClick={() => navigate(`/exams/${exam.id}`)}
                          className="font-medium text-[#0A0A0A] dark:text-[#FAFAFA] hover:underline underline-offset-4 text-left cursor-pointer"
                        >
                          {exam.title}
                        </button>
                        <div className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                          {exam.subjectName || 'Unlinked subject'}
                          {exam.subjectCode ? ` · ${exam.subjectCode}` : ''}
                          {exam.isSample ? ' · Sample Schedule' : ''}
                          {exam.venue ? ` · ${exam.venue}` : ''}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 font-mono text-xs tabular-nums whitespace-nowrap">
                        <div className="text-[#0A0A0A] dark:text-[#FAFAFA]">{exam.examDate}</div>
                        <div className="text-neutral-500 dark:text-neutral-400">
                          {exam.startTime
                            ? `${exam.startTime}${exam.endTime ? `–${exam.endTime}` : ''}`
                            : 'Time not set'}{' '}
                          ({exam.durationMinutes}m)
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <LiveCountdown exam={exam} variant="compact" />
                      </td>

                      <td className="px-4 py-3.5 text-xs capitalize whitespace-nowrap">
                        <span
                          className={
                            exam.status === 'completed'
                              ? 'font-medium text-neutral-500 dark:text-neutral-400 line-through'
                              : exam.status === 'postponed' || exam.status === 'cancelled'
                                ? 'font-medium text-neutral-500 dark:text-neutral-400'
                                : 'font-semibold text-[#0A0A0A] dark:text-[#FAFAFA]'
                          }
                        >
                          {exam.status}
                        </span>
                      </td>

                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            title="View Details"
                            onClick={() => navigate(`/exams/${exam.id}`)}
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            title="Export ICS"
                            onClick={() => exportIcs(exam.id)}
                          >
                            <Download className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            title="Duplicate"
                            onClick={() => duplicateExam(exam.id)}
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            title="Edit"
                            onClick={() => openEdit(exam)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            title="Delete"
                            onClick={() => setConfirmDeleteId(exam.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-neutral-500 hover:text-[#0A0A0A] dark:hover:text-white" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Surface>
        )}
      </div>

      {/* Create / Edit Exam Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Examination' : 'Add Board Examination'}
        subtitle="Enter official timetable dates and timings from your board datasheet."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <Label htmlFor="ex-title">Examination Title</Label>
            <Input
              id="ex-title"
              placeholder="e.g. Physics Theory Board Examination"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="ex-subject">Linked Subject</Label>
              <Select
                id="ex-subject"
                value={form.subjectId}
                onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
              >
                <option value="">No linked subject</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} {s.subjectCode ? `(${s.subjectCode})` : ''}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <Label htmlFor="ex-date">Exam Date</Label>
              <Input
                id="ex-date"
                type="date"
                value={form.examDate}
                onChange={(e) => setForm({ ...form, examDate: e.target.value })}
                required
              />
            </div>

            <div>
              <Label htmlFor="ex-start">Start Time (optional)</Label>
              <Input
                id="ex-start"
                type="time"
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="ex-end">End Time (optional)</Label>
              <Input
                id="ex-end"
                type="time"
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="ex-dur">Duration (minutes)</Label>
              <Input
                id="ex-dur"
                type="number"
                min={15}
                max={480}
                value={form.durationMinutes}
                onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="ex-status">Status</Label>
              <Select
                id="ex-status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as ExamStatus })}
              >
                <option value="upcoming">Upcoming</option>
                <option value="completed">Completed</option>
                <option value="postponed">Postponed</option>
                <option value="cancelled">Cancelled</option>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="ex-venue">Examination Venue / Centre</Label>
            <Input
              id="ex-venue"
              placeholder="e.g. Room 204, Board Centre (from Admit Card)"
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
            />
          </div>

          <div>
            <Label htmlFor="ex-notes">Notes</Label>
            <Textarea
              id="ex-notes"
              placeholder="Reporting time, permitted calculator/geometry items, revision focus..."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Add Examination'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Sample Presets Modal */}
      <Modal
        open={presetModalOpen}
        onClose={() => setPresetModalOpen(false)}
        title="Load Editable Sample Schedule Preset"
        subtitle="Creates subjects, starter chapters, and editable sample examination dates."
      >
        <form onSubmit={handleApplyPreset} className="space-y-4">
          <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 p-3 text-xs text-neutral-700 dark:text-neutral-300">
            {PRESET_DISCLAIMER}
          </div>

          <div>
            <Label htmlFor="preset-select">Board &amp; Class Template</Label>
            <Select
              id="preset-select"
              value={selectedPreset}
              onChange={(e) => setSelectedPreset(e.target.value)}
            >
              {EXAM_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.presetName}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <Label htmlFor="preset-base">Schedule Reference Date (Today / Prep Start)</Label>
            <Input
              id="preset-base"
              type="date"
              value={presetStartDate}
              onChange={(e) => setPresetStartDate(e.target.value)}
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setPresetModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Loading Preset...' : 'Import Sample Schedule'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirm Delete Modal */}
      <Modal
        open={Boolean(confirmDeleteId)}
        onClose={() => setConfirmDeleteId(null)}
        title="Delete Examination"
        subtitle="This removes the examination from your schedule and calendar."
        maxWidthClass="max-w-sm"
      >
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmDeleteId(null)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={async () => {
              if (confirmDeleteId) {
                await deleteExam(confirmDeleteId);
                setConfirmDeleteId(null);
              }
            }}
          >
            Delete
          </Button>
        </div>
      </Modal>
    </AppShell>
  );
};
