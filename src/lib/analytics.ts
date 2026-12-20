import type { Movie } from './recommender.js';

export interface GenreCountPoint {
  genre: string;
  count: number;
}

export interface RatingBucketPoint {
  range: string;
  count: number;
}

export interface DecadeCountPoint {
  decade: string;
  count: number;
}

export interface DatasetAnalytics {
  totalMovies: number;
  uniqueGenres: number;
  averageRating: number;
  medianVotes: number;
  genreCounts: GenreCountPoint[];
  ratingHistogram: RatingBucketPoint[];
  decadeCounts: DecadeCountPoint[];
  topRated: Movie[];
}

export function computeAnalytics(movies: Movie[]): DatasetAnalytics {
  const genreMap = new Map<string, number>();
  const decadeMap = new Map<number, number>();
  const ratingBuckets = Array.from({ length: 10 }, (_, idx) => ({
    range: `${idx}–${idx + 1}`,
    count: 0,
  }));

  let ratingSum = 0;
  const votes: number[] = [];

  for (const movie of movies) {
    ratingSum += movie.r;
    votes.push(movie.v);

    for (const genre of movie.g) {
      genreMap.set(genre, (genreMap.get(genre) ?? 0) + 1);
    }

    const bucketIdx = Math.min(9, Math.max(0, Math.floor(movie.r)));
    ratingBuckets[bucketIdx].count += 1;

    if (typeof movie.y === 'number' && Number.isFinite(movie.y)) {
      const decade = Math.floor(movie.y / 10) * 10;
      decadeMap.set(decade, (decadeMap.get(decade) ?? 0) + 1);
    }
  }

  votes.sort((a, b) => a - b);
  const mid = Math.floor(votes.length / 2);
  const medianVotes =
    votes.length === 0 ? 0 : votes.length % 2 === 0 ? Math.round((votes[mid - 1] + votes[mid]) / 2) : votes[mid];

  const genreCounts = [...genreMap.entries()]
    .map(([genre, count]) => ({ genre, count }))
    .sort((a, b) => b.count - a.count);

  const decadeCounts = [...decadeMap.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([decade, count]) => ({ decade: `${decade}s`, count }));

  const topRated = movies
    .filter((m) => m.v >= 1000)
    .sort((a, b) => b.r - a.r || b.v - a.v)
    .slice(0, 10);

  return {
    totalMovies: movies.length,
    uniqueGenres: genreMap.size,
    averageRating: movies.length > 0 ? ratingSum / movies.length : 0,
    medianVotes,
    genreCounts,
    ratingHistogram: ratingBuckets,
    decadeCounts,
    topRated,
  };
}
