export interface Movie {
  id: number;
  t: string;
  y: number | null;
  g: string[];
  k: string[];
  o: string;
  r: number;
  v: number;
}

export interface RecommenderModel {
  movies: Movie[];
  vecs: Array<Map<string, number>>;
  quality: number[];
}

export interface RecommendOptions {
  disliked?: number[];
  k?: number;
  alpha?: number;
  genre?: string | null;
  minVotes?: number;
}

export interface Recommendation extends Movie {
  index: number;
  similarity: number;
  score: number;
}

export function tokenize(text: string): string[];
export function buildModel(movies: Movie[]): RecommenderModel;
export function recommend(
  model: RecommenderModel,
  liked: number[],
  options?: RecommendOptions
): Recommendation[];
