import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { GitCompare, Star, X } from 'lucide-react';
import type { Recommendation, RecommenderModel } from '../lib/recommender.js';
import { getPosterStyle, getTitleInitial } from '../lib/genres';

interface ComparePanelProps {
  open: boolean;
  movies: [Recommendation, Recommendation] | null;
  model: RecommenderModel;
  onClose: () => void;
}

export function ComparePanel({ open, movies, model, onClose }: ComparePanelProps) {
  useEffect(() => {
    if (!open || !movies) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, movies, onClose]);

  if (!movies) return null;
  const [a, b] = movies;
  const sharedGenres = a.g.filter((g) => b.g.includes(g));
  const bKwSet = new Set(b.k.map((k) => k.toLowerCase()));
  const sharedKeywords = a.k.filter((k) => bKwSet.has(k.toLowerCase()));
  const qA = model.quality[a.index] ?? 0;
  const qB = model.quality[b.index] ?? 0;

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4 py-8"
          role="dialog"
          aria-modal="true"
          aria-label="Compare two movies side by side"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="glass-card-strong relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-6"
          >
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <GitCompare className="h-5 w-5 text-[#00E5A3]" aria-hidden="true" />
                <h2 className="font-display text-xl font-semibold text-[var(--cm-text)]">
                  Compare movies
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close comparison"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--cm-muted)] hover:bg-[var(--cm-surface-hover)] hover:text-[var(--cm-text)] focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {[{ m: a, q: qA }, { m: b, q: qB }].map(({ m, q }) => {
                const style = getPosterStyle(m.t, m.id, m.g[0]);
                return (
                  <div
                    key={m.id}
                    className="rounded-2xl border border-[var(--cm-border)] bg-[var(--cm-surface-hover)] p-4"
                  >
                    <div
                      className="mb-3 flex h-24 items-end justify-between rounded-xl p-3"
                      style={{ background: style.gradient }}
                    >
                      <span
                        className="font-display text-4xl font-bold leading-none"
                        style={{ color: style.accent }}
                      >
                        {getTitleInitial(m.t)}
                      </span>
                      <span className="font-mono text-xs text-white/85 tabular-nums">{m.y ?? '—'}</span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[var(--cm-text)]">{m.t}</h3>
                    <div className="mt-3 space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-[var(--cm-muted)]">Rating</span>
                        <span className="inline-flex items-center gap-1 font-mono text-[var(--cm-text)] tabular-nums">
                          <Star className="h-3.5 w-3.5 text-[#00E5A3]" fill="currentColor" aria-hidden="true" />
                          {m.r.toFixed(1)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--cm-muted)]">Votes</span>
                        <span className="font-mono text-[var(--cm-text)] tabular-nums">
                          {m.v.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--cm-muted)]">Match %</span>
                        <span className="font-mono text-[#FF4F17] dark:text-[#00E5A3] tabular-nums">
                          {Math.round(m.similarity * 100)}%
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--cm-muted)]">Quality score</span>
                        <span className="font-mono text-[var(--cm-text)] tabular-nums">
                          {q.toFixed(3)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 space-y-3 rounded-2xl border border-[var(--cm-border)] bg-[var(--cm-surface-hover)] p-4 text-xs">
              <div>
                <span className="font-semibold text-[var(--cm-text)]">Shared genres: </span>
                <span className="text-[var(--cm-muted)]">
                  {sharedGenres.length > 0 ? sharedGenres.join(', ') : 'None'}
                </span>
              </div>
              <div>
                <span className="font-semibold text-[var(--cm-text)]">Shared keywords: </span>
                <span className="text-[var(--cm-muted)]">
                  {sharedKeywords.length > 0 ? sharedKeywords.slice(0, 10).join(', ') : 'None directly shared'}
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
