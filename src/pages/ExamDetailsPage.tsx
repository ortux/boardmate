import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Circle, Download } from 'lucide-react';
import { AppRoute, AppShell } from '../components/layout/AppShell.tsx';
import { LiveCountdown } from '../components/shared/LiveCountdown.tsx';
import {
  Button,
  EmptyState,
  Input,
  Label,
  ProgressBar,
  Select,
  Surface,
  Textarea,
} from '../components/ui/Primitives.tsx';
import { useBoardMate } from '../context/BoardMateContext.tsx';
import { settingsStorage } from '../lib/storage/settingsStorage.ts';
import { ExamStatus } from '../types/boardmate.ts';

interface ExamDetailsPageProps {
  examId: string;
  navigate: (to: AppRoute) => void;
}

export const ExamDetailsPage: React.FC<ExamDetailsPageProps> = ({ examId, navigate }) => {
  const { exams, chapters, analytics, updateExam, toggleChapterStatus, exportIcs } = useBoardMate();
  const exam = exams.find((e) => e.id === examId);

  const [examDate, setExamDate] = useState(exam?.examDate || '');
  const [startTime, setStartTime] = useState(exam?.startTime || '');
  const [endTime, setEndTime] = useState(exam?.endTime || '');
  const [venue, setVenue] = useState(exam?.venue || '');
  const [status, setStatus] = useState<ExamStatus>(exam?.status || 'upcoming');
  const [notes, setNotes] = useState(exam?.notes || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (exam) {
      settingsStorage.recordViewedExam(exam.id);
      setExamDate(exam.examDate);
      setStartTime(exam.startTime || '');
      setEndTime(exam.endTime || '');
      setVenue(exam.venue || '');
      setStatus(exam.status);
      setNotes(exam.notes || '');
    }
  }, [exam]);

  if (!exam) {
    return (
      <AppShell route={`/exams/${examId}`} navigate={navigate} title="Examination Details">
        <EmptyState
          title="Examination not found"
          description="This examination may have been removed from your schedule."
          actionLabel="Back to Examinations"
          onAction={() => navigate('/exams')}
        />
      </AppShell>
    );
  }

  const linkedChapters = exam.subjectId
    ? chapters
        .filter((c) => c.subjectId === exam.subjectId)
        .sort((a, b) => a.position - b.position)
    : [];
  const readiness = exam.subjectId
    ? analytics.subjectReadiness.find((r) => r.subjectId === exam.subjectId)
    : null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateExam(exam.id, {
        subjectId: exam.subjectId,
        title: exam.title,
        examDate,
        startTime: startTime || null,
        endTime: endTime || null,
        durationMinutes: exam.durationMinutes,
        timezone: exam.timezone,
        venue: venue.trim(),
        status,
        notes: notes.trim(),
        isSample: false,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      route={`/exams/${exam.id}`}
      navigate={navigate}
      title={exam.title}
      actions={
        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => navigate('/exams')}>
            <ArrowLeft className="h-3.5 w-3.5" />
            All Exams
          </Button>
          <Button size="sm" onClick={() => exportIcs(exam.id)}>
            <Download className="h-3.5 w-3.5" />
            Export ICS
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        <Surface className="p-6">
          <div className="grid gap-6 lg:grid-cols-12 items-center">
            <div className="lg:col-span-6 space-y-1.5">
              <div className="text-xs text-neutral-500 dark:text-neutral-400 font-medium uppercase tracking-wider">
                {exam.subjectName || 'Board Examination'}
                {exam.subjectCode ? ` · ${exam.subjectCode}` : ''}
                {exam.isSample ? ' · Sample Schedule (Editable)' : ''}
              </div>
              <h2 className="font-display text-2xl font-bold">{exam.title}</h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Timezone: {exam.timezone} · Duration: {exam.durationMinutes} minutes
              </p>
            </div>
            <div className="lg:col-span-6">
              <LiveCountdown exam={exam} variant="hero" />
            </div>
          </div>
        </Surface>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Schedule & Notes Editor */}
          <Surface className="lg:col-span-5 p-6">
            <h3 className="font-display text-base font-semibold border-b border-neutral-200 dark:border-neutral-800 pb-3">
              Examination Details &amp; Notes
            </h3>
            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div>
                <Label htmlFor="det-date">Date</Label>
                <Input
                  id="det-date"
                  type="date"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="det-start">Start Time</Label>
                  <Input
                    id="det-start"
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="det-end">End Time</Label>
                  <Input
                    id="det-end"
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="det-venue">Venue / Examination Centre</Label>
                <Input
                  id="det-venue"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="det-status">Status</Label>
                <Select
                  id="det-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ExamStatus)}
                >
                  <option value="upcoming">Upcoming</option>
                  <option value="completed">Completed</option>
                  <option value="postponed">Postponed</option>
                  <option value="cancelled">Cancelled</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="det-notes">Preparation Notes</Label>
                <Textarea
                  id="det-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={saving} className="w-full">
                {saving ? 'Saving...' : 'Save Exam Updates'}
              </Button>
            </form>
          </Surface>

          {/* Linked Subject Readiness & Chapters */}
          <Surface className="lg:col-span-7 p-6">
            <div className="flex items-center justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-3">
              <div>
                <h3 className="font-display text-base font-semibold">
                  Linked Syllabus Preparation
                </h3>
                {readiness && (
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                    Readiness estimate: {readiness.readinessScore}/100 · {readiness.completedChapters}/{readiness.totalChapters} chapters completed
                  </p>
                )}
              </div>
              <Button size="sm" variant="secondary" onClick={() => navigate('/chapters')}>
                Chapter Manager
              </Button>
            </div>

            {readiness && (
              <div className="mt-4 space-y-2 pb-4 border-b border-neutral-100 dark:border-neutral-800">
                <ProgressBar value={readiness.readinessScore} />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs text-neutral-500 dark:text-neutral-400 font-mono tabular-nums">
                  <span>Chapters: {readiness.breakdown.chapterCompletion}/45</span>
                  <span>Deadlines: {readiness.breakdown.targetAdherence}/20</span>
                  <span>Revision: {readiness.breakdown.revisionCompletion}/20</span>
                  <span>Practice: {readiness.breakdown.practiceCompletion}/15</span>
                </div>
              </div>
            )}

            {linkedChapters.length === 0 ? (
              <div className="py-10 text-center text-sm text-neutral-500">
                No syllabus chapters linked to this examination yet.
              </div>
            ) : (
              <div className="mt-3 divide-y divide-neutral-100 dark:divide-neutral-800">
                {linkedChapters.map((ch) => {
                  const done = ch.status === 'completed';
                  return (
                    <div key={ch.id} className="py-3 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          toggleChapterStatus(ch.id, done ? 'in_progress' : 'completed')
                        }
                        className="flex items-start gap-2.5 text-left min-w-0 cursor-pointer"
                      >
                        {done ? (
                          <CheckCircle2 className="h-4 w-4 text-[#0A0A0A] dark:text-[#FAFAFA] shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="h-4 w-4 text-neutral-300 dark:text-neutral-600 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <div
                            className={`text-sm font-medium ${
                              done ? 'line-through text-neutral-400' : 'text-[#0A0A0A] dark:text-[#FAFAFA]'
                            }`}
                          >
                            {ch.title}
                          </div>
                          <div className="text-xs text-neutral-500 dark:text-neutral-400">
                            {ch.difficulty} · {ch.priority} priority · {ch.estimatedHours}h
                            {ch.targetDate ? ` · Target ${ch.targetDate}` : ''}
                          </div>
                        </div>
                      </button>
                      <span className="text-xs text-neutral-500 shrink-0 capitalize">
                        {ch.status.replace('_', ' ')}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </Surface>
        </div>
      </div>
    </AppShell>
  );
};
