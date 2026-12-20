import { useMemo } from 'react';
import {
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import type { Movie } from '../lib/recommender.js';

interface TasteDNAProps {
  likedMovies: Movie[];
}

export function TasteDNA({ likedMovies }: TasteDNAProps) {
  const { radarData, topKeywords, maxKwCount } = useMemo(() => {
    const genreCounts = new Map<string, number>();
    const kwCounts = new Map<string, number>();

    for (const m of likedMovies) {
      for (const g of m.g) genreCounts.set(g, (genreCounts.get(g) ?? 0) + 1);
      for (const k of m.k) {
        const lower = k.toLowerCase();
        kwCounts.set(lower, (kwCounts.get(lower) ?? 0) + 1);
      }
    }

    const topG = [...genreCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([genre, count]) => ({ genre, count }));

    const topK = [...kwCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 14)
      .map(([word, count]) => ({ word, count }));

    return {
      radarData: topG,
      topKeywords: topK,
      maxKwCount: topK[0]?.count ?? 1,
    };
  }, [likedMovies]);

  if (likedMovies.length === 0 || (radarData.length === 0 && topKeywords.length === 0)) {
    return null;
  }

  return (
    <section
      aria-label="Taste DNA visualization"
      className="glass-card mt-6 grid grid-cols-1 gap-6 rounded-3xl p-5 md:grid-cols-2 md:p-6"
    >
      <div>
        <h3 className="font-display text-lg font-semibold text-[var(--cm-text)]">Taste DNA</h3>
        <p className="mt-1 text-xs text-[var(--cm-muted)]">
          Top genres across your {likedMovies.length} liked {likedMovies.length === 1 ? 'movie' : 'movies'}.
        </p>
        <div className="mt-3 h-[230px] w-full">
          {radarData.length >= 3 ? (
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="rgba(161,161,181,0.22)" />
                <PolarAngleAxis
                  dataKey="genre"
                  tick={{ fill: 'var(--cm-muted)', fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--cm-surface-solid)',
                    border: '1px solid var(--cm-border)',
                    borderRadius: '12px',
                    color: 'var(--cm-text)',
                    fontSize: '12px',
                  }}
                />
                <Radar
                  name="Count"
                  dataKey="count"
                  stroke="#00E5A3"
                  fill="#FF4F17"
                  fillOpacity={0.42}
                  strokeWidth={2}
                />
              </RadarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full flex-col justify-center gap-2">
              {radarData.map((item) => (
                <div key={item.genre} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[var(--cm-text)]">{item.genre}</span>
                    <span className="font-mono text-[#00E5A3] tabular-nums">{item.count}</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[var(--cm-border)]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#FF4F17] to-[#00E5A3]"
                      style={{ width: '100%' }}
                    />
                  </div>
                </div>
              ))}
              <p className="mt-2 text-[11px] text-[var(--cm-muted)]">
                Like movies across 3+ genres to unlock the full radar chart.
              </p>
            </div>
          )}
        </div>
      </div>

      <div>
        <h3 className="font-display text-lg font-semibold text-[var(--cm-text)]">Top keywords</h3>
        <p className="mt-1 text-xs text-[var(--cm-muted)]">
          Recurring themes shaping your TF-IDF taste vector.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {topKeywords.map((kw, idx) => {
            const weight = kw.count / maxKwCount;
            const sizeClass =
              weight > 0.75
                ? 'text-sm font-semibold px-3.5 py-1.5 bg-[#FF4F17]/22 text-[#C23100] dark:text-[#FFD4BC]'
                : weight > 0.45
                ? 'text-xs font-medium px-3 py-1 bg-[#00E5A3]/16 text-[#047857] dark:text-[#A7F3D0]'
                : 'text-[11px] px-2.5 py-1 bg-[#FFB800]/14 text-[#B45309] dark:text-[#FDE68A]';
            return (
              <span
                key={`${kw.word}-${idx}`}
                className={`inline-flex items-center gap-1 rounded-full ${sizeClass}`}
              >
                <span>{kw.word}</span>
                {kw.count > 1 && (
                  <span className="font-mono text-[10px] opacity-70 tabular-nums">×{kw.count}</span>
                )}
              </span>
            );
          })}
        </div>
      </div>
    </section>
  );
}
