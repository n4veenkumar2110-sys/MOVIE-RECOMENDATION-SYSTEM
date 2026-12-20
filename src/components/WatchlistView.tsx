import { useState } from 'react';
import { ArrowDown, ArrowUp, GripVertical, Heart, Star, Trash2, Wand2 } from 'lucide-react';
import { motion } from 'framer-motion';
import type { Movie } from '../lib/recommender.js';
import { getPosterStyle, getTitleInitial } from '../lib/genres';
import { GenreIcon } from './GenreIcon';
import { EmptyIllustration } from './EmptyIllustration';

interface WatchlistViewProps {
  movies: Movie[];
  savedIds: number[];
  onRemove: (movie: Movie) => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
  onClearAll: () => void;
  onFindSimilar: (movieIndex: number) => void;
  onGoDiscover: () => void;
}

export function WatchlistView({
  movies,
  savedIds,
  onRemove,
  onReorder,
  onClearAll,
  onFindSimilar,
  onGoDiscover,
}: WatchlistViewProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const savedItems = savedIds
    .map((id) => {
      const idx = movies.findIndex((m) => m.id === id);
      return idx >= 0 ? { index: idx, movie: movies[idx] } : null;
    })
    .filter((entry): entry is { index: number; movie: Movie } => entry !== null);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-12 pt-10 sm:px-6 sm:pt-14 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--cm-border)] pb-6">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--cm-text)] sm:text-4xl">
            Watchlist
          </h1>
          <p className="mt-2 text-sm text-[var(--cm-muted)]">
            Drag posters to reorder (or use arrow buttons). Saved locally with in-memory fallback.
          </p>
        </div>

        {savedItems.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface)] px-4 text-xs font-semibold text-[var(--cm-text)] transition-colors hover:border-[#FFB800]/60 hover:text-[#FFB800] focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear all ({savedItems.length})
          </button>
        )}
      </div>

      {savedItems.length === 0 ? (
        <div className="glass-card mt-10 rounded-3xl px-6 py-16 text-center">
          <EmptyIllustration variant="watchlist" />
          <h2 className="mt-4 font-display text-2xl font-bold text-[var(--cm-text)]">
            Your watchlist is empty
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[var(--cm-muted)]">
            Tap the heart on any movie poster to build your personal queue.
          </p>
          <button
            type="button"
            onClick={onGoDiscover}
            className="btn-aurora mt-6 rounded-full px-6 py-2.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
          >
            Explore movies
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
          {savedItems.map(({ movie, index }, pos) => {
            const poster = getPosterStyle(movie.t, movie.id, movie.g[0]);
            return (
              <div
                key={movie.id}
                draggable
                onDragStart={() => setDragIndex(pos)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIndex !== null && dragIndex !== pos) onReorder(dragIndex, pos);
                  setDragIndex(null);
                }}
                onDragEnd={() => setDragIndex(null)}
                className="flex"
              >
                <motion.article
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`glass-card flex w-full flex-col overflow-hidden rounded-3xl transition-opacity ${
                    dragIndex === pos ? 'opacity-50 ring-2 ring-[#FF4F17]' : ''
                  }`}
                >
                <div
                  className="relative flex aspect-[4/5] flex-col justify-between p-4"
                  style={{ background: poster.gradient }}
                >
                  <div className="flex items-start justify-between">
                    <span
                      className="inline-flex h-8 w-8 cursor-grab items-center justify-center rounded-xl bg-black/35 text-white/85 backdrop-blur-md active:cursor-grabbing"
                      title="Drag to reorder"
                    >
                      <GripVertical className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemove(movie)}
                      aria-label={`Remove ${movie.t} from watchlist`}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#FFB800]/70 bg-black/45 text-[#FFB800] backdrop-blur-md transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
                    >
                      <Heart className="h-4 w-4" fill="currentColor" />
                    </button>
                  </div>

                  <div className="my-auto text-center">
                    <span
                      aria-hidden="true"
                      className="font-display text-7xl font-bold leading-none select-none"
                      style={{ color: poster.accent, opacity: 0.9 }}
                    >
                      {getTitleInitial(movie.t)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-black/40 px-2.5 py-0.5 font-mono text-xs text-white backdrop-blur-md tabular-nums">
                      {movie.y ?? '—'}
                    </span>
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-black/35 text-white/85">
                      <GenreIcon genre={movie.g[0]} className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <h2 className="font-display text-base font-semibold text-[var(--cm-text)] line-clamp-2">
                    {movie.t}
                  </h2>
                  <div className="mt-1.5 flex items-center gap-1.5 text-xs text-[var(--cm-muted)]">
                    <Star className="h-3.5 w-3.5 text-[#00E5A3]" fill="currentColor" aria-hidden="true" />
                    <span className="font-mono text-[var(--cm-text)] tabular-nums">{movie.r.toFixed(1)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{movie.v.toLocaleString()}</span>
                  </div>

                  <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                    <button
                      type="button"
                      onClick={() => onFindSimilar(index)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF4F17] dark:text-[#00E5A3] hover:underline focus-visible:outline-2 focus-visible:outline-[#00E5A3] rounded-sm"
                    >
                      <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Find similar
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={pos === 0}
                        onClick={() => onReorder(pos, pos - 1)}
                        aria-label={`Move ${movie.t} up`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--cm-border)] text-[var(--cm-muted)] hover:text-[var(--cm-text)] disabled:opacity-30"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={pos === savedItems.length - 1}
                        onClick={() => onReorder(pos, pos + 1)}
                        aria-label={`Move ${movie.t} down`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--cm-border)] text-[var(--cm-muted)] hover:text-[var(--cm-text)] disabled:opacity-30"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
                </motion.article>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
