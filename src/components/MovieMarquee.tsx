import { useMemo } from 'react';
import type { Movie } from '../lib/recommender.js';
import { getPosterStyle, getTitleInitial } from '../lib/genres';
import { GenreIcon } from './GenreIcon';

interface MovieMarqueeProps {
  movies: Movie[];
  onPickMovie: (index: number) => void;
}

export function MovieMarquee({ movies, onPickMovie }: MovieMarqueeProps) {
  const { rowA, rowB } = useMemo(() => {
    const popular: Array<{ movie: Movie; index: number }> = [];
    for (let i = 0; i < movies.length; i++) {
      if (movies[i].v >= 2200) popular.push({ movie: movies[i], index: i });
    }
    popular.sort((a, b) => b.movie.r - a.movie.r || b.movie.v - a.movie.v);
    const pool = popular.slice(0, 28);
    const a = pool.filter((_, idx) => idx % 2 === 0);
    const b = pool.filter((_, idx) => idx % 2 === 1);
    return {
      rowA: [...a, ...a],
      rowB: [...b, ...b],
    };
  }, [movies]);

  if (rowA.length === 0) return null;

  const renderTile = (item: { movie: Movie; index: number }, key: string) => {
    const style = getPosterStyle(item.movie.t, item.movie.id, item.movie.g[0]);
    return (
      <button
        key={key}
        type="button"
        onClick={() => onPickMovie(item.index)}
        className="group relative mx-2 flex h-24 w-48 shrink-0 items-end justify-between overflow-hidden rounded-2xl border border-white/10 p-3 text-left transition-transform duration-200 hover:-translate-y-1 hover:border-white/30 focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
        style={{ background: style.gradient }}
      >
        <span
          aria-hidden="true"
          className="absolute right-2.5 top-2.5 text-white/40 transition-transform duration-200 group-hover:scale-110"
        >
          <GenreIcon genre={item.movie.g[0]} className="h-3.5 w-3.5" />
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-3 right-2 font-display text-6xl font-bold leading-none select-none opacity-30"
          style={{ color: style.accent }}
        >
          {getTitleInitial(item.movie.t)}
        </span>
        <div className="relative z-10 min-w-0 pr-6">
          <div className="truncate text-xs font-semibold text-white">{item.movie.t}</div>
          <div className="mt-0.5 font-mono text-[10px] text-white/75 tabular-nums">
            {item.movie.y ?? '—'} · ★ {item.movie.r.toFixed(1)}
          </div>
        </div>
      </button>
    );
  };

  return (
    <div
      className="marquee-wrapper relative mt-10 hidden overflow-hidden py-2 [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)] sm:block"
      aria-label="Popular movies marquee"
    >
      <div className="marquee-track-left mb-3">
        {rowA.map((item, idx) => renderTile(item, `a-${item.movie.id}-${idx}`))}
      </div>
      <div className="marquee-track-right">
        {rowB.map((item, idx) => renderTile(item, `b-${item.movie.id}-${idx}`))}
      </div>
    </div>
  );
}
