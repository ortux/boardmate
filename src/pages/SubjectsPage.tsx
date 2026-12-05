import React, { useState } from 'react';
import { ArrowRight, Pencil, Plus, Trash2 } from 'lucide-react';
import { AppRoute, AppShell } from '../components/layout/AppShell.tsx';
import {
  Button,
  EmptyState,
  Input,
  Label,
  Modal,
  ProgressBar,
  Surface,
} from '../components/ui/Primitives.tsx';
import { useBoardMate } from '../context/BoardMateContext.tsx';
import { Subject } from '../types/boardmate.ts';

interface SubjectsPageProps {
  navigate: (to: AppRoute) => void;
  onSelectSubjectForChapters: (subjectId: string) => void;
}

const SWATCHES = ['#0A0A0A', '#262626', '#404040', '#525252', '#737373', '#A3A3A3'];

export const SubjectsPage: React.FC<SubjectsPageProps> = ({
  navigate,
  onSelectSubjectForChapters,
}) => {
  const { subjects, exams, analytics, createSubject, updateSubject, deleteSubject } = useBoardMate();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [subjectCode, setSubjectCode] = useState('');
  const [color, setColor] = useState('#0A0A0A');
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditingId(null);
    setName('');
    setSubjectCode('');
    setColor(SWATCHES[subjects.length % SWATCHES.length]);
    setModalOpen(true);
  };

  const openEdit = (subj: Subject) => {
    setEditingId(subj.id);
    setName(subj.name);
    setSubjectCode(subj.subjectCode);
    setColor(subj.color);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const ok = editingId
        ? await updateSubject(editingId, { name: name.trim(), subjectCode: subjectCode.trim(), color })
        : Boolean(
            await createSubject({ name: name.trim(), subjectCode: subjectCode.trim(), color })
          );
      if (ok) setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      route="/subjects"
      navigate={navigate}
      title="Subjects"
      actions={
        <Button size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Subject
        </Button>
      }
    >
      <div className="space-y-6">
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          {analytics.readinessDisclaimer}
        </p>

        {subjects.length === 0 ? (
          <EmptyState
            title="No subjects added yet"
            description="Create your Class 10 or Class 12 board subjects (such as Physics, Chemistry, Mathematics, or English) to organize chapters and track readiness."
            actionLabel="Add Subject"
            onAction={openCreate}
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {subjects.map((subj) => {
              const readiness = analytics.subjectReadiness.find((r) => r.subjectId === subj.id);
              const linkedExam = exams.find((e) => e.subjectId === subj.id && e.status === 'upcoming');
              return (
                <Surface key={subj.id} className="p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full bg-[#0A0A0A] dark:bg-[#FAFAFA] shrink-0" />
                          <h3 className="font-display text-base font-semibold truncate">
                            {subj.name}
                          </h3>
                        </div>
                        <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                          {subj.subjectCode ? `Code ${subj.subjectCode}` : 'No subject code'}
                          {linkedExam ? ` · Exam ${linkedExam.examDate}` : ' · No exam linked'}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <Button size="icon" variant="ghost" onClick={() => openEdit(subj)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button size="icon" variant="ghost" onClick={() => deleteSubject(subj.id)}>
                          <Trash2 className="h-3.5 w-3.5 text-neutral-500 hover:text-[#0A0A0A] dark:hover:text-white" />
                        </Button>
                      </div>
                    </div>

                    <div className="mt-5 grid grid-cols-3 gap-3 border-y border-neutral-100 dark:border-neutral-800 py-3 font-mono text-xs tabular-nums">
                      <div>
                        <div className="font-sans text-[11px] text-neutral-400">Completed</div>
                        <div className="mt-0.5 text-sm font-semibold text-[#0A0A0A] dark:text-[#FAFAFA]">
                          {readiness?.completedChapters ?? 0} / {readiness?.totalChapters ?? 0}
                        </div>
                      </div>
                      <div>
                        <div className="font-sans text-[11px] text-neutral-400">Progress</div>
                        <div className="mt-0.5 text-sm font-semibold text-[#0A0A0A] dark:text-[#FAFAFA]">
                          {readiness?.progressPercent ?? 0}%
                        </div>
                      </div>
                      <div>
                        <div className="font-sans text-[11px] text-neutral-400">Readiness</div>
                        <div className="mt-0.5 text-sm font-semibold text-[#0A0A0A] dark:text-[#FAFAFA]">
                          {readiness?.readinessScore ?? 0}/100
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 space-y-2">
                      <ProgressBar value={readiness?.progressPercent ?? 0} />
                      <p className="text-xs text-neutral-600 dark:text-neutral-300">
                        {readiness?.suggestedNextAction}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 flex items-center justify-between">
                    <span className="text-xs text-neutral-500">
                      {readiness?.pendingChapters ?? 0} pending
                      {readiness && readiness.overdueChapters > 0
                        ? ` · ${readiness.overdueChapters} overdue`
                        : ''}
                    </span>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        onSelectSubjectForChapters(subj.id);
                        navigate('/chapters');
                      }}
                    >
                      Open Chapters
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </Surface>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Subject' : 'Add Subject'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <Label htmlFor="sub-name">Subject Name</Label>
            <Input
              id="sub-name"
              placeholder="e.g. Physics"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor="sub-code">Subject Code (optional)</Label>
            <Input
              id="sub-code"
              placeholder="e.g. 042"
              value={subjectCode}
              onChange={(e) => setSubjectCode(e.target.value)}
            />
          </div>
          <div>
            <Label>Monochrome Shade</Label>
            <div className="flex items-center gap-2 pt-1">
              {SWATCHES.map((sw) => (
                <button
                  key={sw}
                  type="button"
                  onClick={() => setColor(sw)}
                  aria-label={`Select shade ${sw}`}
                  className={`h-7 w-7 rounded-full border border-neutral-300 dark:border-neutral-700 cursor-pointer transition-transform ${
                    color === sw ? 'ring-2 ring-offset-2 ring-[#0A0A0A] dark:ring-[#FAFAFA] scale-105' : ''
                  }`}
                  style={{ backgroundColor: sw }}
                />
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Add Subject'}
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
};
