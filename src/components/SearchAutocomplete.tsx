import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { Movie } from '../lib/recommender.js';

export interface IndexedMovie {
  movie: Movie;
  index: number;
  lowerTitle: string;
}

const TYPING_EXAMPLES = [
  'The Dark Knight',
  'Inception',
  'Spirited Away',
  'Interstellar',
  'Pulp Fiction',
  'Toy Story',
];

interface SearchAutocompleteProps {
  indexedMovies: IndexedMovie[];
  placeholder?: string;
  label: string;
  onSelectMovie: (index: number) => void;
  onSubmitNotFound: (query: string) => void;
  onQueryChange?: () => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}

export function SearchAutocomplete({
  indexedMovies,
  placeholder,
  label,
  onSelectMovie,
  onSubmitNotFound,
  onQueryChange,
  inputRef: externalRef,
}: SearchAutocompleteProps) {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [typedPlaceholder, setTypedPlaceholder] = useState('Search "The Dark Knight"…');

  const reduced = useReducedMotion();
  const localRef = useRef<HTMLInputElement | null>(null);
  const inputRef = externalRef ?? localRef;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputId = useId();
  const listboxId = useId();

  // Rotating typing placeholder when unfocused/empty
  useEffect(() => {
    if (placeholder || reduced || query) return;
    let wordIdx = 0;
    let charIdx = 0;
    let deleting = false;
    let timer = 0;

    const tick = () => {
      const word = TYPING_EXAMPLES[wordIdx];
      if (!deleting) {
        charIdx++;
        setTypedPlaceholder(`Try "${word.slice(0, charIdx)}"`);
        if (charIdx >= word.length) {
          deleting = true;
          timer = window.setTimeout(tick, 1400);
          return;
        }
        timer = window.setTimeout(tick, 68);
      } else {
        charIdx--;
        setTypedPlaceholder(charIdx > 0 ? `Try "${word.slice(0, charIdx)}"` : 'Search any movie title…');
        if (charIdx <= 0) {
          deleting = false;
          wordIdx = (wordIdx + 1) % TYPING_EXAMPLES.length;
          timer = window.setTimeout(tick, 280);
          return;
        }
        timer = window.setTimeout(tick, 36);
      }
    };

    timer = window.setTimeout(tick, 500);
    return () => window.clearTimeout(timer);
  }, [placeholder, reduced, query]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query.trim().toLowerCase());
    }, 150);
    return () => window.clearTimeout(timer);
  }, [query]);

  const matches = useMemo(() => {
    if (!debouncedQuery) return [];
    const prefix: IndexedMovie[] = [];
    const substring: IndexedMovie[] = [];

    for (let i = 0; i < indexedMovies.length; i++) {
      const entry = indexedMovies[i];
      if (entry.lowerTitle.startsWith(debouncedQuery)) {
        prefix.push(entry);
      } else if (entry.lowerTitle.includes(debouncedQuery)) {
        substring.push(entry);
      }
    }

    const byVotes = (a: IndexedMovie, b: IndexedMovie) => b.movie.v - a.movie.v;
    prefix.sort(byVotes);
    substring.sort(byVotes);
    return [...prefix, ...substring].slice(0, 8);
  }, [indexedMovies, debouncedQuery]);

  useEffect(() => {
    setActiveIndex(matches.length > 0 ? 0 : -1);
  }, [matches]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const choose = (entry: IndexedMovie) => {
    onSelectMovie(entry.index);
    setQuery('');
    setDebouncedQuery('');
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleSubmit = (trimmed: string) => {
    if (!trimmed) return;
    const needle = trimmed.toLowerCase();
    const exact = indexedMovies.find((e) => e.lowerTitle === needle);
    if (exact) {
      choose(exact);
      return;
    }

    const immediatePrefix = indexedMovies
      .filter((e) => e.lowerTitle.startsWith(needle))
      .sort((a, b) => b.movie.v - a.movie.v);
    const immediateSub = indexedMovies
      .filter((e) => !e.lowerTitle.startsWith(needle) && e.lowerTitle.includes(needle))
      .sort((a, b) => b.movie.v - a.movie.v);
    const candidates = [...immediatePrefix, ...immediateSub];

    if (candidates.length > 0) {
      choose(candidates[0]);
    } else {
      setIsOpen(false);
      onSubmitNotFound(trimmed);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) setIsOpen(true);
      if (matches.length > 0) {
        setActiveIndex((prev) => (prev + 1) % matches.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) setIsOpen(true);
      if (matches.length > 0) {
        setActiveIndex((prev) => (prev <= 0 ? matches.length - 1 : prev - 1));
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (isOpen && activeIndex >= 0 && matches[activeIndex]) {
        choose(matches[activeIndex]);
      } else {
        handleSubmit(query.trim());
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  };

  const showDropdown = isOpen && debouncedQuery.length > 0;
  const activeOptionId =
    showDropdown && activeIndex >= 0 && matches[activeIndex]
      ? `${listboxId}-opt-${matches[activeIndex].index}`
      : undefined;

  return (
    <div ref={containerRef} className="relative w-full">
      <label htmlFor={inputId} className="sr-only">
        {label}
      </label>

      <div className="group relative rounded-2xl p-[1px] bg-gradient-to-r from-[#FF4F17]/50 via-[#00E5A3]/35 to-[#FFB800]/45 shadow-[var(--cm-glow)] transition-all duration-200 focus-within:from-[#FF4F17] focus-within:via-[#00E5A3] focus-within:to-[#FFB800]">
        <div className="relative flex items-center rounded-[15px] bg-[var(--cm-surface-solid)]">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-4 h-5 w-5 text-[#FF4F17] dark:text-[#00E5A3]"
          />
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            role="combobox"
            autoComplete="off"
            aria-expanded={showDropdown}
            aria-controls={listboxId}
            aria-autocomplete="list"
            aria-activedescendant={activeOptionId}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
              onQueryChange?.();
            }}
            onFocus={() => {
              if (query.trim().length > 0) setIsOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder ?? typedPlaceholder}
            className="h-14 w-full rounded-[15px] bg-transparent pl-12 pr-28 text-base text-[var(--cm-text)] placeholder:text-[var(--cm-muted)] focus:outline-none sm:h-16"
          />
          <div className="absolute right-2 flex items-center gap-1">
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setDebouncedQuery('');
                  setIsOpen(false);
                  inputRef.current?.focus();
                }}
                aria-label="Clear search text"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[var(--cm-muted)] transition-colors hover:bg-[var(--cm-surface-hover)] hover:text-[var(--cm-text)] focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => handleSubmit(query.trim())}
              className="btn-aurora h-11 rounded-xl px-5 text-sm font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E5A3]"
            >
              Search
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showDropdown && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.99 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="glass-card-strong absolute left-0 right-0 top-[calc(100%+10px)] z-30 overflow-hidden rounded-2xl"
          >
            {matches.length > 0 ? (
              <ul id={listboxId} role="listbox" aria-label="Movie title suggestions" className="p-1.5">
                {matches.map((entry, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <li
                      key={entry.movie.id}
                      id={`${listboxId}-opt-${entry.index}`}
                      role="option"
                      aria-selected={isActive}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        choose(entry);
                      }}
                      className={`flex cursor-pointer items-center justify-between gap-4 rounded-xl px-3.5 py-2.5 text-sm transition-colors ${
                        isActive
                          ? 'bg-gradient-to-r from-[#FF4F17]/22 to-[#00E5A3]/12 text-[var(--cm-text)]'
                          : 'text-[var(--cm-text)]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium">{entry.movie.t}</div>
                        <div className="mt-0.5 flex items-center gap-2 text-xs text-[var(--cm-muted)]">
                          <span className="font-mono tabular-nums">{entry.movie.y ?? '—'}</span>
                          {entry.movie.g.length > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">{entry.movie.g.slice(0, 2).join(', ')}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <span className="font-mono text-xs text-[#00E5A3] tabular-nums shrink-0">
                        ★ {entry.movie.r.toFixed(1)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div
                id={listboxId}
                role="status"
                aria-live="polite"
                className="px-4 py-4 text-sm text-[var(--cm-muted)]"
              >
                No movies matching &ldquo;{query.trim()}&rdquo;. Press Enter to see details.
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
