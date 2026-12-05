import React, { useMemo, useState } from 'react';
import { Bell, CheckCircle2, Circle, Pencil, Plus, Trash2 } from 'lucide-react';
import { AppRoute, AppShell } from '../components/layout/AppShell.tsx';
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
import { ImportantDate, ImportantDateCategory } from '../types/boardmate.ts';

interface ImportantDatesPageProps {
  navigate: (to: AppRoute) => void;
}

const CATEGORIES: Array<{ value: ImportantDateCategory; label: string }> = [
  { value: 'practical', label: 'Practical Examination' },
  { value: 'admit_card', label: 'Admit Card Release' },
  { value: 'pre_board', label: 'Pre-Board Exam' },
  { value: 'internal_assessment', label: 'Internal Assessment' },
  { value: 'project_submission', label: 'Project Submission' },
  { value: 'assignment_deadline', label: 'Assignment Deadline' },
  { value: 'viva', label: 'Viva Examination' },
  { value: 'result_declaration', label: 'Result Declaration' },
  { value: 'other', label: 'Other Academic Event' },
];

export const ImportantDatesPage: React.FC<ImportantDatesPageProps> = ({ navigate }) => {
  const { user, events, createEvent, updateEvent, deleteEvent } = useBoardMate();
  const [catFilter, setCatFilter] = useState<'all' | ImportantDateCategory>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    category: 'practical' as ImportantDateCategory,
    eventDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    eventTime: '',
    description: '',
    reminderEnabled: true,
    status: 'pending' as 'pending' | 'completed',
  });

  const filtered = useMemo(
    () =>
      events
        .filter((ev) => (catFilter === 'all' ? true : ev.category === catFilter))
        .sort((a, b) => a.eventDate.localeCompare(b.eventDate)),
    [events, catFilter]
  );

  const openCreate = () => {
    setEditingId(null);
    setForm({
      title: '',
      category: 'practical',
      eventDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      eventTime: '',
      description: '',
      reminderEnabled: true,
      status: 'pending',
    });
    setModalOpen(true);
  };

  const openEdit = (ev: ImportantDate) => {
    setEditingId(ev.id);
    setForm({
      title: ev.title,
      category: ev.category,
      eventDate: ev.eventDate,
      eventTime: ev.eventTime || '',
      description: ev.description || '',
      reminderEnabled: ev.reminderEnabled,
      status: ev.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.eventDate) return;
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        category: form.category,
        eventDate: form.eventDate,
        eventTime: form.eventTime || null,
        timezone: user?.timezone || 'Asia/Kolkata',
        description: form.description.trim(),
        reminderEnabled: form.reminderEnabled,
        status: form.status,
      };
      const ok = editingId ? await updateEvent(editingId, payload) : await createEvent(payload);
      if (ok) setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (ev: ImportantDate) => {
    await updateEvent(ev.id, {
      title: ev.title,
      category: ev.category,
      eventDate: ev.eventDate,
      eventTime: ev.eventTime,
      timezone: ev.timezone,
      description: ev.description,
      reminderEnabled: ev.reminderEnabled,
      status: ev.status === 'completed' ? 'pending' : 'completed',
    });
  };

  return (
    <AppShell
      route="/important-dates"
      navigate={navigate}
      title="Important Dates"
      actions={
        <Button size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Date
        </Button>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Track practical examinations, admit card releases, pre-boards, viva dates, and project submissions.
          </p>
          <Select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value as typeof catFilter)}
            className="w-56 h-9 text-xs"
          >
            <option value="all">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </Select>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No academic dates added yet"
            description="Keep track of lab practicals, internal assessments, pre-boards, and admit card dates alongside your board exams."
            actionLabel="Add Important Date"
            onAction={openCreate}
          />
        ) : (
          <Surface className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {filtered.map((ev) => {
              const catLabel =
                CATEGORIES.find((c) => c.value === ev.category)?.label || ev.category;
              const done = ev.status === 'completed';
              return (
                <div
                  key={ev.id}
                  className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleStatus(ev)}
                      aria-label={done ? 'Mark pending' : 'Mark completed'}
                      className="mt-0.5 shrink-0 cursor-pointer"
                    >
                      {done ? (
                        <CheckCircle2 className="h-4 w-4 text-[#0A0A0A] dark:text-[#FAFAFA]" />
                      ) : (
                        <Circle className="h-4 w-4 text-neutral-300 dark:text-neutral-600 hover:text-[#0A0A0A] dark:hover:text-white" />
                      )}
                    </button>
                    <div className="min-w-0">
                      <div
                        className={`text-sm font-medium ${
                          done ? 'line-through text-neutral-400' : 'text-[#0A0A0A] dark:text-[#FAFAFA]'
                        }`}
                      >
                        {ev.title}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                        <span>{catLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {ev.eventDate}
                          {ev.eventTime ? ` at ${ev.eventTime}` : ''}
                        </span>
                        {ev.reminderEnabled && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <Bell className="h-3 w-3" /> Reminder on
                            </span>
                          </>
                        )}
                      </div>
                      {ev.description && (
                        <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                          {ev.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                    <Button size="icon" variant="ghost" onClick={() => openEdit(ev)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => deleteEvent(ev.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-neutral-500 hover:text-[#0A0A0A] dark:hover:text-white" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </Surface>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Important Date' : 'Add Important Academic Date'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <Label htmlFor="ev-title">Event Title</Label>
            <Input
              id="ev-title"
              placeholder="e.g. Chemistry Practical Examination"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="ev-cat">Category</Label>
              <Select
                id="ev-cat"
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as ImportantDateCategory })
                }
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="ev-date">Date</Label>
              <Input
                id="ev-date"
                type="date"
                value={form.eventDate}
                onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                required
              />
            </div>
            <div>
              <Label htmlFor="ev-time">Optional Time</Label>
              <Input
                id="ev-time"
                type="time"
                value={form.eventTime}
                onChange={(e) => setForm({ ...form, eventTime: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="ev-status">Status</Label>
              <Select
                id="ev-status"
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as 'pending' | 'completed' })
                }
              >
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="ev-desc">Description / Instructions</Label>
            <Textarea
              id="ev-desc"
              placeholder="Lab coat, project certificate, required documents..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-300 cursor-pointer">
            <input
              type="checkbox"
              checked={form.reminderEnabled}
              onChange={(e) => setForm({ ...form, reminderEnabled: e.target.checked })}
              className="h-4 w-4 rounded border-neutral-300 accent-[#0A0A0A] dark:accent-[#FAFAFA]"
            />
            Enable in-app reminder before this date
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Add Date'}
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
};
