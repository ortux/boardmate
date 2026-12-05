import React, { useState } from 'react';
import { Bell, Check, CheckCheck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { AppRoute, AppShell } from '../components/layout/AppShell.tsx';
import { Button, EmptyState, Surface } from '../components/ui/Primitives.tsx';
import { useBoardMate } from '../context/BoardMateContext.tsx';

interface NotificationsPageProps {
  navigate: (to: AppRoute) => void;
}

export const NotificationsPage: React.FC<NotificationsPageProps> = ({ navigate }) => {
  const {
    notifications,
    settings,
    markNotificationRead,
    markAllNotificationsRead,
    dismissNotification,
    saveSettings,
  } = useBoardMate();

  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [browserPerm, setBrowserPerm] = useState<string>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  const visible = notifications.filter((n) => (filter === 'unread' ? !n.isRead : true));
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const requestBrowserPermission = async () => {
    if (typeof Notification === 'undefined') {
      toast.error('Browser notifications are not supported in this browser.');
      return;
    }
    const perm = await Notification.requestPermission();
    setBrowserPerm(perm);
    if (perm === 'granted') {
      new Notification('BoardMate Reminders Active', {
        body: 'You will receive examination and study plan reminders here.',
      });
      toast.success('Browser notifications enabled.');
    } else {
      toast.info('Browser notification permission was not granted.');
    }
  };

  const togglePref = async (key: keyof typeof settings.reminderPreferences) => {
    const current = settings.reminderPreferences[key];
    if (typeof current !== 'boolean') return;
    await saveSettings({
      reminderPreferences: {
        ...settings.reminderPreferences,
        [key]: !current,
      },
    });
  };

  return (
    <AppShell
      route="/notifications"
      navigate={navigate}
      title="Notifications"
      actions={
        unreadCount > 0 ? (
          <Button size="sm" variant="secondary" onClick={markAllNotificationsRead}>
            <CheckCheck className="h-3.5 w-3.5" />
            Mark All Read
          </Button>
        ) : undefined
      }
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1 rounded-lg bg-neutral-100 dark:bg-neutral-900 p-1">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  filter === 'all'
                    ? 'bg-white dark:bg-[#121214] text-[#0A0A0A] dark:text-[#FAFAFA] shadow-xs'
                    : 'text-neutral-500'
                }`}
              >
                All ({notifications.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter('unread')}
                className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  filter === 'unread'
                    ? 'bg-white dark:bg-[#121214] text-[#0A0A0A] dark:text-[#FAFAFA] shadow-xs'
                    : 'text-neutral-500'
                }`}
              >
                Unread ({unreadCount})
              </button>
            </div>
          </div>

          {visible.length === 0 ? (
            <EmptyState
              title="All caught up"
              description="Exam reminders, overdue chapter alerts, incomplete study plan warnings, and milestone achievements will appear here."
            />
          ) : (
            <Surface className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {visible.map((n) => (
                <div
                  key={n.id}
                  className={`p-4 sm:px-5 flex items-start justify-between gap-4 ${
                    !n.isRead ? 'bg-neutral-50 dark:bg-neutral-900/60' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-semibold text-[#0A0A0A] dark:text-[#FAFAFA]">
                        {n.title}
                      </span>
                      {!n.isRead && (
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0A0A0A] dark:text-[#FAFAFA]">
                          Unread
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-300">{n.message}</p>
                    <div className="mt-1.5 text-[11px] text-neutral-400 font-mono tabular-nums">
                      {n.type.replace(/_/g, ' ')} · {n.createdAt.slice(0, 10)}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      size="icon"
                      variant="ghost"
                      title={n.isRead ? 'Mark unread' : 'Mark read'}
                      onClick={() => markNotificationRead(n.id, !n.isRead)}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      title="Dismiss"
                      onClick={() => dismissNotification(n.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-neutral-400 hover:text-[#0A0A0A] dark:hover:text-white" />
                    </Button>
                  </div>
                </div>
              ))}
            </Surface>
          )}
        </div>

        {/* Reminder Configuration */}
        <div className="lg:col-span-4 space-y-4">
          <Surface className="p-5 space-y-4">
            <h3 className="font-display text-sm font-semibold">Browser Push Reminders</h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Browser alerts require your explicit permission before BoardMate can send notifications.
            </p>
            <div className="text-xs font-medium">
              Permission status:{' '}
              <span className="capitalize font-semibold text-[#0A0A0A] dark:text-[#FAFAFA]">
                {browserPerm}
              </span>
            </div>
            <Button
              size="sm"
              variant="secondary"
              className="w-full"
              onClick={requestBrowserPermission}
              disabled={browserPerm === 'unsupported'}
            >
              <Bell className="h-3.5 w-3.5" />
              {browserPerm === 'granted' ? 'Send Test Notification' : 'Enable Browser Notifications'}
            </Button>
          </Surface>

          <Surface className="p-5 space-y-3">
            <h3 className="font-display text-sm font-semibold">Reminder Categories</h3>
            {(
              [
                ['examReminders', 'Examination reminders'],
                ['importantDateReminders', 'Practical & important date alerts'],
                ['chapterDeadlines', 'Overdue chapter deadline reminders'],
                ['dailyStudyReminder', 'Daily study plan reminder'],
                ['incompletePlanWarnings', 'Incomplete evening plan warnings'],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center justify-between gap-3 py-1 text-xs text-neutral-600 dark:text-neutral-300 cursor-pointer"
              >
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(settings.reminderPreferences[key])}
                  onChange={() => togglePref(key)}
                  className="h-4 w-4 rounded border-neutral-300 accent-[#0A0A0A] dark:accent-[#FAFAFA]"
                />
              </label>
            ))}
          </Surface>
        </div>
      </div>
    </AppShell>
  );
};
