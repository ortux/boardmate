import React from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { AppRoute } from '../components/layout/AppShell.tsx';
import { Button } from '../components/ui/Primitives.tsx';
import { useBoardMate } from '../context/BoardMateContext.tsx';

interface LandingPageProps {
  navigate: (to: AppRoute) => void;
}

const BoardMateSchematicSvg: React.FC = () => (
  <svg
    viewBox="0 0 560 400"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    role="img"
    aria-label="BoardMate examination countdown and syllabus readiness architectural diagram"
    className="h-full w-full"
  >
    {/* Subtle structural grid */}
    <defs>
      <pattern id="bm-grid" width="28" height="28" patternUnits="userSpaceOnUse">
        <path
          d="M 28 0 L 0 0 0 28"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.06"
          strokeWidth="1"
        />
      </pattern>
    </defs>
    <rect width="560" height="400" fill="url(#bm-grid)" />

    {/* Outer frame */}
    <rect
      x="28"
      y="28"
      width="504"
      height="344"
      rx="10"
      stroke="currentColor"
      strokeOpacity="0.16"
      strokeWidth="1"
      className="fill-white dark:fill-[#121214]"
    />

    {/* Top bar */}
    <line
      x1="28"
      y1="72"
      x2="532"
      y2="72"
      stroke="currentColor"
      strokeOpacity="0.12"
      strokeWidth="1"
    />
    <text
      x="48"
      y="55"
      fill="currentColor"
      fontSize="12"
      fontWeight="600"
      fontFamily="Plus Jakarta Sans, sans-serif"
    >
      Class 12 · Board Schedule
    </text>
    <text
      x="512"
      y="55"
      textAnchor="end"
      fill="currentColor"
      fillOpacity="0.5"
      fontSize="11"
      fontFamily="JetBrains Mono, monospace"
    >
      32d : 08h : 14m
    </text>

    {/* Countdown row */}
    <g transform="translate(48, 92)">
      <rect
        x="0"
        y="0"
        width="106"
        height="58"
        rx="6"
        stroke="currentColor"
        strokeOpacity="0.14"
        fill="currentColor"
        fillOpacity="0.025"
      />
      <text x="53" y="30" textAnchor="middle" fill="currentColor" fontSize="20" fontWeight="600" fontFamily="JetBrains Mono, monospace">
        32
      </text>
      <text x="53" y="47" textAnchor="middle" fill="currentColor" fillOpacity="0.5" fontSize="10" fontFamily="Public Sans, sans-serif">
        Days
      </text>

      <rect
        x="119"
        y="0"
        width="106"
        height="58"
        rx="6"
        stroke="currentColor"
        strokeOpacity="0.14"
        fill="currentColor"
        fillOpacity="0.025"
      />
      <text x="172" y="30" textAnchor="middle" fill="currentColor" fontSize="20" fontWeight="600" fontFamily="JetBrains Mono, monospace">
        08
      </text>
      <text x="172" y="47" textAnchor="middle" fill="currentColor" fillOpacity="0.5" fontSize="10" fontFamily="Public Sans, sans-serif">
        Hours
      </text>

      <rect
        x="238"
        y="0"
        width="106"
        height="58"
        rx="6"
        stroke="currentColor"
        strokeOpacity="0.14"
        fill="currentColor"
        fillOpacity="0.025"
      />
      <text x="291" y="30" textAnchor="middle" fill="currentColor" fontSize="20" fontWeight="600" fontFamily="JetBrains Mono, monospace">
        14
      </text>
      <text x="291" y="47" textAnchor="middle" fill="currentColor" fillOpacity="0.5" fontSize="10" fontFamily="Public Sans, sans-serif">
        Minutes
      </text>

      <rect
        x="357"
        y="0"
        width="107"
        height="58"
        rx="6"
        stroke="currentColor"
        strokeOpacity="0.14"
        fill="currentColor"
        fillOpacity="0.025"
      />
      <text x="410" y="30" textAnchor="middle" fill="currentColor" fontSize="20" fontWeight="600" fontFamily="JetBrains Mono, monospace">
        45
      </text>
      <text x="410" y="47" textAnchor="middle" fill="currentColor" fillOpacity="0.5" fontSize="10" fontFamily="Public Sans, sans-serif">
        Seconds
      </text>
    </g>

    {/* Readiness bars */}
    <g transform="translate(48, 178)">
      <text x="0" y="0" fill="currentColor" fillOpacity="0.55" fontSize="11" fontWeight="500" fontFamily="Public Sans, sans-serif">
        Subject Readiness
      </text>
      <text x="464" y="0" textAnchor="end" fill="currentColor" fillOpacity="0.55" fontSize="11" fontFamily="JetBrains Mono, monospace">
        Estimate / 100
      </text>

      {/* Physics */}
      <g transform="translate(0, 20)">
        <text x="0" y="12" fill="currentColor" fontSize="12" fontWeight="500" fontFamily="Public Sans, sans-serif">
          Physics (042)
        </text>
        <text x="464" y="12" textAnchor="end" fill="currentColor" fontSize="12" fontFamily="JetBrains Mono, monospace">
          78%
        </text>
        <rect x="0" y="20" width="464" height="5" rx="2.5" fill="currentColor" fillOpacity="0.1" />
        <rect x="0" y="20" width="362" height="5" rx="2.5" fill="currentColor" />
      </g>

      {/* Chemistry */}
      <g transform="translate(0, 62)">
        <text x="0" y="12" fill="currentColor" fontSize="12" fontWeight="500" fontFamily="Public Sans, sans-serif">
          Chemistry (043)
        </text>
        <text x="464" y="12" textAnchor="end" fill="currentColor" fontSize="12" fontFamily="JetBrains Mono, monospace">
          64%
        </text>
        <rect x="0" y="20" width="464" height="5" rx="2.5" fill="currentColor" fillOpacity="0.1" />
        <rect x="0" y="20" width="297" height="5" rx="2.5" fill="currentColor" fillOpacity="0.78" />
      </g>

      {/* Mathematics */}
      <g transform="translate(0, 104)">
        <text x="0" y="12" fill="currentColor" fontSize="12" fontWeight="500" fontFamily="Public Sans, sans-serif">
          Mathematics (041)
        </text>
        <text x="464" y="12" textAnchor="end" fill="currentColor" fontSize="12" fontFamily="JetBrains Mono, monospace">
          86%
        </text>
        <rect x="0" y="20" width="464" height="5" rx="2.5" fill="currentColor" fillOpacity="0.1" />
        <rect x="0" y="20" width="399" height="5" rx="2.5" fill="currentColor" fillOpacity="0.9" />
      </g>
    </g>

    {/* Bottom timeline axis */}
    <g transform="translate(48, 336)">
      <line x1="0" y1="8" x2="464" y2="8" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1" />
      <circle cx="0" cy="8" r="4" fill="currentColor" />
      <circle cx="154" cy="8" r="4" fill="currentColor" />
      <circle cx="308" cy="8" r="4" stroke="currentColor" strokeWidth="1.5" className="fill-white dark:fill-[#121214]" />
      <circle cx="464" cy="8" r="4" stroke="currentColor" strokeWidth="1.5" className="fill-white dark:fill-[#121214]" />
      <text x="0" y="24" fill="currentColor" fillOpacity="0.5" fontSize="10" fontFamily="Public Sans, sans-serif">
        Practicals
      </text>
      <text x="154" y="24" textAnchor="middle" fill="currentColor" fillOpacity="0.5" fontSize="10" fontFamily="Public Sans, sans-serif">
        Pre-Boards
      </text>
      <text x="308" y="24" textAnchor="middle" fill="currentColor" fillOpacity="0.5" fontSize="10" fontFamily="Public Sans, sans-serif">
        Revision
      </text>
      <text x="464" y="24" textAnchor="end" fill="currentColor" fillOpacity="0.5" fontSize="10" fontFamily="Public Sans, sans-serif">
        Boards
      </text>
    </g>
  </svg>
);

export const LandingPage: React.FC<LandingPageProps> = ({ navigate }) => {
  const { enterDemoMode, mode } = useBoardMate();

  const handleDemo = () => {
    enterDemoMode();
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#0A0A0A] text-[#0A0A0A] dark:text-[#FAFAFA]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-[#0A0A0A]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-[#0A0A0A] dark:text-white whitespace-nowrap shrink-0"
          >
            BoardMate
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-neutral-600 dark:text-neutral-400">
            <a href="#workflow" className="hover:text-[#0A0A0A] dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Workflow
            </a>
            <a href="#planner" className="hover:text-[#0A0A0A] dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Study Planner
            </a>
            <a href="#boards" className="hover:text-[#0A0A0A] dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Boards
            </a>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="hover:text-[#0A0A0A] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          </nav>

          <div className="shrink-0">
            <Button
              onClick={() =>
                navigate(mode === 'authenticated' || mode === 'demo' ? '/dashboard' : '/register')
              }
            >
              {mode === 'authenticated' || mode === 'demo' ? 'Open Workspace' : 'Get Started'}
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Split */}
      <section id="top" className="mx-auto max-w-6xl px-6 pt-14 pb-16 lg:pt-20 lg:pb-20">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              CBSE · ICSE · ISC · State Boards · Classes 10 &amp; 12
            </p>
            <h1 className="mt-4 font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#0A0A0A] dark:text-white leading-[1.08] [text-wrap:balance]">
              Plan Smart. Prepare Better. Score Higher.
            </h1>
            <p className="mt-5 text-base leading-relaxed text-neutral-600 dark:text-neutral-400 max-w-xl">
              Track every board examination with live second-by-second countdowns, organize syllabus chapters by difficulty and priority, and follow a deterministic daily study schedule built around your actual deadlines.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button size="lg" onClick={() => navigate('/register')}>
                Start Preparing Free
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button size="lg" variant="secondary" onClick={handleDemo}>
                Explore Live Demo
              </Button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-neutral-500 dark:text-neutral-400">
              <span>Deterministic rule-based planner</span>
              <span aria-hidden="true">·</span>
              <span>Cloud sync + offline cache</span>
              <span aria-hidden="true">·</span>
              <span>ICS calendar export</span>
            </div>
          </div>

          <div className="lg:col-span-6 flex">
            <div className="w-full overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121214] text-[#0A0A0A] dark:text-[#FAFAFA] min-h-[340px]">
              <BoardMateSchematicSvg />
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Metric Strip */}
        <div className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-[#121214] divide-y sm:divide-y-0 sm:divide-x divide-neutral-200 dark:divide-neutral-800">
          {[
            {
              value: '100% Deterministic',
              label: 'Rule-based daily planner & readiness formula with zero external AI dependency',
            },
            {
              value: '45 / 20 / 20 / 15',
              label: 'Transparent readiness weightage across completion, deadlines, revision & practice',
            },
            {
              value: '5 Exam Boards',
              label: 'Editable sample schedules for CBSE, ICSE, ISC, State Boards & custom curricula',
            },
            {
              value: 'Offline-Ready',
              label: 'Persistent cloud accounts paired with local browser cache synchronization',
            },
          ].map((stat) => (
            <div key={stat.value} className="p-5">
              <div className="font-mono text-sm font-semibold text-[#0A0A0A] dark:text-white tabular-nums">
                {stat.value}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Primary Student Journey */}
      <section id="workflow" className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121214] py-16">
        <div className="mx-auto max-w-6xl px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Built around the real Class 10 and 12 exam journey
            </h2>
            <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
              A direct, monochrome workspace from datasheet entry to final revision day.
            </p>
          </div>

          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {[
              {
                step: '01. Schedule & Live Countdowns',
                body: 'Add your board exams, practicals, pre-boards, and admit card dates—or start from editable CBSE, ICSE, and ISC sample presets. Every paper gets an accurate timezone-aware countdown.',
              },
              {
                step: '02. Chapter & Timeline Control',
                body: 'Break each subject into ordered chapters with difficulty, priority, estimated hours, and target dates. Overdue targets surface immediate timeline warnings.',
              },
              {
                step: '03. Daily Plan & Readiness Tracking',
                body: 'Each morning BoardMate allocates your available hours across urgent chapters and revision blocks, tracks study streaks, and calculates subject readiness transparently.',
              },
            ].map((item) => (
              <div key={item.step} className="space-y-2.5">
                <h3 className="font-display text-base font-semibold text-[#0A0A0A] dark:text-white">
                  {item.step}
                </h3>
                <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Today's Study Plan Preview */}
      <section id="planner" className="mx-auto max-w-6xl px-6 py-16">
        <div className="grid gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Wake up to a clear, achievable daily plan
            </h2>
            <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
              The scheduling engine ranks pending chapters by exam proximity, overdue status, priority, and difficulty, reserves dedicated revision time, and caps daily workload to your real study hours.
            </p>
            <ul className="space-y-2.5 pt-1 text-sm text-neutral-700 dark:text-neutral-300">
              {[
                'Built-in task timer with Start, Pause, Complete, Skip, and Reschedule',
                'Automatic recalculation whenever you finish a chapter',
                'Smart warnings when exams are back-to-back or syllabus pace falls behind',
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <Check className="h-4 w-4 shrink-0 text-[#0A0A0A] dark:text-white mt-0.5" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121214] p-6">
              <div className="flex items-baseline justify-between border-b border-neutral-200 dark:border-neutral-800 pb-4">
                <div>
                  <div className="font-display text-lg font-semibold">Good morning!</div>
                  <div className="text-xs text-neutral-500 dark:text-neutral-400">
                    Sample study plan preview for today
                  </div>
                </div>
                <div className="font-mono text-xs font-medium text-[#0A0A0A] dark:text-white tabular-nums">
                  Daily target: 4 hours 15 minutes
                </div>
              </div>

              <div className="mt-5 space-y-5 text-sm">
                <div>
                  <div className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">Physics</div>
                  <div className="mt-2 divide-y divide-neutral-100 dark:divide-neutral-800">
                    <div className="flex items-center justify-between py-2">
                      <span>Electrostatics revision</span>
                      <span className="font-mono text-xs text-neutral-500 tabular-nums">45 min</span>
                    </div>
                    <div className="flex items-center justify-between py-2">
                      <span>Current Electricity</span>
                      <span className="font-mono text-xs text-neutral-500 tabular-nums">90 min</span>
                    </div>
                  </div>
                </div>
                <div>
                  <div className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">Chemistry</div>
                  <div className="mt-2 flex items-center justify-between py-2 border-t border-neutral-100 dark:border-neutral-800">
                    <span>Chemical Kinetics</span>
                    <span className="font-mono text-xs text-neutral-500 tabular-nums">60 min</span>
                  </div>
                </div>
                <div>
                  <div className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">Mathematics</div>
                  <div className="mt-2 flex items-center justify-between py-2 border-t border-neutral-100 dark:border-neutral-800">
                    <span>Integration practice</span>
                    <span className="font-mono text-xs text-neutral-500 tabular-nums">60 min</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Supported Boards & CTA */}
      <section id="boards" className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121214] py-14">
        <div className="mx-auto max-w-6xl px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight">
              Ready for CBSE, ICSE, ISC, and State Board students
            </h2>
            <p className="mt-1.5 text-sm text-neutral-600 dark:text-neutral-400">
              Create your account to save schedules across devices or try the instant local demo workspace.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Button size="lg" onClick={() => navigate('/register')}>
              Create Free Account
            </Button>
            <Button size="lg" variant="secondary" onClick={handleDemo}>
              Launch Demo
            </Button>
          </div>
        </div>
      </section>

      <footer className="border-t border-neutral-200 dark:border-neutral-800 py-8">
        <div className="mx-auto max-w-6xl px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500 dark:text-neutral-400">
          <span>BoardMate · Board Examination Tracking &amp; Preparation Platform</span>
          <span>Sample presets are editable templates and not official board announcements.</span>
        </div>
      </footer>
    </div>
  );
};
