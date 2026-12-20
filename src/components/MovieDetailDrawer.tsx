import { useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, Star, Wand2, X } from 'lucide-react';
import { recommend, type Recommendation, type RecommenderModel } from '../lib/recommender.js';
import { hybridRecommend, type CollabData } from '../lib/recommenderV2.js';
import { getPosterStyle, getTitleInitial } from '../lib/genres';
import { GenreIcon } from './GenreIcon';
import { MatchRing } from './MatchRing';

interface MovieDetailDrawerProps {
  movie: Recommendation | null;
  model: RecommenderModel;
  collab?: CollabData | null;
  saved: boolean;
  onClose: () => void;
  onToggleWatchlist: (movie: Recommendation) => void;
  onFindSimilar: (movieIndex: number) => void;
  onSelectRelated: (rec: Recommendation) => void;
}

export function MovieDetailDrawer({
  movie,
  model,
  collab = null,
  saved,
  onClose,
  onToggleWatchlist,
  onFindSimilar,
  onSelectRelated,
}: MovieDetailDrawerProps) {
  useEffect(() => {
    if (!movie) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [movie, onClose]);

  const moreLikeThis = useMemo(() => {
    if (!movie) return [];
    if (collab) {
      const results = hybridRecommend(model, collab, [movie.index], {
        k: 4,
        mode: 'accuracy',
        minVotes: 50,
      });
      const topScore = results[0]?.score ?? 0;
      return results.map((r) => ({
        ...r,
        similarity: topScore > 0 ? Math.max(0, Math.min(1, r.score / topScore)) : 0,
      }));
    }
    return recommend(model, [movie.index], { k: 4, alpha: 0.8, minVotes: 50 });
  }, [model, collab, movie]);

  const poster = movie ? getPosterStyle(movie.t, movie.id, movie.g[0]) : null;
  const quality = movie ? model.quality[movie.index] ?? 0 : 0;

  return (
    <AnimatePresence>
      {movie && poster && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={`Details for ${movie.t}`}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/65 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 36 }}
            className="glass-card-strong relative z-10 flex h-full w-full max-w-lg flex-col overflow-y-auto border-l border-[var(--cm-border)]"
          >
            {/* Header poster banner */}
            <div
              className="relative flex h-56 shrink-0 flex-col justify-between p-6"
              style={{ background: poster.gradient }}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-black/35 text-white backdrop-blur-md">
                  <GenreIcon genre={movie.g[0]} className="h-4 w-4" />
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close movie details"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-8 bottom-0 font-display text-[130px] font-bold leading-none opacity-25 select-none"
                style={{ color: poster.accent }}
              >
                {getTitleInitial(movie.t)}
              </span>

              <div className="relative z-10 flex items-end justify-between gap-4">
                <div>
                  <div className="font-mono text-xs text-white/80 tabular-nums">
                    {movie.y ?? 'Year unknown'}
                  </div>
                  <h2 className="mt-1 font-display text-2xl font-bold leading-tight text-white">
                    {movie.t}
                  </h2>
                </div>
                <MatchRing percent={Math.round(movie.similarity * 100)} size={54} />
              </div>
            </div>

            {/* Body */}
            <div className="space-y-6 p-6">
              {/* Actions */}
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onFindSimilar(movie.index);
                    onClose();
                  }}
                  className="btn-aurora inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E5A3]"
                >
                  <Wand2 className="h-4 w-4" aria-hidden="true" />
                  <span>Find similar</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleWatchlist(movie)}
                  aria-pressed={saved}
                  className={`inline-flex h-11 items-center justify-center gap-2 rounded-2xl border px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#00E5A3] ${
                    saved
                      ? 'border-[#FFB800]/70 bg-[#FFB800]/15 text-[#FFB800]'
                      : 'border-[var(--cm-border)] bg-[var(--cm-surface-hover)] text-[var(--cm-text)] hover:border-[#FFB800]/50'
                  }`}
                >
                  <Heart className="h-4 w-4" fill={saved ? 'currentColor' : 'none'} />
                  <span>{saved ? 'Saved' : 'Watchlist'}</span>
                </button>
              </div>

              {/* Stats row */}
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-2xl border border-[var(--cm-border)] bg-[var(--cm-surface-hover)] p-3 text-center">
                  <div className="text-[11px] text-[var(--cm-muted)]">Rating</div>
                  <div className="mt-1 inline-flex items-center gap-1 font-mono text-base font-semibold text-[var(--cm-text)] tabular-nums">
                    <Star className="h-4 w-4 text-[#00E5A3]" fill="currentColor" aria-hidden="true" />
                    {movie.r.toFixed(1)}
                  </div>
                </div>
                <div className="rounded-2xl border border-[var(--cm-border)] bg-[var(--cm-surface-hover)] p-3 text-center">
                  <div className="text-[11px] text-[var(--cm-muted)]">Votes</div>
                  <div className="mt-1 font-mono text-base font-semibold text-[var(--cm-text)] tabular-nums">
                    {movie.v.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-2xl border border-[var(--cm-border)] bg-[var(--cm-surface-hover)] p-3 text-center">
                  <div className="text-[11px] text-[var(--cm-muted)]">Quality</div>
                  <div className="mt-1 font-mono text-base font-semibold text-[#FF4F17] dark:text-[#FFBE98] tabular-nums">
                    {quality.toFixed(3)}
                  </div>
                </div>
              </div>

              {/* Overview */}
              <div>
                <h3 className="font-display text-sm font-semibold text-[var(--cm-text)]">Overview</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--cm-muted)]">
                  {movie.o || 'No overview available for this movie.'}
                </p>
              </div>

              {/* Genres */}
              {movie.g.length > 0 && (
                <div>
                  <h3 className="font-display text-sm font-semibold text-[var(--cm-text)]">Genres</h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {movie.g.map((g) => (
                      <span
                        key={g}
                        className="rounded-full bg-[#00E5A3]/15 px-3 py-1 text-xs font-medium text-[#047857] dark:text-[#6EE7B7]"
                      >
                        {g}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Keywords */}
              {movie.k.length > 0 && (
                <div>
                  <h3 className="font-display text-sm font-semibold text-[var(--cm-text)]">Keywords</h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {movie.k.slice(0, 16).map((k) => (
                      <span
                        key={k}
                        className="rounded-full bg-[#FFB800]/12 px-2.5 py-0.5 text-xs text-[#B45309] dark:text-[#FCD34D]"
                      >
                        {k}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* More like this */}
              {moreLikeThis.length > 0 && (
                <div>
                  <h3 className="font-display text-sm font-semibold text-[var(--cm-text)]">
                    More like this
                  </h3>
                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    {moreLikeThis.map((rel) => {
                      const rs = getPosterStyle(rel.t, rel.id, rel.g[0]);
                      return (
                        <button
                          key={rel.id}
                          type="button"
                          onClick={() => onSelectRelated(rel)}
                          className="flex items-center gap-2.5 rounded-2xl border border-[var(--cm-border)] bg-[var(--cm-surface-hover)] p-2 text-left transition-all hover:border-[#FF4F17]/50 focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
                        >
                          <span
                            className="inline-flex h-11 w-9 shrink-0 items-center justify-center rounded-lg font-display text-base font-bold"
                            style={{ background: rs.gradient, color: rs.accent }}
                          >
                            {getTitleInitial(rel.t)}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-xs font-semibold text-[var(--cm-text)]">
                              {rel.t}
                            </div>
                            <div className="font-mono text-[10px] text-[var(--cm-muted)] tabular-nums">
                              {Math.round(rel.similarity * 100)}% match
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
