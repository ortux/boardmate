import React, { useEffect, useState } from 'react';
import { getCountdownSnapshot } from '../../lib/countdown.ts';
import { Examination } from '../../types/boardmate.ts';

interface LiveCountdownProps {
  exam: Examination;
  variant?: 'hero' | 'compact';
}

export const LiveCountdown: React.FC<LiveCountdownProps> = ({ exam, variant = 'compact' }) => {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const snap = getCountdownSnapshot(exam, nowMs);

  if (snap.status === 'past') {
    return (
      <span className="font-mono text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
        {snap.label}
      </span>
    );
  }

  if (variant === 'compact') {
    return (
      <div className="flex items-baseline gap-2 font-mono text-xs tabular-nums">
        <span
          className={
            snap.status === 'today' || snap.status === 'in_progress'
              ? 'font-semibold underline underline-offset-4 text-[#0A0A0A] dark:text-white'
              : 'font-semibold text-[#0A0A0A] dark:text-[#FAFAFA]'
          }
        >
          {String(snap.days).padStart(2, '0')}d : {String(snap.hours).padStart(2, '0')}h :{' '}
          {String(snap.minutes).padStart(2, '0')}m : {String(snap.seconds).padStart(2, '0')}s
        </span>
        {!snap.hasTiming && (
          <span className="text-[11px] font-sans text-neutral-400">est. 09:00</span>
        )}
      </div>
    );
  }

  const units = [
    { label: 'Days', value: String(snap.days).padStart(2, '0') },
    { label: 'Hours', value: String(snap.hours).padStart(2, '0') },
    { label: 'Minutes', value: String(snap.minutes).padStart(2, '0') },
    { label: 'Seconds', value: String(snap.seconds).padStart(2, '0') },
  ];

  return (
    <div>
      <div className="grid grid-cols-4 gap-3 sm:gap-4">
        {units.map((u) => (
          <div
            key={u.label}
            className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-[#FAFAFA] dark:bg-[#0A0A0A] px-3 py-3 text-center"
          >
            <div className="font-mono text-2xl sm:text-3xl font-semibold tracking-tight text-[#0A0A0A] dark:text-[#FAFAFA] tabular-nums">
              {u.value}
            </div>
            <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{u.label}</div>
          </div>
        ))}
      </div>
      {snap.status === 'in_progress' && (
        <p className="mt-2 text-xs font-medium text-[#0A0A0A] dark:text-white">
          Examination currently in progress — time remaining shown above.
        </p>
      )}
      {!snap.hasTiming && (
        <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
          Start time not set; countdown uses 09:00 ({exam.timezone}). Edit exam to set exact timing.
        </p>
      )}
    </div>
  );
};
