import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { AppRoute, AppShell } from '../components/layout/AppShell.tsx';
import { Button, Input, Label, Select, Surface } from '../components/ui/Primitives.tsx';
import { useBoardMate } from '../context/BoardMateContext.tsx';
import { cacheManager } from '../lib/storage/cacheManager.ts';
import { BoardType, ClassLevel, StudentProfile, ThemePreference } from '../types/boardmate.ts';

interface SettingsPageProps {
  navigate: (to: AppRoute) => void;
}

const TIMEZONES = [
  'Asia/Kolkata',
  'Asia/Dubai',
  'Asia/Singapore',
  'Europe/London',
  'America/New_York',
  'America/Los_Angeles',
  'UTC',
];

export const SettingsPage: React.FC<SettingsPageProps> = ({ navigate }) => {
  const {
    user,
    profile,
    mode,
    theme,
    setTheme,
    saveProfile,
    resetDemoWorkspace,
    logout,
  } = useBoardMate();

  const [name, setName] = useState(user?.name || '');
  const [board, setBoard] = useState<BoardType>(profile?.board || 'CBSE');
  const [classLevel, setClassLevel] = useState<ClassLevel>(profile?.classLevel || '12');
  const [stream, setStream] = useState(profile?.stream || 'Science (PCM)');
  const [schoolName, setSchoolName] = useState(profile?.schoolName || '');
  const [academicSession, setAcademicSession] = useState(profile?.academicSession || '2026-27');
  const [examYear, setExamYear] = useState(String(profile?.examYear || 2027));
  const [dailyStudyHours, setDailyStudyHours] = useState(String(profile?.dailyStudyHours || 4));
  const [preferredStudyTime, setPreferredStudyTime] = useState<StudentProfile['preferredStudyTime']>(
    profile?.preferredStudyTime || 'Morning'
  );
  const [timezone, setTimezone] = useState(user?.timezone || 'Asia/Kolkata');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setTimezone(user.timezone);
    }
    if (profile) {
      setBoard(profile.board);
      setClassLevel(profile.classLevel);
      setStream(profile.stream);
      setSchoolName(profile.schoolName);
      setAcademicSession(profile.academicSession);
      setExamYear(String(profile.examYear));
      setDailyStudyHours(String(profile.dailyStudyHours));
      setPreferredStudyTime(profile.preferredStudyTime);
    }
  }, [user, profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveProfile({
        name: name.trim(),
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
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell route="/settings" navigate={navigate} title="Profile & Settings">
      <div className="max-w-3xl space-y-6">
        {/* Student Academic Profile */}
        <Surface className="p-6">
          <h2 className="font-display text-base font-semibold border-b border-neutral-200 dark:border-neutral-800 pb-3">
            Student Academic Profile
          </h2>
          <form onSubmit={handleSave} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="set-name">Full Name</Label>
                <Input
                  id="set-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label htmlFor="set-email">Email</Label>
                <Input id="set-email" value={user?.email || ''} disabled />
              </div>
              <div>
                <Label htmlFor="set-board">Board</Label>
                <Select
                  id="set-board"
                  value={board}
                  onChange={(e) => setBoard(e.target.value as BoardType)}
                >
                  <option value="CBSE">CBSE</option>
                  <option value="ICSE">ICSE</option>
                  <option value="ISC">ISC</option>
                  <option value="State Board">State Board</option>
                  <option value="Other">Other</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="set-class">Class</Label>
                <Select
                  id="set-class"
                  value={classLevel}
                  onChange={(e) => setClassLevel(e.target.value as ClassLevel)}
                >
                  <option value="10">Class 10</option>
                  <option value="12">Class 12</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="set-stream">Stream</Label>
                <Input
                  id="set-stream"
                  value={classLevel === '10' ? 'General' : stream}
                  onChange={(e) => setStream(e.target.value)}
                  disabled={classLevel === '10'}
                />
              </div>
              <div>
                <Label htmlFor="set-school">School Name</Label>
                <Input
                  id="set-school"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="set-session">Academic Session</Label>
                <Input
                  id="set-session"
                  value={academicSession}
                  onChange={(e) => setAcademicSession(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="set-year">Exam Year</Label>
                <Input
                  id="set-year"
                  type="number"
                  value={examYear}
                  onChange={(e) => setExamYear(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="set-hours">Daily Study Hours</Label>
                <Input
                  id="set-hours"
                  type="number"
                  step="0.5"
                  min={0.5}
                  max={16}
                  value={dailyStudyHours}
                  onChange={(e) => setDailyStudyHours(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="set-time">Preferred Study Time</Label>
                <Select
                  id="set-time"
                  value={preferredStudyTime}
                  onChange={(e) =>
                    setPreferredStudyTime(e.target.value as StudentProfile['preferredStudyTime'])
                  }
                >
                  <option value="Morning">Morning</option>
                  <option value="Afternoon">Afternoon</option>
                  <option value="Evening">Evening</option>
                  <option value="Night">Night</option>
                </Select>
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="set-tz">Timezone</Label>
                <Select
                  id="set-tz"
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

            <div className="flex justify-end pt-2">
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save Profile Changes'}
              </Button>
            </div>
          </form>
        </Surface>

        {/* Appearance */}
        <Surface className="p-6">
          <h2 className="font-display text-base font-semibold border-b border-neutral-200 dark:border-neutral-800 pb-3">
            Appearance
          </h2>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium">Color Theme</div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Choose light mode, dark mode, or follow your device preference.
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-neutral-100 dark:bg-neutral-900 p-1">
              {(['light', 'dark', 'system'] as ThemePreference[]).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setTheme(opt)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
                    theme === opt
                      ? 'bg-white dark:bg-[#121214] text-[#0A0A0A] dark:text-[#FAFAFA] shadow-xs'
                      : 'text-neutral-500'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        </Surface>

        {/* Local Storage & Account Actions */}
        <Surface className="p-6 space-y-4">
          <h2 className="font-display text-base font-semibold border-b border-neutral-200 dark:border-neutral-800 pb-3">
            Data &amp; Session Management
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            {mode === 'authenticated'
              ? 'Your account data is persisted in your cloud account with local browser caching for offline resilience. Credentials and tokens are never stored in localStorage.'
              : 'You are using the local browser Demo Workspace. Register an account to save your preparation data permanently across devices.'}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            {mode === 'authenticated' ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  if (user) cacheManager.clearAuthenticatedCache(user.id);
                  toast.success('Cleared local offline cache.');
                }}
              >
                Clear Local Cache
              </Button>
            ) : (
              <Button variant="secondary" size="sm" onClick={resetDemoWorkspace}>
                Reset Demo Workspace
              </Button>
            )}
            <Button
              variant="dangerOutline"
              size="sm"
              onClick={async () => {
                await logout();
                navigate('/');
              }}
            >
              {mode === 'demo' ? 'Exit Demo Mode' : 'Sign Out'}
            </Button>
          </div>
        </Surface>
      </div>
    </AppShell>
  );
};
