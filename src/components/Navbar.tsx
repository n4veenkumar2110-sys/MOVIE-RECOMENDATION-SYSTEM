import { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Compass,
  FlaskConical,
  Heart,
  Keyboard,
  Moon,
  MoreHorizontal,
  Search,
  Sun,
  TrendingUp,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { ThemeMode } from '../hooks/useTheme';

export type AppRoute = '/' | '/analytics' | '/evaluation' | '/about' | '/watchlist' | '/tests';

const NAV_LINKS: Array<{ label: string; path: AppRoute }> = [
  { label: 'Discover', path: '/' },
  { label: 'Analytics', path: '/analytics' },
  { label: 'Evaluation', path: '/evaluation' },
  { label: 'About', path: '/about' },
];

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (path: AppRoute) => void;
  watchlistCount: number;
  onOpenCommand: () => void;
  onOpenShortcuts: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export function Navbar({
  currentRoute,
  onNavigate,
  watchlistCount,
  onOpenCommand,
  onOpenShortcuts,
  theme,
  onToggleTheme,
}: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [moreOpen]);

  const handleNav = (e: React.MouseEvent<HTMLAnchorElement>, path: AppRoute) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    setMoreOpen(false);
    onNavigate(path);
  };

  return (
    <>
      {/* Desktop & top floating glass pill navbar */}
      <header className="sticky top-0 z-40 px-4 pt-3 transition-all duration-200 sm:px-6">
        <div
          className={`mx-auto flex max-w-6xl items-center justify-between gap-4 rounded-full border border-[var(--cm-border)] px-4 transition-all duration-200 sm:px-5 ${
            scrolled
              ? 'h-12 bg-[var(--cm-nav-bg)] shadow-[var(--cm-shadow)] backdrop-blur-2xl max-w-5xl'
              : 'h-14 bg-[var(--cm-nav-bg)] backdrop-blur-xl'
          }`}
        >
          {/* Brand wordmark */}
          <a
            href="/"
            onClick={(e) => handleNav(e, '/')}
            className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-[var(--cm-text)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#00E5A3] rounded-sm"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-[#D93800] via-[#FF4F17] to-[#FFB800] text-[11px] font-bold text-white shadow-sm"
            >
              C
            </span>
            <span>CineMatch</span>
          </a>

          {/* Center nav links with sliding active pill */}
          <nav aria-label="Primary" className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map((item) => {
              const active = currentRoute === item.path;
              return (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => handleNav(e, item.path)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E5A3] ${
                    active
                      ? 'text-white'
                      : 'text-[var(--cm-muted)] hover:text-[var(--cm-text)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="cm-nav-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 -z-10 rounded-full bg-gradient-to-r from-[#D93800] to-[#EA580C] shadow-[0_6px_18px_-6px_rgba(255,79,23,0.72)]"
                    />
                  )}
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenCommand}
              aria-label="Open command palette search (Control K)"
              className="hidden sm:inline-flex h-9 items-center gap-2 rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface)] px-3.5 text-xs font-medium text-[var(--cm-muted)] transition-all hover:border-[#FF4F17]/50 hover:text-[var(--cm-text)] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E5A3]"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Search</span>
              <kbd className="rounded border border-[var(--cm-border)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--cm-muted)]">
                Ctrl K
              </kbd>
            </button>

            <a
              href="/watchlist"
              onClick={(e) => handleNav(e, '/watchlist')}
              aria-current={currentRoute === '/watchlist' ? 'page' : undefined}
              className={`hidden md:inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-xs font-semibold transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E5A3] ${
                currentRoute === '/watchlist'
                  ? 'bg-gradient-to-r from-[#D93800] to-[#EA580C] text-white'
                  : 'border border-[var(--cm-border)] bg-[var(--cm-surface)] text-[var(--cm-text)] hover:border-[#FFB800]/50'
              }`}
            >
              <Heart
                className={`h-3.5 w-3.5 ${currentRoute === '/watchlist' ? 'text-white' : 'text-[#FFB800]'}`}
                fill={watchlistCount > 0 ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
              <span>Watchlist</span>
              <motion.span
                key={watchlistCount}
                initial={{ scale: 1.45 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 480, damping: 18 }}
                className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                  currentRoute === '/watchlist'
                    ? 'bg-white/25 text-white'
                    : 'bg-[#FF4F17]/20 text-[#FF4F17] dark:text-[#FFBE98]'
                }`}
              >
                {watchlistCount}
              </motion.span>
            </a>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface)] text-[var(--cm-text)] transition-all hover:border-[#FF4F17]/50 md:h-9 md:w-9 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E5A3]"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Mobile navigation"
        className="glass-card-strong fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--cm-border)] pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className="grid h-16 grid-cols-5 items-center px-1">
          <a
            href="/"
            onClick={(e) => handleNav(e, '/')}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium ${
              currentRoute === '/' ? 'text-[#FF4F17] dark:text-[#00E5A3]' : 'text-[var(--cm-muted)]'
            }`}
          >
            <Compass className="h-5 w-5" aria-hidden="true" />
            <span>Discover</span>
          </a>
          <button
            type="button"
            onClick={onOpenCommand}
            className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium text-[var(--cm-muted)]"
          >
            <Search className="h-5 w-5" aria-hidden="true" />
            <span>Search</span>
          </button>
          <a
            href="/watchlist"
            onClick={(e) => handleNav(e, '/watchlist')}
            className={`relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium ${
              currentRoute === '/watchlist' ? 'text-[#FFB800]' : 'text-[var(--cm-muted)]'
            }`}
          >
            <div className="relative">
              <Heart className="h-5 w-5" fill={watchlistCount > 0 ? 'currentColor' : 'none'} aria-hidden="true" />
              {watchlistCount > 0 && (
                <motion.span
                  key={watchlistCount}
                  initial={{ scale: 1.4 }}
                  animate={{ scale: 1 }}
                  className="absolute -right-2.5 -top-1.5 rounded-full bg-[#FFB800] px-1 font-mono text-[9px] font-bold text-[#08090B] tabular-nums"
                >
                  {watchlistCount}
                </motion.span>
              )}
            </div>
            <span>Watchlist</span>
          </a>
          <a
            href="/analytics"
            onClick={(e) => handleNav(e, '/analytics')}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium ${
              currentRoute === '/analytics' ? 'text-[#FF4F17] dark:text-[#00E5A3]' : 'text-[var(--cm-muted)]'
            }`}
          >
            <BarChart3 className="h-5 w-5" aria-hidden="true" />
            <span>Analytics</span>
          </a>
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-expanded={moreOpen}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium ${
              moreOpen || currentRoute === '/evaluation' || currentRoute === '/about' || currentRoute === '/tests'
                ? 'text-[#FF4F17] dark:text-[#FFBE98]'
                : 'text-[var(--cm-muted)]'
            }`}
          >
            <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* Mobile More bottom sheet */}
      <AnimatePresence>
        {moreOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMoreOpen(false)}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="More pages and options"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 34 }}
              className="glass-card-strong fixed bottom-0 left-0 right-0 z-50 rounded-t-3xl p-5 pb-8 md:hidden"
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[var(--cm-text)]">More</h2>
                <button
                  type="button"
                  onClick={() => setMoreOpen(false)}
                  aria-label="Close menu"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-[var(--cm-surface-hover)]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="grid gap-1.5">
                <a
                  href="/evaluation"
                  onClick={(e) => handleNav(e, '/evaluation')}
                  className="flex min-h-[48px] items-center gap-3 rounded-2xl px-4 text-sm font-medium text-[var(--cm-text)] hover:bg-[var(--cm-surface-hover)]"
                >
                  <TrendingUp className="h-4 w-4 text-[#00E5A3]" aria-hidden="true" />
                  Evaluation
                </a>
                <a
                  href="/about"
                  onClick={(e) => handleNav(e, '/about')}
                  className="flex min-h-[48px] items-center gap-3 rounded-2xl px-4 text-sm font-medium text-[var(--cm-text)] hover:bg-[var(--cm-surface-hover)]"
                >
                  <BookOpen className="h-4 w-4 text-[#FF4F17]" aria-hidden="true" />
                  Methodology &amp; About
                </a>
                <a
                  href="/tests"
                  onClick={(e) => handleNav(e, '/tests')}
                  className="flex min-h-[48px] items-center gap-3 rounded-2xl px-4 text-sm font-medium text-[var(--cm-text)] hover:bg-[var(--cm-surface-hover)]"
                >
                  <FlaskConical className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  Self-tests
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    onOpenShortcuts();
                  }}
                  className="flex min-h-[48px] items-center gap-3 rounded-2xl px-4 text-left text-sm font-medium text-[var(--cm-text)] hover:bg-[var(--cm-surface-hover)]"
                >
                  <Keyboard className="h-4 w-4 text-[#FFB800]" aria-hidden="true" />
                  Keyboard shortcuts
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
