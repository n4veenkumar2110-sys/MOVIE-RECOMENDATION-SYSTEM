import { useId, useRef, useState } from 'react';
import {
  ChevronDown,
  GitCompare,
  Heart,
  Loader2,
  Sparkles,
  Star,
  Wand2,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { Recommendation } from '../lib/recommender.js';
import { getPosterStyle, getTitleInitial } from '../lib/genres';
import { GenreIcon } from './GenreIcon';
import { MatchRing } from './MatchRing';

export interface ExplanationData {
  sharedGenres: string[];
  sharedKeywords: string[];
  qualityScore: number;
  summarySentence: string;
}

interface MovieCardProps {
  movie: Recommendation;
  explanation: ExplanationData;
  saved: boolean;
  compared: boolean;
  layout?: 'grid' | 'list';
  onToggleWatchlist: (movie: Recommendation) => void;
  onToggleCompare: (movie: Recommendation) => void;
  onFindSimilar: (movieIndex: number) => void;
  onOpenDetails: (movie: Recommendation) => void;
  index: number;
  geminiEnabled: boolean;
  geminiBusy: boolean;
  geminiText?: string;
  geminiError?: string;
  onRequestGeminiExplain: (movie: Recommendation) => void;
}

const BURST_PARTICLES = Array.from({ length: 6 }, (_, i) => {
  const angle = (i * 60 * Math.PI) / 180;
  return { x: Math.cos(angle) * 20, y: Math.sin(angle) * 20 };
});

export function MovieCard({
  movie,
  explanation,
  saved,
  compared,
  layout = 'grid',
  onToggleWatchlist,
  onToggleCompare,
  onFindSimilar,
  onOpenDetails,
  index,
  geminiEnabled,
  geminiBusy,
  geminiText,
  geminiError,
  onRequestGeminiExplain,
}: MovieCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, sx: 50, sy: 50, active: false });
  const cardRef = useRef<HTMLElement | null>(null);
  const detailsId = useId();
  const reduced = useReducedMotion();

  const poster = getPosterStyle(movie.t, movie.id, movie.g[0]);
  const initial = getTitleInitial(movie.t);
  const matchPercent = Math.round(movie.similarity * 100);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (reduced || layout === 'list') return;
    if (window.matchMedia('(hover: none)').matches) return;
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 7,
      ry: (px - 0.5) * 7,
      sx: px * 100,
      sy: py * 100,
      active: true,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, sx: 50, sy: 50, active: false });
  };

  const handleHeartClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!saved) setBurstKey((k) => k + 1);
    onToggleWatchlist(movie);
  };

  if (layout === 'list') {
    return (
      <motion.article
        layout
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, delay: Math.min(index * 0.03, 0.24), ease: [0.16, 1, 0.3, 1] }}
        onClick={() => onOpenDetails(movie)}
        className="glass-card group flex cursor-pointer flex-col gap-4 rounded-2xl p-4 transition-all hover:border-[#FF4F17]/45 sm:flex-row sm:items-center"
      >
        <div
          className="relative flex h-24 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl sm:h-24 sm:w-20"
          style={{ background: poster.gradient }}
        >
          <span
            className="font-display text-4xl font-bold select-none"
            style={{ color: poster.accent }}
          >
            {initial}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-lg font-semibold text-[var(--cm-text)] truncate">
              {movie.t}
            </h3>
            <span className="font-mono text-xs text-[var(--cm-muted)] tabular-nums">
              {movie.y ?? '—'}
            </span>
          </div>
          <p className="mt-1 line-clamp-1 text-xs text-[var(--cm-muted)]">{explanation.summarySentence}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[var(--cm-muted)]">
            {movie.g.slice(0, 3).map((g) => (
              <span key={g} className="rounded-full bg-[#FF4F17]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#C23100] dark:text-[#FFBE98]">
                {g}
              </span>
            ))}
            <span className="inline-flex items-center gap-1 font-mono text-[var(--cm-text)] tabular-nums">
              <Star className="h-3.5 w-3.5 text-[#00E5A3]" fill="currentColor" aria-hidden="true" />
              {movie.r.toFixed(1)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0" onClick={(e) => e.stopPropagation()}>
          <MatchRing percent={matchPercent} size={46} />
          <button
            type="button"
            onClick={handleHeartClick}
            aria-pressed={saved}
            aria-label={saved ? `Remove ${movie.t} from watchlist` : `Save ${movie.t} to watchlist`}
            className={`inline-flex h-11 w-11 items-center justify-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-[#00E5A3] ${
              saved
                ? 'border-[#FFB800]/60 bg-[#FFB800]/15 text-[#FFB800]'
                : 'border-[var(--cm-border)] bg-[var(--cm-surface-hover)] text-[var(--cm-text)] hover:border-[#FFB800]/50'
            }`}
          >
            <Heart className="h-4 w-4" fill={saved ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            onClick={() => onToggleCompare(movie)}
            aria-pressed={compared}
            aria-label={compared ? `Remove ${movie.t} from compare` : `Compare ${movie.t}`}
            className={`inline-flex h-11 w-11 items-center justify-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-[#00E5A3] ${
              compared
                ? 'border-[#00E5A3]/70 bg-[#00E5A3]/20 text-[#047857] dark:text-[#00E5A3]'
                : 'border-[var(--cm-border)] bg-[var(--cm-surface-hover)] text-[var(--cm-text)] hover:border-[#00E5A3]/50'
            }`}
          >
            <GitCompare className="h-4 w-4" />
          </button>
        </div>
      </motion.article>
    );
  }

  return (
    <motion.article
      ref={cardRef}
      layout
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.032, 0.28), ease: [0.16, 1, 0.3, 1] }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={() => onOpenDetails(movie)}
      className="h-full"
    >
      <div
        style={{
          transform: tilt.active
            ? `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`
            : 'perspective(900px) rotateX(0deg) rotateY(0deg)',
          transition: tilt.active ? 'transform 80ms ease-out' : 'transform 280ms cubic-bezier(0.16,1,0.3,1)',
        }}
        className={`glass-card group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-3xl transition-shadow duration-200 hover:shadow-[var(--cm-glow)] ${
          compared ? 'ring-2 ring-[#00E5A3]' : ''
        }`}
      >
      {/* Moving spotlight following cursor */}
      {tilt.active && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-200"
          style={{
            background: `radial-gradient(280px circle at ${tilt.sx}% ${tilt.sy}%, rgba(255,255,255,0.12), transparent 65%)`,
          }}
        />
      )}

      {/* Poster-style vertical mesh gradient artwork */}
      <div
        className="relative flex aspect-[4/5] flex-col justify-between overflow-hidden p-3 sm:p-4"
        style={{ background: poster.gradient }}
      >
        {/* Top row: genre icon + floating quick-action bar */}
        <div className="relative z-10 flex items-start justify-between gap-1.5 sm:gap-2">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-black/30 text-white/90 backdrop-blur-md sm:h-8 sm:w-8">
            <GenreIcon genre={movie.g[0]} className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </span>

          <div
            className="flex shrink-0 items-center gap-1 sm:gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Compare toggle */}
            <button
              type="button"
              onClick={() => onToggleCompare(movie)}
              aria-pressed={compared}
              aria-label={compared ? `Remove ${movie.t} from compare` : `Compare ${movie.t}`}
              title="Compare"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition-all sm:h-9 sm:w-9 focus-visible:outline-2 focus-visible:outline-[#00E5A3] ${
                compared
                  ? 'border-[#00E5A3] bg-[#00E5A3]/30 text-white opacity-100'
                  : 'border-white/20 bg-black/35 text-white/85 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 hover:bg-black/60'
              }`}
            >
              <GitCompare className="h-3.5 w-3.5" />
            </button>

            {/* Heart button with particle burst */}
            <div className="relative">
              <button
                type="button"
                onClick={handleHeartClick}
                aria-pressed={saved}
                aria-label={saved ? `Remove ${movie.t} from watchlist` : `Save ${movie.t} to watchlist`}
                className={`inline-flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-md transition-all active:scale-90 sm:h-10 sm:w-10 focus-visible:outline-2 focus-visible:outline-[#00E5A3] ${
                  saved
                    ? 'border-[#FFB800]/80 bg-[#FFB800]/30 text-[#FFB800]'
                    : 'border-white/20 bg-black/35 text-white hover:border-[#FFB800]/70 hover:bg-black/60'
                }`}
              >
                <motion.span
                  key={saved ? 'saved' : 'unsaved'}
                  initial={{ scale: saved ? 0.65 : 1 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 520, damping: 16 }}
                >
                  <Heart className="h-4 w-4" fill={saved ? 'currentColor' : 'none'} />
                </motion.span>
              </button>

              {!reduced && burstKey > 0 && (
                <div key={burstKey} aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  {BURST_PARTICLES.map((p, i) => (
                    <motion.span
                      key={i}
                      initial={{ opacity: 1, scale: 1, x: 0, y: 0 }}
                      animate={{ opacity: 0, scale: 0.2, x: p.x, y: p.y }}
                      transition={{ duration: 0.45, ease: 'easeOut' }}
                      className="absolute h-1.5 w-1.5 rounded-full bg-[#FFB800]"
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Big stylish initial watermark on poster */}
        <div
          aria-hidden="true"
          className="pointer-events-none my-auto flex items-center justify-center"
        >
          <span
            className="font-display text-8xl font-bold leading-none select-none drop-shadow-[0_12px_28px_rgba(0,0,0,0.45)] transition-transform duration-300 group-hover:scale-105"
            style={{ color: poster.accent, opacity: 0.88 }}
          >
            {initial}
          </span>
        </div>

        {/* Bottom row: year + MatchRing */}
        <div className="relative z-10 flex items-end justify-between gap-2">
          <div className="rounded-full bg-black/40 px-2.5 py-1 font-mono text-xs font-medium text-white backdrop-blur-md tabular-nums">
            {movie.y ?? '—'}
          </div>
          <div className="rounded-full bg-black/45 p-0.5 backdrop-blur-md">
            <MatchRing percent={matchPercent} size={46} />
          </div>
        </div>

        {/* Hover quick-action bar at poster bottom */}
        <div
          className="absolute inset-x-3 bottom-3 z-20 hidden items-center justify-center gap-2 rounded-2xl border border-white/15 bg-black/70 p-1.5 backdrop-blur-xl opacity-0 translate-y-2 transition-all duration-200 sm:flex group-hover:opacity-100 group-hover:translate-y-0 focus-within:opacity-100 focus-within:translate-y-0"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => onFindSimilar(movie.index)}
            className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/10 px-2 text-xs font-medium text-white transition-colors hover:bg-[#FF4F17] focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
          >
            <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Find similar</span>
          </button>
          {geminiEnabled && (
            <button
              type="button"
              disabled={geminiBusy}
              aria-busy={geminiBusy}
              onClick={() => onRequestGeminiExplain(movie)}
              className="inline-flex h-8 items-center justify-center gap-1 rounded-xl bg-[#D93800]/90 px-2.5 text-xs font-medium text-white transition-colors hover:bg-[#FF4F17] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
            >
              {geminiBusy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>{geminiText ? 'Explained' : 'Explain'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Card body */}
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-base font-semibold leading-snug text-[var(--cm-text)] line-clamp-2">
          {movie.t}
        </h3>

        <div className="mt-2 flex items-center gap-2 text-xs text-[var(--cm-muted)]">
          <span className="inline-flex items-center gap-1 font-mono font-medium text-[var(--cm-text)] tabular-nums">
            <Star className="h-3.5 w-3.5 text-[#00E5A3]" fill="currentColor" aria-hidden="true" />
            {movie.r.toFixed(1)}
          </span>
          <span aria-hidden="true" className="opacity-40">·</span>
          <span className="font-mono tabular-nums">{movie.v.toLocaleString()} votes</span>
        </div>

        {/* Genre chips */}
        {movie.g.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {movie.g.slice(0, 2).map((genre) => (
              <span
                key={genre}
                className="rounded-full bg-[#FF4F17]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#C23100] dark:text-[#FFBE98]"
              >
                {genre}
              </span>
            ))}
          </div>
        )}

        {/* Controls row */}
        <div
          className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[var(--cm-border)] pt-3"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            aria-controls={detailsId}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl px-2 text-xs font-semibold text-[var(--cm-text)] transition-colors hover:bg-[var(--cm-surface-hover)] focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
          >
            <span>Why this?</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-150 ${expanded ? 'rotate-180' : ''}`}
            />
          </button>

          {geminiEnabled && (
            <button
              type="button"
              disabled={geminiBusy}
              aria-busy={geminiBusy}
              onClick={() => onRequestGeminiExplain(movie)}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#FF4F17]/40 bg-[#FF4F17]/12 px-2.5 text-xs font-medium text-[#C23100] dark:text-[#FFBE98] transition-colors hover:bg-[#FF4F17]/25 disabled:opacity-50 sm:hidden focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
            >
              {geminiBusy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>{geminiText ? 'Explained' : 'Explain'}</span>
            </button>
          )}
        </div>

        {/* Smart "Why this?" slide-down */}
        <AnimatePresence initial={false}>
          {expanded && (
            <motion.div
              id={detailsId}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="overflow-hidden"
            >
              <div className="mt-3 space-y-2.5 border-t border-[var(--cm-border)] pt-3 text-xs">
                <p className="leading-relaxed text-[var(--cm-muted)]">
                  {explanation.summarySentence}
                </p>

                {explanation.sharedGenres.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {explanation.sharedGenres.map((g) => (
                      <span
                        key={g}
                        className="rounded-full bg-[#00E5A3]/15 px-2 py-0.5 text-[10px] font-medium text-[#047857] dark:text-[#6EE7B7]"
                      >
                        {g}
                      </span>
                    ))}
                  </div>
                )}

                {explanation.sharedKeywords.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {explanation.sharedKeywords.slice(0, 6).map((k) => (
                      <span
                        key={k}
                        className="rounded-full bg-[#FFB800]/14 px-2 py-0.5 text-[10px] font-medium text-[#B45309] dark:text-[#FCD34D]"
                      >
                        {k}
                      </span>
                    ))}
                  </div>
                )}

                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] text-[var(--cm-muted)]">
                    <span>Quality score</span>
                    <span className="font-mono text-[var(--cm-text)] tabular-nums">
                      {explanation.qualityScore.toFixed(3)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--cm-border)]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#FF4F17] to-[#00E5A3]"
                      style={{ width: `${Math.round(explanation.qualityScore * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Optional Gemini output */}
        {geminiEnabled && (geminiText || geminiError) && (
          <div
            role="status"
            aria-live="polite"
            onClick={(e) => e.stopPropagation()}
            className={`mt-3 rounded-xl border p-3 text-xs leading-relaxed ${
              geminiError
                ? 'border-[#FFB800]/40 bg-[#FFB800]/10 text-[#B45309] dark:text-[#FDE68A]'
                : 'border-[#FF4F17]/30 bg-[#FF4F17]/10 text-[var(--cm-text)]'
            }`}
          >
            {geminiError ? geminiError : geminiText}
          </div>
        )}
      </div>
      </div>
    </motion.article>
  );
}
