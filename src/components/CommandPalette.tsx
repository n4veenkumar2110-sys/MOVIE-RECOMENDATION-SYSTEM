import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  BookOpen,
  Film,
  FlaskConical,
  Heart,
  Keyboard,
  Moon,
  Search,
  Shuffle,
  Sun,
  TrendingUp,
  X,
} from 'lucide-react';
import type { IndexedMovie } from './SearchAutocomplete';
import type { AppRoute } from './Navbar';
import type { ThemeMode } from '../hooks/useTheme';

interface CommandItem {
  id: string;
  label: string;
  sublabel?: string;
  group: 'Actions' | 'Movies';
  icon: React.ReactNode;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  indexedMovies: IndexedMovie[];
  onSelectMovie: (index: number) => void;
  onNavigate: (path: AppRoute) => void;
  onSurpriseMe: () => void;
  onToggleTheme: () => void;
  onOpenShortcuts: () => void;
  theme: ThemeMode;
}

function fuzzyMatch(text: string, pattern: string): number {
  if (!pattern) return 0;
  const idx = text.indexOf(pattern);
  if (idx === 0) return 300;
  if (idx > 0) return 200 - Math.min(idx, 100);
  // simple subsequence fuzzy match
  let p = 0;
  let score = 0;
  for (let i = 0; i < text.length && p < pattern.length; i++) {
    if (text[i] === pattern[p]) {
      score += 1;
      p++;
    }
  }
  return p === pattern.length ? score : -1;
}

export function CommandPalette({
  open,
  onClose,
  indexedMovies,
  onSelectMovie,
  onNavigate,
  onSurpriseMe,
  onToggleTheme,
  onOpenShortcuts,
  theme,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const itemRefs = useRef<Array<HTMLLIElement | null>>([]);
  const listId = useId();

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      const id = window.setTimeout(() => inputRef.current?.focus(), 20);
      return () => window.clearTimeout(id);
    }
  }, [open]);

  const actions = useMemo<CommandItem[]>(
    () => [
      {
        id: 'act-surprise',
        label: 'Surprise me',
        sublabel: 'Pick a random popular movie',
        group: 'Actions',
        icon: <Shuffle className="h-4 w-4 text-[#FFB800]" />,
        run: () => {
          onSurpriseMe();
          onClose();
        },
      },
      {
        id: 'act-watchlist',
        label: 'Open Watchlist',
        sublabel: 'View saved films',
        group: 'Actions',
        icon: <Heart className="h-4 w-4 text-[#FFB800]" />,
        run: () => {
          onNavigate('/watchlist');
          onClose();
        },
      },
      {
        id: 'act-analytics',
        label: 'Go to Analytics',
        sublabel: 'Genres, ratings, decades, top 10',
        group: 'Actions',
        icon: <BarChart3 className="h-4 w-4 text-[#00E5A3]" />,
        run: () => {
          onNavigate('/analytics');
          onClose();
        },
      },
      {
        id: 'act-evaluation',
        label: 'Go to Evaluation',
        sublabel: 'Offline proxy metrics table',
        group: 'Actions',
        icon: <TrendingUp className="h-4 w-4 text-[#FF4F17]" />,
        run: () => {
          onNavigate('/evaluation');
          onClose();
        },
      },
      {
        id: 'act-about',
        label: 'Go to Methodology & About',
        sublabel: 'Pipeline and formulas',
        group: 'Actions',
        icon: <BookOpen className="h-4 w-4 text-[#00E5A3]" />,
        run: () => {
          onNavigate('/about');
          onClose();
        },
      },
      {
        id: 'act-tests',
        label: 'Run Self-Tests',
        sublabel: 'Open /tests verification page',
        group: 'Actions',
        icon: <FlaskConical className="h-4 w-4 text-emerald-400" />,
        run: () => {
          onNavigate('/tests');
          onClose();
        },
      },
      {
        id: 'act-theme',
        label: theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
        sublabel: 'Shortcut: T',
        group: 'Actions',
        icon: theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-[#FF4F17]" />,
        run: () => {
          onToggleTheme();
          onClose();
        },
      },
      {
        id: 'act-shortcuts',
        label: 'Keyboard shortcuts',
        sublabel: 'Shortcut: ?',
        group: 'Actions',
        icon: <Keyboard className="h-4 w-4 text-[#A1A1B5]" />,
        run: () => {
          onClose();
          onOpenShortcuts();
        },
      },
    ],
    [onClose, onNavigate, onOpenShortcuts, onSurpriseMe, onToggleTheme, theme]
  );

  const items = useMemo<CommandItem[]>(() => {
    const q = query.trim().toLowerCase();
    const matchedActions = q
      ? actions.filter((a) => fuzzyMatch(a.label.toLowerCase(), q) >= 0)
      : actions;

    let movieItems: CommandItem[] = [];
    if (q) {
      const scored: Array<{ entry: IndexedMovie; score: number }> = [];
      for (let i = 0; i < indexedMovies.length; i++) {
        const entry = indexedMovies[i];
        const s = fuzzyMatch(entry.lowerTitle, q);
        if (s > 0) scored.push({ entry, score: s * 10000 + entry.movie.v });
      }
      scored.sort((a, b) => b.score - a.score);
      movieItems = scored.slice(0, 7).map(({ entry }) => ({
        id: `mov-${entry.movie.id}`,
        label: entry.movie.t,
        sublabel: `${entry.movie.y ?? '—'} · ${entry.movie.g.slice(0, 2).join(', ')} · ★ ${entry.movie.r.toFixed(1)}`,
        group: 'Movies',
        icon: <Film className="h-4 w-4 text-[#FF4F17]" />,
        run: () => {
          onSelectMovie(entry.index);
          onClose();
        },
      }));
    }

    return q ? [...movieItems, ...matchedActions] : matchedActions;
  }, [actions, indexedMovies, onClose, onSelectMovie, query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    itemRefs.current[activeIdx]?.scrollIntoView({ block: 'nearest' });
  }, [activeIdx, open]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (items.length > 0) setActiveIdx((prev) => (prev + 1) % items.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (items.length > 0) setActiveIdx((prev) => (prev <= 0 ? items.length - 1 : prev - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      items[activeIdx]?.run();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]"
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
          onKeyDown={handleKeyDown}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/65 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="glass-card-strong relative z-10 w-full max-w-xl overflow-hidden rounded-3xl"
          >
            <div className="flex items-center gap-3 border-b border-[var(--cm-border)] px-5 py-4">
              <Search className="h-5 w-5 shrink-0 text-[#FF4F17]" aria-hidden="true" />
              <label htmlFor="cmd-palette-input" className="sr-only">
                Search movies or commands
              </label>
              <input
                ref={inputRef}
                id="cmd-palette-input"
                type="text"
                role="combobox"
                aria-expanded="true"
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={items[activeIdx] ? `${listId}-${items[activeIdx].id}` : undefined}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search any movie or jump to an action…"
                className="w-full bg-transparent text-base text-[var(--cm-text)] placeholder:text-[var(--cm-muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close command palette"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--cm-muted)] hover:bg-[var(--cm-surface-hover)] hover:text-[var(--cm-text)] focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[55vh] overflow-y-auto p-2">
              {items.length === 0 ? (
                <div className="px-4 py-10 text-center text-sm text-[var(--cm-muted)]">
                  No matching movies or commands for &ldquo;{query}&rdquo;.
                </div>
              ) : (
                <ul id={listId} role="listbox" aria-label="Search results and commands" className="space-y-0.5">
                  {items.map((item, idx) => {
                    const active = idx === activeIdx;
                    return (
                      <li
                        key={item.id}
                        ref={(el) => {
                          itemRefs.current[idx] = el;
                        }}
                        id={`${listId}-${item.id}`}
                        role="option"
                        aria-selected={active}
                        onMouseEnter={() => setActiveIdx(idx)}
                        onClick={item.run}
                        className={`flex cursor-pointer items-center gap-3 rounded-2xl px-4 py-3 text-sm transition-colors ${
                          active
                            ? 'bg-gradient-to-r from-[#FF4F17]/22 to-[#00E5A3]/12 text-[var(--cm-text)]'
                            : 'text-[var(--cm-text)] hover:bg-[var(--cm-surface-hover)]'
                        }`}
                      >
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--cm-surface-hover)]">
                          {item.icon}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-medium">{item.label}</div>
                          {item.sublabel && (
                            <div className="truncate text-xs text-[var(--cm-muted)]">{item.sublabel}</div>
                          )}
                        </div>
                        <span className="text-[10px] font-medium text-[var(--cm-subtle)] shrink-0">
                          {item.group}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[var(--cm-border)] px-5 py-2.5 text-[11px] text-[var(--cm-muted)]">
              <span>Use ↑↓ arrows to navigate, Enter to run</span>
              <span className="font-mono">ESC to close</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
