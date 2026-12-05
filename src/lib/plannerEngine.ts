import {
  Chapter,
  Examination,
  SmartWarning,
  StudyTask,
  Subject,
  SubjectReadiness,
} from '../types/boardmate.ts';

export const READINESS_DISCLAIMER =
  'Readiness score is a preparation estimate derived from chapter completion (45%), target adherence (20%), revision count (20%), and practice completion (15%). It is not a prediction of final board examination marks.';

function toDateOnly(iso: string | Date): Date {
  if (iso instanceof Date) {
    return new Date(Date.UTC(iso.getUTCFullYear(), iso.getUTCMonth(), iso.getUTCDate()));
  }
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}

export function getTodayIso(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function diffDays(fromIso: string, toIso: string): number {
  const a = toDateOnly(fromIso).getTime();
  const b = toDateOnly(toIso).getTime();
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

export function calculateSubjectReadiness(
  subject: Subject,
  subjectChapters: Chapter[],
  subjectExams: Examination[],
  todayIso: string = getTodayIso()
): SubjectReadiness {
  const totalChapters = subjectChapters.length;
  const completedChapters = subjectChapters.filter((c) => c.status === 'completed').length;
  const inProgressChapters = subjectChapters.filter((c) => c.status === 'in_progress').length;
  const pendingChapters = totalChapters - completedChapters;

  const overdueChaptersList = subjectChapters.filter(
    (c) => c.status !== 'completed' && c.targetDate && diffDays(todayIso, c.targetDate) < 0
  );
  const overdueChapters = overdueChaptersList.length;

  const progressPercent = totalChapters > 0 ? Math.round((completedChapters / totalChapters) * 100) : 0;

  // 1. Chapter completion (45%)
  const chapterCompletion =
    totalChapters > 0
      ? Math.round(((completedChapters + inProgressChapters * 0.35) / totalChapters) * 45)
      : 0;

  // 2. Target adherence (20%)
  const chaptersWithTargets = subjectChapters.filter((c) => Boolean(c.targetDate));
  let targetAdherence = 0;
  if (totalChapters > 0) {
    if (chaptersWithTargets.length === 0) {
      targetAdherence = Math.round((completedChapters / totalChapters) * 20);
    } else {
      const onTrackCount = chaptersWithTargets.filter((c) => {
        if (c.status === 'completed') {
          if (!c.completedAt || !c.targetDate) return true;
          return diffDays(c.completedAt.slice(0, 10), c.targetDate) >= 0;
        }
        return c.targetDate ? diffDays(todayIso, c.targetDate) >= 0 : true;
      }).length;
      targetAdherence = Math.round((onTrackCount / chaptersWithTargets.length) * 20);
    }
  }

  // 3. Revision completion (20%)
  const revisedScore =
    totalChapters > 0
      ? subjectChapters.reduce((sum, c) => sum + Math.min(c.revisionCount || 0, 2) / 2, 0) /
        totalChapters
      : 0;
  const revisionCompletion = Math.round(revisedScore * 20);

  // 4. Practice completion (15%)
  const practicedCount = subjectChapters.filter((c) => c.practiceDone).length;
  const practiceCompletion =
    totalChapters > 0 ? Math.round((practicedCount / totalChapters) * 15) : 0;

  const readinessScore = Math.min(
    100,
    Math.max(0, chapterCompletion + targetAdherence + revisionCompletion + practiceCompletion)
  );

  // Upcoming exam for this subject
  const upcomingExams = subjectExams
    .filter((e) => e.status === 'upcoming' && diffDays(todayIso, e.examDate) >= 0)
    .sort((a, b) => a.examDate.localeCompare(b.examDate));
  const nextExam = upcomingExams[0] || null;
  const daysUntilExam = nextExam ? diffDays(todayIso, nextExam.examDate) : null;

  // Deterministic suggested next action
  let suggestedNextAction = 'Add syllabus chapters to begin tracking readiness.';
  if (totalChapters > 0) {
    if (overdueChaptersList.length > 0) {
      const firstOverdue = [...overdueChaptersList].sort((a, b) =>
        (a.targetDate || '').localeCompare(b.targetDate || '')
      )[0];
      suggestedNextAction = `Complete overdue chapter "${firstOverdue.title}" first.`;
    } else if (pendingChapters > 0) {
      const priorityRank = { high: 3, medium: 2, low: 1 };
      const nextChapter = [...subjectChapters]
        .filter((c) => c.status !== 'completed')
        .sort((a, b) => priorityRank[b.priority] - priorityRank[a.priority] || a.position - b.position)[0];
      suggestedNextAction = `Focus on "${nextChapter.title}" (${nextChapter.estimatedHours}h estimated).`;
    } else {
      const needsRevision = subjectChapters.find((c) => (c.revisionCount || 0) === 0);
      const needsPractice = subjectChapters.find((c) => !c.practiceDone);
      if (needsRevision) {
        suggestedNextAction = `Run a timed revision session for "${needsRevision.title}".`;
      } else if (needsPractice) {
        suggestedNextAction = `Solve past-year practice questions for "${needsPractice.title}".`;
      } else {
        suggestedNextAction = 'All chapters revised and practiced—take a full timed sample paper.';
      }
    }
  }

  return {
    subjectId: subject.id,
    subjectName: subject.name,
    subjectCode: subject.subjectCode,
    color: subject.color,
    totalChapters,
    completedChapters,
    inProgressChapters,
    pendingChapters,
    overdueChapters,
    progressPercent,
    readinessScore,
    breakdown: {
      chapterCompletion,
      targetAdherence,
      revisionCompletion,
      practiceCompletion,
    },
    nextExamDate: nextExam ? nextExam.examDate : null,
    daysUntilExam,
    suggestedNextAction,
  };
}

export function generateSmartWarnings(params: {
  exams: Examination[];
  subjects: Subject[];
  chapters: Chapter[];
  dailyStudyHours: number;
  todayIso?: string;
}): SmartWarning[] {
  const { exams, subjects, chapters, dailyStudyHours } = params;
  const todayIso = params.todayIso || getTodayIso();
  const warnings: SmartWarning[] = [];
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  const upcomingExams = exams
    .filter((e) => e.status === 'upcoming' && diffDays(todayIso, e.examDate) >= 0)
    .sort((a, b) => a.examDate.localeCompare(b.examDate));

  // 1. Examinations scheduled too close together (<= 1 day gap)
  for (let i = 0; i < upcomingExams.length - 1; i++) {
    const a = upcomingExams[i];
    const b = upcomingExams[i + 1];
    const gap = diffDays(a.examDate, b.examDate);
    if (gap <= 1) {
      warnings.push({
        id: `close-exams-${a.id}-${b.id}`,
        severity: gap === 0 ? 'danger' : 'warning',
        category: 'close_exams',
        title: gap === 0 ? 'Multiple exams on the same day' : 'Back-to-back examinations detected',
        message:
          gap === 0
            ? `${a.title} and ${b.title} are both scheduled on ${a.examDate}. Finish revision for both early.`
            : `${a.title} (${a.examDate}) and ${b.title} (${b.examDate}) have no gap day between them. Front-load revision for ${b.title}.`,
        actionLabel: 'View Exam Schedule',
        actionRoute: '/exams',
      });
    }
  }

  // 2. Overdue chapter targets
  const overdueChapters = chapters.filter(
    (c) => c.status !== 'completed' && c.targetDate && diffDays(todayIso, c.targetDate) < 0
  );
  if (overdueChapters.length > 0) {
    warnings.push({
      id: 'overdue-chapters-summary',
      severity: overdueChapters.length >= 3 ? 'danger' : 'warning',
      category: 'overdue_chapters',
      title: `${overdueChapters.length} chapter ${overdueChapters.length === 1 ? 'target is' : 'targets are'} overdue`,
      message: `Missed target dates include ${overdueChapters
        .slice(0, 2)
        .map((c) => `"${c.title}"`)
        .join(', ')}${overdueChapters.length > 2 ? ` and ${overdueChapters.length - 2} more` : ''}.`,
      actionLabel: 'Review Timeline',
      actionRoute: '/timeline',
    });
  }

  // 3. Pending chapters before an approaching examination (<= 14 days)
  for (const exam of upcomingExams) {
    const daysLeft = diffDays(todayIso, exam.examDate);
    if (daysLeft <= 14 && exam.subjectId) {
      const pending = chapters.filter(
        (c) => c.subjectId === exam.subjectId && c.status !== 'completed'
      );
      if (pending.length > 0) {
        const subjName = subjectMap.get(exam.subjectId)?.name || exam.title;
        warnings.push({
          id: `pending-before-${exam.id}`,
          severity: daysLeft <= 5 ? 'danger' : 'warning',
          category: 'pending_before_exam',
          title: `${pending.length} pending ${pending.length === 1 ? 'chapter' : 'chapters'} before ${subjName}`,
          message: `${exam.title} is in ${daysLeft === 0 ? 'less than a day' : `${daysLeft} days`} with ${pending.length} unfinished chapter(s). Prioritize high-weightage topics immediately.`,
          actionLabel: 'Open Chapters',
          actionRoute: '/chapters',
          subjectId: exam.subjectId,
        });
      }
    }
  }

  // 4. Excessive daily workload & 5. Insufficient preparation time
  const pendingChaptersAll = chapters.filter((c) => c.status !== 'completed');
  const totalRemainingHours = pendingChaptersAll.reduce(
    (sum, c) => sum + (c.status === 'in_progress' ? c.estimatedHours * 0.5 : c.estimatedHours),
    0
  );
  // Reserve 20% extra time for revision
  const totalNeededHours = Number((totalRemainingHours * 1.2).toFixed(1));

  if (upcomingExams.length > 0 && totalNeededHours > 0) {
    const lastExam = upcomingExams[upcomingExams.length - 1];
    const firstExam = upcomingExams[0];
    const daysToFirst = Math.max(1, diffDays(todayIso, firstExam.examDate));
    const daysToLast = Math.max(1, diffDays(todayIso, lastExam.examDate));
    const capacityToLast = Number((daysToLast * Math.max(1, dailyStudyHours)).toFixed(1));
    const requiredPerDay = Number((totalNeededHours / daysToLast).toFixed(1));

    if (totalNeededHours > capacityToLast) {
      warnings.push({
        id: 'insufficient-prep-time',
        severity: 'danger',
        category: 'insufficient_time',
        title: 'Insufficient preparation time at current pace',
        message: `Estimated remaining syllabus + revision needs ~${totalNeededHours}h across ${daysToLast} days (${requiredPerDay}h/day), exceeding your ${dailyStudyHours}h/day budget. Increase daily hours or focus on high-priority chapters.`,
        actionLabel: 'Adjust Daily Hours',
        actionRoute: '/settings',
      });
    } else if (requiredPerDay > dailyStudyHours * 0.85 && daysToFirst <= 30) {
      warnings.push({
        id: 'heavy-daily-workload',
        severity: 'warning',
        category: 'excessive_workload',
        title: 'Tight daily study capacity',
        message: `You need ~${requiredPerDay}h/day out of your ${dailyStudyHours}h/day schedule to finish all pending chapters with revision buffer.`,
        actionLabel: 'View Study Plan',
        actionRoute: '/study-plan',
      });
    }
  }

  return warnings;
}

export interface GeneratedTaskDraft {
  chapterId: string | null;
  subjectId: string | null;
  subjectName: string;
  subjectColor: string;
  title: string;
  description: string;
  taskType: 'study' | 'revision' | 'practice';
  durationMinutes: number;
}

/**
 * Deterministic 10-step Rule-Based Study Planner
 * Zero external AI dependencies.
 */
export function generateDailyStudyPlanDraft(params: {
  exams: Examination[];
  subjects: Subject[];
  chapters: Chapter[];
  dailyStudyHours: number;
  todayIso?: string;
}): { tasks: GeneratedTaskDraft[]; totalPlannedMinutes: number } {
  const { exams, subjects, chapters, dailyStudyHours } = params;
  const todayIso = params.todayIso || getTodayIso();

  // Cap impossible workloads: clamp daily target between 45 mins and 10 hours (600 mins)
  const dailyBudgetMinutes = Math.min(600, Math.max(45, Math.round((dailyStudyHours || 4) * 60)));

  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  // Step 1 & 2: Identify upcoming examinations and calculate remaining days per subject
  const subjectDaysRemaining = new Map<string, number>();
  for (const exam of exams) {
    if (exam.status !== 'upcoming' || !exam.subjectId) continue;
    const days = diffDays(todayIso, exam.examDate);
    if (days >= 0) {
      const existing = subjectDaysRemaining.get(exam.subjectId);
      if (existing === undefined || days < existing) {
        subjectDaysRemaining.set(exam.subjectId, days);
      }
    }
  }

  // Step 3 & 4: Pending chapters & overdue detection
  const pendingChapters = chapters.filter((c) => c.status !== 'completed');
  const completedChapters = chapters.filter((c) => c.status === 'completed');

  const priorityWeight: Record<string, number> = { high: 35, medium: 20, low: 10 };
  const difficultyWeight: Record<string, number> = { hard: 22, medium: 14, easy: 8 };

  // Step 5: Rank pending chapters using priority, difficulty, overdue status, and exam proximity
  const rankedPending = pendingChapters
    .map((chapter) => {
      const daysUntilExam = subjectDaysRemaining.get(chapter.subjectId) ?? 60;
      const examProximityScore = Math.max(0, 60 - Math.min(60, daysUntilExam)) * 1.3;
      const targetDays = chapter.targetDate ? diffDays(todayIso, chapter.targetDate) : 30;
      const overdueBonus = targetDays < 0 ? 55 + Math.min(30, Math.abs(targetDays) * 3) : targetDays <= 3 ? 30 : 0;
      const inProgressBonus = chapter.status === 'in_progress' ? 18 : 0;

      const score =
        (priorityWeight[chapter.priority] || 15) +
        (difficultyWeight[chapter.difficulty] || 12) +
        examProximityScore +
        overdueBonus +
        inProgressBonus;

      return { chapter, score, daysUntilExam, isOverdue: targetDays < 0 };
    })
    .sort((a, b) => b.score - a.score);

  // Step 8: Reserve revision time (~20% of budget when completed chapters or near exams exist)
  const revisionCandidates = completedChapters
    .map((chapter) => {
      const daysUntilExam = subjectDaysRemaining.get(chapter.subjectId) ?? 60;
      const revisionNeed = (3 - Math.min(3, chapter.revisionCount || 0)) * 20;
      const practiceBonus = chapter.practiceDone ? 0 : 15;
      const urgency = Math.max(0, 45 - Math.min(45, daysUntilExam));
      return { chapter, score: revisionNeed + practiceBonus + urgency };
    })
    .sort((a, b) => b.score - a.score);

  const hasRevisionNeed = revisionCandidates.length > 0;
  const revisionBudget =
    pendingChapters.length === 0
      ? dailyBudgetMinutes
      : hasRevisionNeed
        ? Math.min(90, Math.max(30, Math.round(dailyBudgetMinutes * 0.22)))
        : 0;
  const studyBudget = dailyBudgetMinutes - revisionBudget;

  const drafts: GeneratedTaskDraft[] = [];
  let allocatedStudy = 0;

  // Step 6 & 7: Allocate study time and distribute across subjects (round-robin across top subjects)
  const subjectBuckets = new Map<string, typeof rankedPending>();
  for (const item of rankedPending) {
    const arr = subjectBuckets.get(item.chapter.subjectId) || [];
    arr.push(item);
    subjectBuckets.set(item.chapter.subjectId, arr);
  }

  // Order subjects by their highest-scoring pending chapter
  const orderedSubjectIds = Array.from(subjectBuckets.keys()).sort((a, b) => {
    const topA = subjectBuckets.get(a)?.[0]?.score ?? 0;
    const topB = subjectBuckets.get(b)?.[0]?.score ?? 0;
    return topB - topA;
  });

  const subjectCursors = new Map<string, number>();
  let safetyCounter = 0;

  while (allocatedStudy + 30 <= studyBudget && orderedSubjectIds.length > 0 && safetyCounter < 20) {
    let addedInPass = false;
    for (const subjId of orderedSubjectIds) {
      if (allocatedStudy + 30 > studyBudget) break;
      const list = subjectBuckets.get(subjId) || [];
      const idx = subjectCursors.get(subjId) || 0;
      if (idx >= list.length) continue;

      const entry = list[idx];
      subjectCursors.set(subjId, idx + 1);
      const subj = subjectMap.get(subjId);
      if (!subj) continue;

      const desiredMinutes = Math.min(
        90,
        Math.max(45, Math.round((entry.chapter.estimatedHours || 1.5) * 30))
      );
      const remaining = studyBudget - allocatedStudy;
      const chunk = Math.min(desiredMinutes, remaining);
      // Round to nearest 15-min block (min 30)
      const blockMinutes = Math.max(30, Math.round(chunk / 15) * 15);
      if (allocatedStudy + blockMinutes > studyBudget + 15) continue;

      drafts.push({
        chapterId: entry.chapter.id,
        subjectId: subj.id,
        subjectName: subj.name,
        subjectColor: subj.color,
        title: entry.isOverdue
          ? `${entry.chapter.title} (Overdue Priority)`
          : entry.chapter.title,
        description: entry.isOverdue
          ? `Overdue target date (${entry.chapter.targetDate}). Focus on core concepts and NCERT/board examples.`
          : `${entry.chapter.difficulty.charAt(0).toUpperCase() + entry.chapter.difficulty.slice(1)} difficulty · ${entry.chapter.priority} priority chapter.`,
        taskType: 'study',
        durationMinutes: blockMinutes,
      });

      allocatedStudy += blockMinutes;
      addedInPass = true;
    }
    if (!addedInPass) break;
    safetyCounter++;
  }

  // Allocate revision / practice blocks
  let allocatedRevision = 0;
  for (const rev of revisionCandidates) {
    if (allocatedRevision + 30 > revisionBudget && allocatedStudy + allocatedRevision + 30 > dailyBudgetMinutes) {
      break;
    }
    const subj = subjectMap.get(rev.chapter.subjectId);
    if (!subj) continue;
    const remainingTotal = dailyBudgetMinutes - (allocatedStudy + allocatedRevision);
    if (remainingTotal < 30) break;

    const block = Math.min(60, Math.max(30, Math.round(Math.min(45, remainingTotal) / 15) * 15));
    const isPractice = !rev.chapter.practiceDone && (rev.chapter.revisionCount || 0) >= 1;

    drafts.push({
      chapterId: rev.chapter.id,
      subjectId: subj.id,
      subjectName: subj.name,
      subjectColor: subj.color,
      title: isPractice ? `${rev.chapter.title} practice` : `${rev.chapter.title} revision`,
      description: isPractice
        ? 'Timed previous-year board questions and numerical problem solving.'
        : 'Active recall revision of formulas, derivations, and key definitions.',
      taskType: isPractice ? 'practice' : 'revision',
      durationMinutes: block,
    });
    allocatedRevision += block;
    if (allocatedRevision >= revisionBudget && pendingChapters.length > 0) break;
  }

  // Sort tasks so tasks of the same subject appear cleanly grouped together
  const subjectOrder = new Map<string, number>();
  drafts.forEach((d) => {
    const key = d.subjectId || 'general';
    if (!subjectOrder.has(key)) subjectOrder.set(key, subjectOrder.size);
  });
  drafts.sort((a, b) => {
    const oA = subjectOrder.get(a.subjectId || 'general') ?? 99;
    const oB = subjectOrder.get(b.subjectId || 'general') ?? 99;
    return oA - oB;
  });

  const totalPlannedMinutes = drafts.reduce((sum, t) => sum + t.durationMinutes, 0);
  return { tasks: drafts, totalPlannedMinutes };
}

export function formatMinutesAsHoursMinutes(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hrs === 0) return `${mins} minutes`;
  if (mins === 0) return `${hrs} ${hrs === 1 ? 'hour' : 'hours'}`;
  return `${hrs} ${hrs === 1 ? 'hour' : 'hours'} ${mins} minutes`;
}

export function getGreetingForHour(hour: number = new Date().getHours()): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function computeStreakFromDates(completedDatesIso: string[], todayIso: string = getTodayIso()) {
  const uniqueDates = Array.from(new Set(completedDatesIso.map((d) => d.slice(0, 10)))).sort();
  if (uniqueDates.length === 0) {
    return { currentStreak: 0, longestStreak: 0, lastStudyDate: null };
  }

  let longest = 1;
  let running = 1;
  for (let i = 1; i < uniqueDates.length; i++) {
    const gap = diffDays(uniqueDates[i - 1], uniqueDates[i]);
    if (gap === 1) {
      running++;
      if (running > longest) longest = running;
    } else if (gap > 1) {
      running = 1;
    }
  }

  const lastDate = uniqueDates[uniqueDates.length - 1];
  const daysSinceLast = diffDays(lastDate, todayIso);
  let currentStreak = 0;
  if (daysSinceLast <= 1) {
    currentStreak = 1;
    for (let i = uniqueDates.length - 2; i >= 0; i--) {
      if (diffDays(uniqueDates[i], uniqueDates[i + 1]) === 1) {
        currentStreak++;
      } else {
        break;
      }
    }
  }

  return { currentStreak, longestStreak: Math.max(longest, currentStreak), lastStudyDate: lastDate };
}

export function groupTasksBySubject(tasks: StudyTask[]) {
  const groups: Array<{ subjectId: string; subjectName: string; subjectColor: string; tasks: StudyTask[] }> = [];
  const map = new Map<string, (typeof groups)[number]>();

  for (const task of tasks) {
    const key = task.subjectId || 'custom';
    let group = map.get(key);
    if (!group) {
      group = {
        subjectId: key,
        subjectName: task.subjectName || 'Custom Study',
        subjectColor: task.subjectColor || '#171717',
        tasks: [],
      };
      map.set(key, group);
      groups.push(group);
    }
    group.tasks.push(task);
  }
  return groups;
}
