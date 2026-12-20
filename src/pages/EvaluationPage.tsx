import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Info } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EVALUATION_ROWS, MOVIELENS_EVALUATION_ROWS } from '../data/evaluation';

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--cm-surface-solid)',
  border: '1px solid var(--cm-border)',
  borderRadius: '14px',
  color: 'var(--cm-text)',
  fontSize: '12px',
  boxShadow: '0 12px 30px rgba(0,0,0,0.28)',
};

const METRIC_HELP: Record<string, string> = {
  hitRate: 'Share of unseen users for whom at least one held-out liked movie appears in the top 10 recommendations.',
  ndcg: 'Normalized Discounted Cumulative Gain at 10; rewards placing held-out liked movies higher in the ranked list.',
  recall: 'Average fraction of each user’s held-out liked movies recovered in the top 10 recommendations.',
  mlCoverage: 'Percentage of the catalog that appears in at least one user’s top-10 recommendation list.',
  jaccard: 'Average genre overlap (Jaccard similarity) between each query movie and its top-10 recommendations.',
  diversity: 'Mean pairwise content dissimilarity among the top-10 recommended movies (higher = more varied).',
  coverage: 'Percentage of the total movie catalog that ever appears in at least one top-10 recommendation list.',
  rating: 'Average IMDB weighted rating (WR) of recommended films on a 0–10 scale.',
};

const movieLensChartData = MOVIELENS_EVALUATION_ROWS.map((row) => ({
  name: row.shortLabel,
  fullModel: row.model,
  'Hit rate@10': Number((row.hitRatePct / 100).toFixed(3)),
  'NDCG@10': row.ndcg,
}));

const normalizedChartData = EVALUATION_ROWS.map((row) => ({
  name: row.shortLabel,
  'Genre Jaccard@10': row.genreJaccard,
  Diversity: row.diversity,
  Coverage: Number((row.coveragePct / 100).toFixed(3)),
}));

const ratingChartData = EVALUATION_ROWS.map((row) => ({
  name: row.shortLabel,
  'Mean weighted rating': row.meanWeightedRating,
}));

function HeaderWithTooltip({
  label,
  tipKey,
  align = 'right',
}: {
  label: string;
  tipKey: keyof typeof METRIC_HELP;
  align?: 'left' | 'right';
}) {
  const [show, setShow] = useState(false);
  const thRef = useRef<HTMLTableCellElement | null>(null);

  useEffect(() => {
    if (!show) return;
    const onOutside = (e: MouseEvent) => {
      if (thRef.current && !thRef.current.contains(e.target as Node)) setShow(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [show]);

  return (
    <th ref={thRef} className={`relative px-5 py-4 ${align === 'right' ? 'text-right' : 'text-left'}`}>
      <button
        type="button"
        onMouseEnter={() => setShow(true)}
        onMouseLeave={() => setShow(false)}
        onFocus={() => setShow(true)}
        onBlur={() => setShow(false)}
        onClick={() => setShow((prev) => !prev)}
        aria-expanded={show}
        aria-describedby={show ? `tip-${tipKey}` : undefined}
        className={`inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--cm-muted)] transition-colors hover:text-[var(--cm-text)] focus-visible:outline-2 focus-visible:outline-[#00E5A3] rounded-sm ${
          align === 'right' ? 'flex-row-reverse' : ''
        }`}
      >
        <span>{label}</span>
        <Info className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
      </button>
      {show && (
        <div
          id={`tip-${tipKey}`}
          role="tooltip"
          className={`glass-card-strong absolute top-full z-30 mt-1 w-60 rounded-2xl p-3 text-left text-[11px] font-normal leading-relaxed text-[var(--cm-text)] ${
            align === 'right' ? 'right-4' : 'left-4'
          }`}
        >
          {METRIC_HELP[tipKey]}
        </div>
      )}
    </th>
  );
}

export function EvaluationPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-12 pt-10 sm:px-6 sm:pt-14 lg:px-8">
      <div className="border-b border-[var(--cm-border)] pb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--cm-text)] sm:text-4xl">
          Offline <span className="text-aurora">Evaluation</span>
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[var(--cm-muted)]">
          Comparing collaborative, content-based, and hybrid recommendation engines on real held-out
          MovieLens ratings alongside content-only proxy metrics from the TMDB 5000 catalog.
        </p>
      </div>

      {/* First section: Held-out rating evaluation (MovieLens) */}
      <section className="mt-8" aria-labelledby="movielens-eval-heading">
        <div>
          <h2
            id="movielens-eval-heading"
            className="font-display text-2xl font-bold tracking-tight text-[var(--cm-text)]"
          >
            Held-out rating evaluation (MovieLens)
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--cm-muted)]">
            This evaluation uses 610 MovieLens users, with the last 20% of each user&apos;s liked
            movies held out as the test target. Hybrid blending weights were tuned on half the
            users to avoid overfitting. Final scores below are reported on 275 unseen users to
            compare ranking accuracy and catalog coverage fairly.
          </p>
        </div>

        <div className="glass-card mt-5 overflow-hidden rounded-3xl">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--cm-border)]">
                  <th className="px-5 py-4 text-xs font-semibold text-[var(--cm-muted)]">Model</th>
                  <HeaderWithTooltip label="Hit rate@10" tipKey="hitRate" />
                  <HeaderWithTooltip label="NDCG@10" tipKey="ndcg" />
                  <HeaderWithTooltip label="Recall@10" tipKey="recall" />
                  <HeaderWithTooltip label="Coverage" tipKey="mlCoverage" />
                </tr>
              </thead>
              <tbody>
                {MOVIELENS_EVALUATION_ROWS.map((row) => {
                  const isDefault = row.model.includes('(default)');
                  const isDiscovery = row.model.includes('Discovery');
                  return (
                    <tr
                      key={row.model}
                      className={`border-b border-[var(--cm-border)] last:border-b-0 transition-colors ${
                        isDefault
                          ? 'bg-gradient-to-r from-[#FF4F17]/16 via-[#00E5A3]/8 to-transparent'
                          : isDiscovery
                            ? 'bg-[#00E5A3]/[0.05] hover:bg-[var(--cm-surface-hover)]'
                            : 'hover:bg-[var(--cm-surface-hover)]'
                      }`}
                    >
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-[var(--cm-text)]">{row.model}</span>
                          {isDefault && (
                            <span className="rounded-full bg-[#D93800] px-2.5 py-0.5 text-[10px] font-bold text-white">
                              Default
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex flex-col items-end gap-1">
                          <span className="font-mono font-semibold text-[var(--cm-text)] tabular-nums">
                            {row.hitRatePct.toFixed(1)}%
                          </span>
                          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[var(--cm-border)]">
                            <div
                              className="h-full rounded-full bg-[#FF4F17]"
                              style={{ width: `${(row.hitRatePct / 50) * 100}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex flex-col items-end gap-1">
                          <span className="font-mono text-[var(--cm-text)] tabular-nums">
                            {row.ndcg.toFixed(3)}
                          </span>
                          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[var(--cm-border)]">
                            <div
                              className="h-full rounded-full bg-[#00E5A3]"
                              style={{ width: `${(row.ndcg / 0.15) * 100}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex flex-col items-end gap-1">
                          <span className="font-mono text-[var(--cm-text)] tabular-nums">
                            {row.recall.toFixed(3)}
                          </span>
                          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[var(--cm-border)]">
                            <div
                              className="h-full rounded-full bg-[#FFB800]"
                              style={{ width: `${(row.recall / 0.12) * 100}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex flex-col items-end gap-1">
                          <span className="font-mono text-[var(--cm-text)] tabular-nums">
                            {row.coveragePct.toFixed(1)}%
                          </span>
                          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[var(--cm-border)]">
                            <div
                              className="h-full rounded-full bg-emerald-400"
                              style={{ width: `${(row.coveragePct / 20) * 100}%` }}
                            />
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <p className="glass-card mt-5 rounded-2xl border-[#00E5A3]/35 bg-[#00E5A3]/8 px-5 py-3.5 text-sm font-medium text-[var(--cm-text)]">
          Accuracy mode lifts the hit rate but concentrates recommendations on popular films;
          Discovery mode trades some accuracy for variety. Only 2,285 movies have collaborative data;
          others fall back to content and quality.
        </p>

        <motion.section
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.3 }}
          className="glass-card mt-6 rounded-3xl p-6"
        >
          <h3 className="font-display text-xl font-bold text-[var(--cm-text)]">
            Hit rate@10 and NDCG@10 by model
          </h3>
          <p className="mt-1 text-xs text-[var(--cm-muted)]">
            Both metrics plotted on a shared 0–0.6 scale (Hit rate@10 shown as a proportion, e.g.,
            48.7% = 0.487).
          </p>
          <div className="mt-5 h-[340px] w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart
                data={movieLensChartData}
                margin={{ top: 8, right: 16, bottom: 24, left: 0 }}
              >
                <CartesianGrid stroke="rgba(161,161,181,0.12)" vertical={false} />
                <XAxis
                  dataKey="name"
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                  height={48}
                  tick={{ fill: 'var(--cm-text)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 0.6]}
                  tick={{ fill: 'var(--cm-muted)', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={40}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255,79,23,0.08)' }}
                  contentStyle={TOOLTIP_STYLE}
                  labelFormatter={(_label, payload) => {
                    const first = payload?.[0]?.payload as { fullModel?: string } | undefined;
                    return first?.fullModel ?? String(_label);
                  }}
                  formatter={(value, name) => [
                    name === 'Hit rate@10'
                      ? `${(Number(value) * 100).toFixed(1)}%`
                      : Number(value).toFixed(3),
                    name,
                  ]}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Bar dataKey="Hit rate@10" fill="#FF4F17" radius={[8, 8, 0, 0]} />
                <Bar dataKey="NDCG@10" fill="#00E5A3" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.section>
      </section>

      {/* Second section: Offline proxy metrics (content only) */}
      <section className="mt-12 border-t border-[var(--cm-border)] pt-10" aria-labelledby="proxy-eval-heading">
        <h2
          id="proxy-eval-heading"
          className="font-display text-2xl font-bold tracking-tight text-[var(--cm-text)]"
        >
          Offline proxy metrics (content only)
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--cm-muted)]">
          Because the TMDB 5000 dataset contains metadata and aggregate scores rather than individual
          user-rating histories, classic ranking metrics such as Precision@K or NDCG cannot be
          computed directly. These values are offline proxy metrics measuring genre agreement
          (Jaccard@10), intra-list diversity, catalog coverage, and average IMDB weighted rating
          across content-only variants. Together they reveal the practical trade-off between
          relevance, variety, and popularity bias without relying on synthetic user profiles.
        </p>

        {/* Modern glass data table */}
        <div className="glass-card mt-5 overflow-hidden rounded-3xl">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--cm-border)]">
                  <th className="px-5 py-4 text-xs font-semibold text-[var(--cm-muted)]">Model</th>
                  <HeaderWithTooltip label="Genre Jaccard@10" tipKey="jaccard" />
                  <HeaderWithTooltip label="Diversity" tipKey="diversity" />
                  <HeaderWithTooltip label="Coverage" tipKey="coverage" />
                  <HeaderWithTooltip label="Mean weighted rating" tipKey="rating" />
                </tr>
              </thead>
              <tbody>
                {EVALUATION_ROWS.map((row) => {
                  const isDefault = row.model.includes('(default)');
                  return (
                    <tr
                      key={row.model}
                      className={`border-b border-[var(--cm-border)] last:border-b-0 transition-colors ${
                        isDefault
                          ? 'bg-gradient-to-r from-[#FF4F17]/16 via-[#00E5A3]/8 to-transparent'
                          : 'hover:bg-[var(--cm-surface-hover)]'
                      }`}
                    >
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-[var(--cm-text)]">{row.model}</span>
                          {isDefault && (
                            <span className="rounded-full bg-[#D93800] px-2.5 py-0.5 text-[10px] font-bold text-white">
                              Default
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex flex-col items-end gap-1">
                          <span className="font-mono text-[var(--cm-text)] tabular-nums">
                            {row.genreJaccard.toFixed(3)}
                          </span>
                          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[var(--cm-border)]">
                            <div
                              className="h-full rounded-full bg-[#FF4F17]"
                              style={{ width: `${row.genreJaccard * 100}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex flex-col items-end gap-1">
                          <span className="font-mono text-[var(--cm-text)] tabular-nums">
                            {row.diversity.toFixed(3)}
                          </span>
                          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[var(--cm-border)]">
                            <div
                              className="h-full rounded-full bg-[#00E5A3]"
                              style={{ width: `${row.diversity * 100}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex flex-col items-end gap-1">
                          <span className="font-mono text-[var(--cm-text)] tabular-nums">
                            {row.coveragePct.toFixed(1)}%
                          </span>
                          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[var(--cm-border)]">
                            <div
                              className="h-full rounded-full bg-emerald-400"
                              style={{ width: `${row.coveragePct}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex flex-col items-end gap-1">
                          <span className="font-mono font-semibold text-[#B45309] dark:text-[#FFB800] tabular-nums">
                            {row.meanWeightedRating.toFixed(2)}
                          </span>
                          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[var(--cm-border)]">
                            <div
                              className="h-full rounded-full bg-[#FFB800]"
                              style={{ width: `${(row.meanWeightedRating / 10) * 100}%` }}
                            />
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Popularity bias note */}
        <p className="glass-card mt-5 rounded-2xl border-[#FFB800]/40 bg-[#FFB800]/10 px-5 py-3.5 text-sm font-medium text-[var(--cm-text)]">
          Too much weight on quality collapses coverage (popularity bias).
        </p>
      </section>

      {/* Glass chart tiles */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.3 }}
          className="glass-card rounded-3xl p-6 lg:col-span-2"
        >
          <h2 className="font-display text-xl font-bold text-[var(--cm-text)]">
            Relevance, diversity, and coverage (0–1 scale)
          </h2>
          <p className="mt-1 text-xs text-[var(--cm-muted)]">
            Coverage is shown as a proportion of the catalog (e.g., 58.8% = 0.588).
          </p>
          <div className="mt-5 h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={normalizedChartData} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
                <CartesianGrid stroke="rgba(161,161,181,0.12)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: 'var(--cm-text)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 1]} tick={{ fill: 'var(--cm-muted)', fontSize: 12 }} axisLine={false} tickLine={false} width={40} />
                <Tooltip
                  cursor={{ fill: 'rgba(255,79,23,0.08)' }}
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value, name) => [
                    name === 'Coverage' ? `${(Number(value) * 100).toFixed(1)}%` : Number(value).toFixed(3),
                    name,
                  ]}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Genre Jaccard@10" fill="#FF4F17" radius={[8, 8, 0, 0]} />
                <Bar dataKey="Diversity" fill="#00E5A3" radius={[8, 8, 0, 0]} />
                <Bar dataKey="Coverage" fill="#34D399" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.3 }}
          className="glass-card rounded-3xl p-6"
        >
          <h2 className="font-display text-xl font-bold text-[var(--cm-text)]">Mean weighted rating</h2>
          <p className="mt-1 text-xs text-[var(--cm-muted)]">Average IMDB WR (0–10 scale).</p>
          <div className="mt-5 h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={ratingChartData} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
                <defs>
                  <linearGradient id="cm-eval-wr" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FFB800" />
                    <stop offset="100%" stopColor="#FF4F17" />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(161,161,181,0.12)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: 'var(--cm-text)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 10]} tick={{ fill: 'var(--cm-muted)', fontSize: 12 }} axisLine={false} tickLine={false} width={36} />
                <Tooltip cursor={{ fill: 'rgba(255,184,0,0.08)' }} contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Mean weighted rating" fill="url(#cm-eval-wr)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.section>
      </div>
    </div>
  );
}
