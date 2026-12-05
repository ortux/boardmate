import React, { useState } from 'react';
import { AppRoute } from '../components/layout/AppShell.tsx';
import { Button, Input, Label, Select, Surface } from '../components/ui/Primitives.tsx';
import { useBoardMate } from '../context/BoardMateContext.tsx';
import { EXAM_PRESETS, PRESET_DISCLAIMER } from '../lib/presets.ts';
import { BoardType, ClassLevel, StudentProfile } from '../types/boardmate.ts';

interface OnboardingPageProps {
  navigate: (to: AppRoute) => void;
}

const STREAMS_CLASS_12 = [
  'Science (PCM)',
  'Science (PCB)',
  'Science (PCMB)',
  'Commerce',
  'Humanities / Arts',
  'Other',
];

const TIMEZONES = [
  'Asia/Kolkata',
  'Asia/Dubai',
  'Asia/Singapore',
  'Europe/London',
  'America/New_York',
  'America/Los_Angeles',
  'UTC',
];

export const OnboardingPage: React.FC<OnboardingPageProps> = ({ navigate }) => {
  const { user, profile, saveProfile, applyPreset } = useBoardMate();

  const [name, setName] = useState(user?.name || '');
  const [board, setBoard] = useState<BoardType>(profile?.board || 'CBSE');
  const [classLevel, setClassLevel] = useState<ClassLevel>(profile?.classLevel || '12');
  const [stream, setStream] = useState(profile?.stream || 'Science (PCM)');
  const [schoolName, setSchoolName] = useState(profile?.schoolName || '');
  const [academicSession, setAcademicSession] = useState(profile?.academicSession || '2026-27');
  const [examYear, setExamYear] = useState(String(profile?.examYear || 2027));
  const [timezone, setTimezone] = useState(
    user?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata'
  );
  const [dailyStudyHours, setDailyStudyHours] = useState(String(profile?.dailyStudyHours || 4));
  const [preferredStudyTime, setPreferredStudyTime] = useState<StudentProfile['preferredStudyTime']>(
    profile?.preferredStudyTime || 'Morning'
  );
  const [selectedPresetId, setSelectedPresetId] = useState<string>('cbse-12-pcm');
  const [importSample, setImportSample] = useState(true);
  const [saving, setSaving] = useState(false);

  const matchingPresets = EXAM_PRESETS.filter(
    (p) => p.board === board && p.classLevel === classLevel
  );
  const effectivePresets = matchingPresets.length > 0 ? matchingPresets : EXAM_PRESETS;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const ok = await saveProfile({
        name: name.trim() || user?.name || 'Student',
        timezone,
        board,
        classLevel,
        stream: classLevel === '10' ? 'General' : stream,
        schoolName: schoolName.trim(),
        academicSession: academicSession.trim(),
        examYear: Number(examYear) || 2027,
        dailyStudyHours: Math.max(0.5, Math.min(16, Number(dailyStudyHours) || 4)),
        preferredStudyTime,
        onboardingCompleted: true,
      });

      if (ok) {
        if (importSample && selectedPresetId) {
          await applyPreset(selectedPresetId);
        }
        navigate('/dashboard');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#0A0A0A] py-10 px-4">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6">
          <div className="text-xs font-medium text-neutral-500">BoardMate Setup</div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#0A0A0A] dark:text-white">
            Personalize your board examination profile
          </h1>
          <p className="mt-1.5 text-sm text-neutral-500 dark:text-neutral-400">
            Your board, class, timezone, and daily study capacity power your live countdowns and daily study planner.
          </p>
        </div>

        <Surface className="p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="ob-name">Full Name</Label>
                <Input
                  id="ob-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div>
                <Label htmlFor="ob-board">Examination Board</Label>
                <Select
                  id="ob-board"
                  value={board}
                  onChange={(e) => {
                    const nextBoard = e.target.value as BoardType;
                    setBoard(nextBoard);
                    const match = EXAM_PRESETS.find(
                      (p) => p.board === nextBoard && p.classLevel === classLevel
                    );
                    if (match) setSelectedPresetId(match.id);
                  }}
                >
                  <option value="CBSE">CBSE</option>
                  <option value="ICSE">ICSE</option>
                  <option value="ISC">ISC</option>
                  <option value="State Board">State Board</option>
                  <option value="Other">Other</option>
                </Select>
              </div>

              <div>
                <Label htmlFor="ob-class">Class</Label>
                <Select
                  id="ob-class"
                  value={classLevel}
                  onChange={(e) => {
                    const nextClass = e.target.value as ClassLevel;
                    setClassLevel(nextClass);
                    const match = EXAM_PRESETS.find(
                      (p) => p.board === board && p.classLevel === nextClass
                    );
                    if (match) setSelectedPresetId(match.id);
                  }}
                >
                  <option value="10">Class 10</option>
                  <option value="12">Class 12</option>
                </Select>
              </div>

              {classLevel === '12' && (
                <div>
                  <Label htmlFor="ob-stream">Stream</Label>
                  <Select
                    id="ob-stream"
                    value={stream}
                    onChange={(e) => setStream(e.target.value)}
                  >
                    {STREAMS_CLASS_12.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </Select>
                </div>
              )}

              <div className={classLevel === '10' ? 'sm:col-span-2' : ''}>
                <Label htmlFor="ob-school">School Name</Label>
                <Input
                  id="ob-school"
                  placeholder="e.g. Delhi Public School"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="ob-session">Academic Session</Label>
                <Input
                  id="ob-session"
                  placeholder="2026-27"
                  value={academicSession}
                  onChange={(e) => setAcademicSession(e.target.value)}
                  required
                />
              </div>

              <div>
                <Label htmlFor="ob-year">Examination Year</Label>
                <Input
                  id="ob-year"
                  type="number"
                  min={2025}
                  max={2035}
                  value={examYear}
                  onChange={(e) => setExamYear(e.target.value)}
                  required
                />
              </div>

              <div>
                <Label htmlFor="ob-hours">Available Daily Study Hours</Label>
                <Input
                  id="ob-hours"
                  type="number"
                  step="0.5"
                  min={1}
                  max={14}
                  value={dailyStudyHours}
                  onChange={(e) => setDailyStudyHours(e.target.value)}
                  required
                />
              </div>

              <div>
                <Label htmlFor="ob-pref-time">Preferred Study Time</Label>
                <Select
                  id="ob-pref-time"
                  value={preferredStudyTime}
                  onChange={(e) =>
                    setPreferredStudyTime(e.target.value as StudentProfile['preferredStudyTime'])
                  }
                >
                  <option value="Morning">Morning (5 AM – 11 AM)</option>
                  <option value="Afternoon">Afternoon (12 PM – 5 PM)</option>
                  <option value="Evening">Evening (5 PM – 9 PM)</option>
                  <option value="Night">Night (9 PM – 1 AM)</option>
                </Select>
              </div>

              <div className="sm:col-span-2">
                <Label htmlFor="ob-tz">Timezone</Label>
                <Select
                  id="ob-tz"
                  value={TIMEZONES.includes(timezone) ? timezone : 'Asia/Kolkata'}
                  onChange={(e) => setTimezone(e.target.value)}
                >
                  {TIMEZONES.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="border-t border-neutral-200 dark:border-neutral-800 pt-5 space-y-3">
              <label className="flex items-start gap-2.5 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={importSample}
                  onChange={(e) => setImportSample(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-neutral-300 accent-[#0A0A0A] dark:accent-white"
                />
                <span>
                  <span className="font-medium text-[#0A0A0A] dark:text-white">
                    Start with an editable sample exam &amp; chapter preset
                  </span>
                  <span className="block text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                    {PRESET_DISCLAIMER}
                  </span>
                </span>
              </label>

              {importSample && (
                <div>
                  <Label htmlFor="ob-preset">Sample Schedule Template</Label>
                  <Select
                    id="ob-preset"
                    value={selectedPresetId}
                    onChange={(e) => setSelectedPresetId(e.target.value)}
                  >
                    {effectivePresets.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.presetName}
                      </option>
                    ))}
                  </Select>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button type="button" variant="ghost" onClick={() => navigate('/dashboard')}>
                Skip for Now
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving Profile...' : 'Save & Open Dashboard'}
              </Button>
            </div>
          </form>
        </Surface>
      </div>
    </div>
  );
};
