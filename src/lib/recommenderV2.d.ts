import type { Movie, Recommendation, RecommenderModel } from './recommender.js';

export type NeighbourEntry = [number[], number[]];

export interface HybridWeights {
  content?: number;
  cf?: number;
  svd?: number;
  q?: number;
  pop?: number;
  [key: string]: number | undefined;
}

export interface CollabData {
  version: number;
  note?: string;
  cf: NeighbourEntry[];
  svd: NeighbourEntry[];
  pop: number[];
  weights: {
    accuracy: HybridWeights;
    discovery: HybridWeights;
    [mode: string]: HybridWeights;
  };
}

export type HybridMode = 'accuracy' | 'discovery' | 'content';

export interface HybridRecommendOptions {
  disliked?: number[];
  k?: number;
  mode?: HybridMode;
  genre?: string | null;
  minVotes?: number;
  weights?: HybridWeights | null;
}

export interface HybridRecommendationParts {
  content: number;
  collab: number;
  quality: number;
}

export interface HybridRecommendation extends Recommendation {
  parts: HybridRecommendationParts;
}

export function hybridRecommend(
  model: RecommenderModel,
  collab: CollabData,
  liked: number[],
  options?: HybridRecommendOptions
): HybridRecommendation[];

export type { Movie };
