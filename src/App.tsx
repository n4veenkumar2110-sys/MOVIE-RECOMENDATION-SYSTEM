import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { useModel } from './hooks/useModel';
import { useWatchlist } from './hooks/useWatchlist';
import { useTheme } from './hooks/useTheme';
import { Navbar, type AppRoute } from './components/Navbar';
import { Footer } from './components/Footer';
import { ScrollChrome } from './components/ScrollChrome';
import { CommandPalette } from './components/CommandPalette';
import { ShortcutsModal } from './components/ShortcutsModal';
import { Toast, type ToastMessage } from './components/Toast';
import { WatchlistView } from './components/WatchlistView';
import { DiscoverPage } from './pages/DiscoverPage';
import { AboutPage } from './pages/AboutPage';
import { TestsPage } from './pages/TestsPage';
import type { Movie } from './lib/recommender.js';

const AnalyticsPage = lazy(() =>
  import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);
const EvaluationPage = lazy(() =>
  import('./pages/EvaluationPage').then((m) => ({ default: m.EvaluationPage }))
);

function normalizeRoute(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/analytics') return '/analytics';
  if (clean === '/evaluation') return '/evaluation';
  if (clean === '/about') return '/about';
  if (clean === '/watchlist') return '/watchlist';
  if (clean === '/tests') return '/tests';
  return '/';
}

function SkeletonGrid() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8" aria-label="Loading content">
      <div className="shimmer mx-auto h-12 w-72 rounded-2xl" />
      <div className="shimmer mx-auto mt-4 h-5 w-96 max-w-full rounded-full" />
      <div className="shimmer mx-auto mt-8 h-14 max-w-2xl rounded-2xl" />
      <div className="mt-10 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="shimmer aspect-[3/4] rounded-3xl" />
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const { model, collab, loading, error } = useModel();
  const { ids: watchlistIds, toggle: toggleWatchlistId, insertAt, reorder, clear: clearWatchlist, isSaved } =
    useWatchlist();
  const { theme, toggleTheme } = useTheme();

  const [route, setRoute] = useState<AppRoute>(() => normalizeRoute(window.location.pathname));
  const [pendingSeedIndex, setPendingSeedIndex] = useState<number | null>(null);
  const [surpriseCounter, setSurpriseCounter] = useState(0);
  const [commandOpen, setCommandOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const toastSeqRef = useRef(0);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = useCallback((msg: Omit<ToastMessage, 'id'>) => {
    toastSeqRef.current += 1;
    setToast({ ...msg, id: toastSeqRef.current });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    const onPopState = () => setRoute(normalizeRoute(window.location.pathname));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((nextRoute: AppRoute) => {
    try {
      if (window.location.pathname !== nextRoute) {
        window.history.pushState(null, '', nextRoute);
      }
    } catch {
      // ignore history API errors in restricted environments
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const triggerSurprise = useCallback(() => {
    if (route !== '/') navigate('/');
    setSurpriseCounter((c) => c + 1);
  }, [navigate, route]);

  const handleToggleWatchlistMovie = useCallback(
    (movie: Movie) => {
      const { added, previousIndex } = toggleWatchlistId(movie.id);
      if (added) {
        showToast({ text: `Saved "${movie.t}" to Watchlist`, tone: 'success' });
      } else {
        showToast({
          text: `Removed "${movie.t}" from Watchlist`,
          tone: 'info',
          undoLabel: 'Undo',
          onUndo: () => insertAt(movie.id, previousIndex >= 0 ? previousIndex : 0),
        });
      }
    },
    [insertAt, showToast, toggleWatchlistId]
  );

  // Global keyboard shortcuts: Ctrl/Cmd+K, /, S, W, T, ?, Esc
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((v) => !v);
        return;
      }

      if (e.key === 'Escape') {
        setCommandOpen(false);
        setShortcutsOpen(false);
        return;
      }

      const target = e.target as HTMLElement | null;
      const isEditable =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        Boolean(target?.isContentEditable);
      if (isEditable || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '/') {
        e.preventDefault();
        if (route !== '/') navigate('/');
        window.setTimeout(() => searchInputRef.current?.focus(), 60);
      } else if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
      } else if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        triggerSurprise();
      } else if (e.key.toLowerCase() === 'w') {
        e.preventDefault();
        navigate('/watchlist');
      } else if (e.key.toLowerCase() === 't') {
        e.preventDefault();
        toggleTheme();
        showToast({
          text: theme === 'dark' ? 'Switched to light theme' : 'Switched to dark theme',
          tone: 'info',
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate, route, showToast, theme, toggleTheme, triggerSurprise]);

  const handleFindSimilar = useCallback(
    (movieIndex: number) => {
      setPendingSeedIndex(movieIndex);
      navigate('/');
    },
    [navigate]
  );

  const indexedMovies = useMemo(() => {
    if (!model) return [];
    return model.movies.map((movie, index) => ({
      movie,
      index,
      lowerTitle: movie.t.toLowerCase(),
    }));
  }, [model]);

  const allGenres = useMemo(() => {
    if (!model) return [];
    const set = new Set<string>();
    for (const m of model.movies) {
      for (const g of m.g) set.add(g);
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [model]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex min-h-screen flex-col overflow-x-clip bg-[var(--cm-bg)] text-[var(--cm-text)]">
        {/* Animated aurora drifting background (CSS transforms only) */}
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
          <div className="aurora-blob-1 absolute -left-32 -top-32 h-[540px] w-[540px] rounded-full bg-[#FF4F17] blur-[140px]" />
          <div className="aurora-blob-2 absolute -right-32 top-1/4 h-[480px] w-[480px] rounded-full bg-[#00E5A3] blur-[140px]" />
          <div className="aurora-blob-3 absolute bottom-0 left-1/3 h-[440px] w-[440px] rounded-full bg-[#FFB800] blur-[150px]" />
          <div className="noise-overlay absolute inset-0" />
        </div>

        <ScrollChrome />

        <Navbar
          currentRoute={route}
          onNavigate={navigate}
          watchlistCount={watchlistIds.length}
          onOpenCommand={() => setCommandOpen(true)}
          onOpenShortcuts={() => setShortcutsOpen(true)}
          theme={theme}
          onToggleTheme={() => {
            toggleTheme();
            showToast({
              text: theme === 'dark' ? 'Switched to light theme' : 'Switched to dark theme',
              tone: 'info',
            });
          }}
        />

        <main className="flex-1">
          {loading ? (
            <SkeletonGrid />
          ) : error || !model ? (
            <div role="alert" className="mx-auto max-w-2xl px-6 py-24 text-center">
              <h1 className="font-display text-2xl font-bold text-[var(--cm-text)]">
                Could not load movie catalog
              </h1>
              <p className="mt-2 text-sm text-[var(--cm-muted)]">
                {error ? error.message : 'The movie dataset failed to initialize.'}
              </p>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={route}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              >
                {route === '/analytics' ? (
                  <Suspense fallback={<SkeletonGrid />}>
                    <AnalyticsPage movies={model.movies} />
                  </Suspense>
                ) : route === '/evaluation' ? (
                  <Suspense fallback={<SkeletonGrid />}>
                    <EvaluationPage />
                  </Suspense>
                ) : route === '/about' ? (
                  <AboutPage />
                ) : route === '/tests' ? (
                  <TestsPage model={model} collab={collab} />
                ) : route === '/watchlist' ? (
                  <WatchlistView
                    movies={model.movies}
                    savedIds={watchlistIds}
                    onRemove={handleToggleWatchlistMovie}
                    onReorder={reorder}
                    onClearAll={() => {
                      clearWatchlist();
                      showToast({ text: 'Cleared watchlist', tone: 'info' });
                    }}
                    onFindSimilar={handleFindSimilar}
                    onGoDiscover={() => navigate('/')}
                  />
                ) : (
                  <DiscoverPage
                    model={model}
                    collab={collab}
                    indexedMovies={indexedMovies}
                    allGenres={allGenres}
                    initialSeedIndex={pendingSeedIndex}
                    onClearInitialSeed={() => setPendingSeedIndex(null)}
                    surpriseCounter={surpriseCounter}
                    searchInputRef={searchInputRef}
                    isSaved={isSaved}
                    onToggleWatchlist={handleToggleWatchlistMovie}
                    onShowToast={showToast}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </main>

        <Footer onNavigate={navigate} onOpenShortcuts={() => setShortcutsOpen(true)} />

        <CommandPalette
          open={commandOpen}
          onClose={() => setCommandOpen(false)}
          indexedMovies={indexedMovies}
          onSelectMovie={handleFindSimilar}
          onNavigate={navigate}
          onSurpriseMe={triggerSurprise}
          onToggleTheme={toggleTheme}
          onOpenShortcuts={() => setShortcutsOpen(true)}
          theme={theme}
        />

        <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

        <Toast toast={toast} onDismiss={dismissToast} />
      </div>
    </MotionConfig>
  );
}
