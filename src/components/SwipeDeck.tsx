import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, useMotionValue, useTransform } from 'framer-motion';
import { SkipForward, Star, ThumbsDown, ThumbsUp } from 'lucide-react';
import type { Movie } from '../lib/recommender.js';
import { getPosterStyle, getTitleInitial } from '../lib/genres';
import { GenreIcon } from './GenreIcon';

interface SwipeDeckProps {
  movies: Movie[];
  likedIndices: number[];
  dislikedIndices: number[];
  onLike: (index: number) => void;
  onDislike: (index: number) => void;
}

const TARGET_SWIPES = 5;

export function SwipeDeck({
  movies,
  likedIndices,
  dislikedIndices,
  onLike,
  onDislike,
}: SwipeDeckProps) {
  const [skippedIndices, setSkippedIndices] = useState<number[]>([]);
  const [cursor, setCursor] = useState(0);

  const deck = useMemo(() => {
    const out: Array<{ movie: Movie; index: number }> = [];
    for (let i = 0; i < movies.length; i++) {
      if (movies[i].v >= 1000) out.push({ movie: movies[i], index: i });
    }
    // Sort deterministically by vote popularity with light genre interleaving
    return out.sort((a, b) => b.movie.v - a.movie.v);
  }, [movies]);

  const seenSet = useMemo(
    () => new Set([...likedIndices, ...dislikedIndices, ...skippedIndices]),
    [likedIndices, dislikedIndices, skippedIndices]
  );

  const current = useMemo(() => {
    for (let offset = 0; offset < deck.length; offset++) {
      const candidate = deck[(cursor + offset) % deck.length];
      if (!seenSet.has(candidate.index)) return candidate;
    }
    return null;
  }, [deck, cursor, seenSet]);

  const x = useMotionValue(0);
  const rotate = useTransform(x, [-220, 220], [-14, 14]);
  const likeOpacity = useTransform(x, [20, 120], [0, 1]);
  const dislikeOpacity = useTransform(x, [-120, -20], [1, 0]);

  const advance = useCallback(
    (action: 'like' | 'dislike' | 'skip') => {
      if (!current) return;
      if (action === 'like') onLike(current.index);
      else if (action === 'dislike') onDislike(current.index);
      else setSkippedIndices((prev) => [...prev, current.index]);
      setCursor((c) => c + 1);
      x.set(0);
    },
    [current, onDislike, onLike, x]
  );

  useEffect(() => {
    if (deck.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('[role="dialog"]')) return;
      const el = e.target as HTMLElement | null;
      const tag = el?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el?.isContentEditable) {
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        advance('like');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        advance('dislike');
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        advance('skip');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [advance, deck.length]);

  const totalSwiped = likedIndices.length + dislikedIndices.length;
  const remaining = Math.max(0, TARGET_SWIPES - totalSwiped);
  const progress = Math.min(100, Math.round((totalSwiped / TARGET_SWIPES) * 100));

  if (!current) {
    return (
      <div className="glass-card rounded-3xl p-8 text-center text-sm text-[var(--cm-muted)]">
        You&apos;ve rated all popular movies in this stack! Add any title via search above.
      </div>
    );
  }

  const poster = getPosterStyle(current.movie.t, current.movie.id, current.movie.g[0]);

  return (
    <div className="glass-card flex flex-col items-center rounded-3xl p-5 sm:p-6">
      {/* Accuracy progress */}
      <div className="mb-4 w-full">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="font-semibold text-[var(--cm-text)]">Swipe to build your taste</span>
          <span className="font-mono text-[#00E5A3] tabular-nums">
            {remaining > 0 ? `${remaining} more swipes for better accuracy` : 'Profile calibrated'}
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--cm-border)]">
          <motion.div
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.3 }}
            className="h-full rounded-full bg-gradient-to-r from-[#FF4F17] via-[#00E5A3] to-[#FFB800]"
          />
        </div>
      </div>

      {/* Draggable card stack */}
      <div className="relative h-[340px] w-full max-w-[300px]">
        {/* Back decorative stack card */}
        <div
          aria-hidden="true"
          className="absolute inset-x-3 bottom-0 top-3 rounded-3xl border border-[var(--cm-border)] bg-[var(--cm-surface-hover)] opacity-60"
        />

        <motion.div
          key={current.movie.id}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          style={{ x, rotate, background: poster.gradient }}
          onDragEnd={(_e, info) => {
            if (info.offset.x > 95) advance('like');
            else if (info.offset.x < -95) advance('dislike');
          }}
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
          className="relative z-10 flex h-full w-full cursor-grab flex-col justify-between overflow-hidden rounded-3xl border border-white/20 p-5 shadow-2xl active:cursor-grabbing select-none"
        >
          {/* Swipe overlays */}
          <motion.span
            style={{ opacity: likeOpacity }}
            className="pointer-events-none absolute left-4 top-4 rounded-xl border-2 border-emerald-400 bg-black/50 px-3 py-1 font-display text-sm font-bold text-emerald-300"
          >
            LIKE
          </motion.span>
          <motion.span
            style={{ opacity: dislikeOpacity }}
            className="pointer-events-none absolute right-4 top-4 rounded-xl border-2 border-rose-400 bg-black/50 px-3 py-1 font-display text-sm font-bold text-rose-300"
          >
            NOPE
          </motion.span>

          <div className="flex items-center justify-between">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-black/35 text-white backdrop-blur-md">
              <GenreIcon genre={current.movie.g[0]} className="h-4 w-4" />
            </span>
            <span className="rounded-full bg-black/40 px-2.5 py-1 font-mono text-xs text-white backdrop-blur-md tabular-nums">
              {current.movie.y ?? '—'}
            </span>
          </div>

          <div className="my-auto text-center">
            <div
              aria-hidden="true"
              className="font-display text-7xl font-bold leading-none"
              style={{ color: poster.accent, opacity: 0.9 }}
            >
              {getTitleInitial(current.movie.t)}
            </div>
          </div>

          <div>
            <h3 className="font-display text-xl font-bold leading-tight text-white">
              {current.movie.t}
            </h3>
            <div className="mt-1.5 flex items-center gap-2 text-xs text-white/85">
              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                <Star className="h-3.5 w-3.5 text-[#00E5A3]" fill="currentColor" aria-hidden="true" />
                {current.movie.r.toFixed(1)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{current.movie.g.slice(0, 2).join(', ')}</span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* On-screen buttons */}
      <div className="mt-5 flex items-center gap-3">
        <button
          type="button"
          onClick={() => advance('dislike')}
          aria-label="Dislike movie (Left arrow)"
          className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-rose-500/50 bg-rose-500/15 text-rose-400 transition-transform hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
        >
          <ThumbsDown className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => advance('skip')}
          aria-label="Skip movie (Up arrow)"
          className="inline-flex h-11 items-center gap-1.5 rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface-hover)] px-4 text-xs font-semibold text-[var(--cm-text)] transition-transform hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
        >
          <SkipForward className="h-4 w-4" />
          Skip
        </button>
        <button
          type="button"
          onClick={() => advance('like')}
          aria-label="Like movie (Right arrow)"
          className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-emerald-500/50 bg-emerald-500/15 text-emerald-400 transition-transform hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
        >
          <ThumbsUp className="h-5 w-5" />
        </button>
      </div>
      <p className="mt-2.5 text-[11px] text-[var(--cm-muted)]">
        Drag card or press ← Dislike · ↑ Skip · → Like
      </p>
    </div>
  );
}
