import React, { useCallback, useEffect, useState } from 'react';
import { Toaster } from 'sonner';
import { AppRoute } from './components/layout/AppShell.tsx';
import { BoardMateProvider, useBoardMate } from './context/BoardMateContext.tsx';
import { AnalyticsPage } from './pages/AnalyticsPage.tsx';
import { AuthPage } from './pages/AuthPages.tsx';
import { CalendarPage } from './pages/CalendarPage.tsx';
import { ChapterManagerPage } from './pages/ChapterManagerPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { ExamDetailsPage } from './pages/ExamDetailsPage.tsx';
import { ExaminationsPage } from './pages/ExaminationsPage.tsx';
import { ImportantDatesPage } from './pages/ImportantDatesPage.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { NotificationsPage } from './pages/NotificationsPage.tsx';
import { OnboardingPage } from './pages/OnboardingPage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';
import { StudyPlanPage } from './pages/StudyPlanPage.tsx';
import { SubjectsPage } from './pages/SubjectsPage.tsx';
import { TimelinePage } from './pages/TimelinePage.tsx';

function normalizePath(pathname: string): AppRoute {
  if (!pathname || pathname === '/') return '/';
  const clean = pathname.replace(/\/+$/, '');
  const validStatic: AppRoute[] = [
    '/register',
    '/login',
    '/onboarding',
    '/dashboard',
    '/exams',
    '/important-dates',
    '/subjects',
    '/chapters',
    '/timeline',
    '/study-plan',
    '/calendar',
    '/analytics',
    '/notifications',
    '/settings',
  ];
  if (validStatic.includes(clean as AppRoute)) return clean as AppRoute;
  if (clean.startsWith('/exams/')) return clean as AppRoute;
  return '/';
}

const PUBLIC_ROUTES = new Set<string>(['/', '/login', '/register']);

const BoardMateRouter: React.FC = () => {
  const { mode, resolvedDark } = useBoardMate();
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? normalizePath(window.location.pathname) : '/'
  );
  const [chapterSubjectId, setChapterSubjectId] = useState<string | undefined>(undefined);

  const navigate = useCallback((to: AppRoute) => {
    setRoute(to);
    if (typeof window !== 'undefined' && window.location.pathname !== to) {
      window.history.pushState({}, '', to);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Redirect unauthenticated users away from protected workspace routes
  useEffect(() => {
    if (mode === 'unauthenticated' && !PUBLIC_ROUTES.has(route)) {
      navigate('/login');
    }
  }, [mode, route, navigate]);

  const renderPage = () => {
    if (mode === 'loading') {
      return (
        <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#0A0A0A] flex items-center justify-center">
          <div className="text-center space-y-2">
            <div className="font-display text-lg font-bold text-[#0A0A0A] dark:text-white">
              BoardMate
            </div>
            <div className="text-xs text-neutral-500">Loading your study workspace...</div>
          </div>
        </div>
      );
    }

    if (route === '/') return <LandingPage navigate={navigate} />;
    if (route === '/register') return <AuthPage modeType="register" navigate={navigate} />;
    if (route === '/login') return <AuthPage modeType="login" navigate={navigate} />;

    if (mode === 'unauthenticated') {
      return <AuthPage modeType="login" navigate={navigate} />;
    }

    if (route === '/onboarding') return <OnboardingPage navigate={navigate} />;
    if (route === '/dashboard') return <DashboardPage navigate={navigate} />;
    if (route === '/exams') return <ExaminationsPage navigate={navigate} />;
    if (route.startsWith('/exams/')) {
      const id = route.slice('/exams/'.length);
      return <ExamDetailsPage examId={id} navigate={navigate} />;
    }
    if (route === '/important-dates') return <ImportantDatesPage navigate={navigate} />;
    if (route === '/subjects') {
      return (
        <SubjectsPage
          navigate={navigate}
          onSelectSubjectForChapters={(sid) => setChapterSubjectId(sid)}
        />
      );
    }
    if (route === '/chapters') {
      return <ChapterManagerPage navigate={navigate} initialSubjectId={chapterSubjectId} />;
    }
    if (route === '/timeline') return <TimelinePage navigate={navigate} />;
    if (route === '/study-plan') return <StudyPlanPage navigate={navigate} />;
    if (route === '/calendar') return <CalendarPage navigate={navigate} />;
    if (route === '/analytics') return <AnalyticsPage navigate={navigate} />;
    if (route === '/notifications') return <NotificationsPage navigate={navigate} />;
    if (route === '/settings') return <SettingsPage navigate={navigate} />;

    return <DashboardPage navigate={navigate} />;
  };

  return (
    <>
      {renderPage()}
      <Toaster
        position="bottom-right"
        theme={resolvedDark ? 'dark' : 'light'}
      />
    </>
  );
};

export default function App() {
  return (
    <BoardMateProvider>
      <BoardMateRouter />
    </BoardMateProvider>
  );
}
