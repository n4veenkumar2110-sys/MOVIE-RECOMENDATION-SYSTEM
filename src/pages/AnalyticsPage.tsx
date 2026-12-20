import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Star } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { computeAnalytics } from '../lib/analytics';
import type { Movie } from '../lib/recommender.js';
import { CountUp } from '../components/CountUp';

interface AnalyticsPageProps {
  movies: Movie[];
}

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--cm-surface-solid)',
  border: '1px solid var(--cm-border)',
  borderRadius: '14px',
  color: 'var(--cm-text)',
  fontSize: '12px',
  boxShadow: '0 12px 30px rgba(0,0,0,0.28)',
};

export function AnalyticsPage({ movies }: AnalyticsPageProps) {
  const stats = useMemo(() => computeAnalytics(movies), [movies]);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-12 pt-10 sm:px-6 sm:pt-14 lg:px-8">
      <div className="border-b border-[var(--cm-border)] pb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--cm-text)] sm:text-4xl">
          Dataset <span className="text-aurora">Analytics</span>
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--cm-muted)]">
          Computed live in your browser from <span className="font-mono text-[var(--cm-text)]">movies.json</span>.
          Movies can belong to multiple genres, so genre totals exceed the unique film count.
        </p>
      </div>

      {/* Bento KPI tiles */}
      <section className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Total movies', val: stats.totalMovies, dec: 0, color: 'text-[var(--cm-text)]' },
          { label: 'Unique genres', val: stats.uniqueGenres, dec: 0, color: 'text-[#00E5A3]' },
          { label: 'Mean rating', val: stats.averageRating, dec: 2, color: 'text-[#FF4F17] dark:text-[#FFBE98]' },
          { label: 'Median votes', val: stats.medianVotes, dec: 0, color: 'text-[#FFB800]' },
        ].map((tile) => (
          <motion.div
            key={tile.label}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.28 }}
            className="glass-card rounded-3xl p-5"
          >
            <div className="text-xs font-medium text-[var(--cm-muted)]">{tile.label}</div>
            <div className={`mt-2 font-display text-3xl font-bold ${tile.color}`}>
              <CountUp value={tile.val} decimals={tile.dec} />
            </div>
          </motion.div>
        ))}
      </section>

      {/* Bento grid charts */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Movies per genre */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.32 }}
          className="glass-card rounded-3xl p-6 lg:col-span-7"
        >
          <h2 className="font-display text-xl font-bold text-[var(--cm-text)]">Movies per genre</h2>
          <p className="mt-1 text-xs text-[var(--cm-muted)]">
            Sorted frequency across all {stats.uniqueGenres} genres.
          </p>
          <div className="mt-5 h-[520px] w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={stats.genreCounts} layout="vertical" margin={{ top: 4, right: 20, bottom: 4, left: 8 }}>
                <defs>
                  <linearGradient id="cm-genre-grad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#FF4F17" />
                    <stop offset="100%" stopColor="#00E5A3" />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(161,161,181,0.12)" horizontal={false} />
                <XAxis type="number" tick={{ fill: 'var(--cm-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="genre" width={114} tick={{ fill: 'var(--cm-text)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: 'rgba(255,79,23,0.08)' }} contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar name="Movies" dataKey="count" fill="url(#cm-genre-grad)" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.section>

        {/* Top 10 highest rated movies (min 1000 votes) */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.32 }}
          className="glass-card rounded-3xl p-6 lg:col-span-5"
        >
          <h2 className="font-display text-xl font-bold text-[var(--cm-text)]">
            Top 10 highest rated movies
          </h2>
          <p className="mt-1 text-xs text-[var(--cm-muted)]">Minimum 1,000 votes.</p>
          <ol className="mt-5 divide-y divide-[var(--cm-border)]">
            {stats.topRated.map((movie, idx) => (
              <li key={movie.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="w-6 shrink-0 font-mono text-xs font-semibold text-[#FF4F17] dark:text-[#00E5A3] tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate font-medium text-[var(--cm-text)]">{movie.t}</div>
                    <div className="font-mono text-[11px] text-[var(--cm-muted)] tabular-nums">
                      {movie.y ?? '—'} · {movie.v.toLocaleString()} votes
                    </div>
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#00E5A3]/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#047857] dark:text-[#6EE7B7] tabular-nums">
                  <Star className="h-3 w-3" fill="currentColor" aria-hidden="true" />
                  {movie.r.toFixed(1)}
                </span>
              </li>
            ))}
          </ol>
        </motion.section>

        {/* Rating distribution histogram */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.32 }}
          className="glass-card rounded-3xl p-6 lg:col-span-6"
        >
          <h2 className="font-display text-xl font-bold text-[var(--cm-text)]">Rating distribution</h2>
          <p className="mt-1 text-xs text-[var(--cm-muted)]">1-point bins from 0 to 10.</p>
          <div className="mt-5 h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={stats.ratingHistogram} margin={{ top: 8, right: 8, bottom: 4, left: 0 }}>
                <defs>
                  <linearGradient id="cm-rating-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FFB800" />
                    <stop offset="100%" stopColor="#FF4F17" />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(161,161,181,0.12)" vertical={false} />
                <XAxis dataKey="range" tick={{ fill: 'var(--cm-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--cm-muted)', fontSize: 12 }} axisLine={false} tickLine={false} width={44} />
                <Tooltip cursor={{ fill: 'rgba(255,184,0,0.08)' }} contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar name="Movies" dataKey="count" fill="url(#cm-rating-grad)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.section>

        {/* Movies per decade line chart */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.32 }}
          className="glass-card rounded-3xl p-6 lg:col-span-6"
        >
          <h2 className="font-display text-xl font-bold text-[var(--cm-text)]">Movies per decade</h2>
          <p className="mt-1 text-xs text-[var(--cm-muted)]">Catalog volume by release decade.</p>
          <div className="mt-5 h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <LineChart data={stats.decadeCounts} margin={{ top: 8, right: 16, bottom: 4, left: 0 }}>
                <CartesianGrid stroke="rgba(161,161,181,0.12)" vertical={false} />
                <XAxis dataKey="decade" tick={{ fill: 'var(--cm-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--cm-muted)', fontSize: 12 }} axisLine={false} tickLine={false} width={44} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  name="Movies"
                  type="monotone"
                  dataKey="count"
                  stroke="#00E5A3"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#FF4F17', stroke: '#00E5A3', strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: '#FFB800' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.section>
      </div>
    </div>
  );
}
