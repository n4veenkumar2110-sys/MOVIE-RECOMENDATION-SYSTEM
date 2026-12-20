export interface EvaluationRow {
  model: string;
  shortLabel: string;
  genreJaccard: number;
  diversity: number;
  coveragePct: number;
  meanWeightedRating: number;
}

export const EVALUATION_ROWS: EvaluationRow[] = [
  {
    model: 'Bag-of-words cosine (baseline)',
    shortLabel: 'BoW baseline',
    genreJaccard: 0.801,
    diversity: 0.832,
    coveragePct: 38.7,
    meanWeightedRating: 6.13,
  },
  {
    model: 'TF-IDF cosine, content only',
    shortLabel: 'TF-IDF only',
    genreJaccard: 0.756,
    diversity: 0.839,
    coveragePct: 58.8,
    meanWeightedRating: 6.17,
  },
  {
    model: 'TF-IDF + quality, alpha 0.8 (default)',
    shortLabel: 'TF-IDF α=0.8',
    genreJaccard: 0.690,
    diversity: 0.873,
    coveragePct: 45.5,
    meanWeightedRating: 6.82,
  },
  {
    model: 'TF-IDF + quality, alpha 0.6',
    shortLabel: 'TF-IDF α=0.6',
    genreJaccard: 0.350,
    diversity: 0.964,
    coveragePct: 7.6,
    meanWeightedRating: 7.95,
  },
];

export interface MovieLensEvaluationRow {
  model: string;
  shortLabel: string;
  hitRatePct: number;
  ndcg: number;
  recall: number;
  coveragePct: number;
}

export const MOVIELENS_EVALUATION_ROWS: MovieLensEvaluationRow[] = [
  {
    model: 'Popularity only',
    shortLabel: 'Popularity',
    hitRatePct: 36.0,
    ndcg: 0.091,
    recall: 0.064,
    coveragePct: 1.5,
  },
  {
    model: 'Current engine (TF-IDF + quality)',
    shortLabel: 'Current TF-IDF',
    hitRatePct: 16.0,
    ndcg: 0.029,
    recall: 0.026,
    coveragePct: 14.7,
  },
  {
    model: 'TF-IDF content only',
    shortLabel: 'TF-IDF only',
    hitRatePct: 8.4,
    ndcg: 0.018,
    recall: 0.017,
    coveragePct: 15.0,
  },
  {
    model: 'Item-item collaborative filtering',
    shortLabel: 'Item-item CF',
    hitRatePct: 43.6,
    ndcg: 0.115,
    recall: 0.089,
    coveragePct: 4.9,
  },
  {
    model: 'SVD embeddings',
    shortLabel: 'SVD',
    hitRatePct: 38.2,
    ndcg: 0.077,
    recall: 0.063,
    coveragePct: 18.0,
  },
  {
    model: 'Hybrid, Accuracy mode (default)',
    shortLabel: 'Hybrid (Acc)',
    hitRatePct: 48.7,
    ndcg: 0.138,
    recall: 0.107,
    coveragePct: 6.6,
  },
  {
    model: 'Hybrid, Discovery mode',
    shortLabel: 'Hybrid (Disc)',
    hitRatePct: 42.9,
    ndcg: 0.111,
    recall: 0.083,
    coveragePct: 12.1,
  },
];

