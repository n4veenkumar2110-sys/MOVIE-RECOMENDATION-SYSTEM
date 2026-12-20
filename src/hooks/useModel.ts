import { useEffect, useState } from 'react';
import { buildModel, type Movie, type RecommenderModel } from '../lib/recommender.js';
import type { CollabData } from '../lib/recommenderV2.js';

let cachedModel: RecommenderModel | null = null;
let cachedCollab: CollabData | null = null;
let collabLoaded = false;

interface LoadedBundle {
  model: RecommenderModel;
  collab: CollabData | null;
}

const modelPromise: Promise<RecommenderModel> = (async () => {
  const mod = await import('../data/movies.json');
  const movies = (mod.default ?? mod) as Movie[];
  const model = buildModel(movies);
  cachedModel = model;
  return model;
})();

const collabPromise: Promise<CollabData | null> = (async () => {
  try {
    const mod = await import('../data/collab.json');
    const data = (mod.default ?? mod) as CollabData;
    if (data && Array.isArray(data.cf) && Array.isArray(data.svd) && Array.isArray(data.pop) && data.weights) {
      cachedCollab = data;
      return data;
    }
    return null;
  } catch {
    return null;
  } finally {
    collabLoaded = true;
  }
})();

const bundlePromise: Promise<LoadedBundle> = (async () => {
  const [model, collab] = await Promise.all([modelPromise, collabPromise]);
  return { model, collab };
})();

export interface UseModelResult {
  model: RecommenderModel | null;
  collab: CollabData | null;
  loading: boolean;
  error: Error | null;
}

export function useModel(): UseModelResult {
  const [model, setModel] = useState<RecommenderModel | null>(cachedModel);
  const [collab, setCollab] = useState<CollabData | null>(cachedCollab);
  const [loading, setLoading] = useState<boolean>(!(cachedModel && collabLoaded));
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (cachedModel && collabLoaded) {
      setModel(cachedModel);
      setCollab(cachedCollab);
      setLoading(false);
      return;
    }

    let cancelled = false;
    bundlePromise
      .then((bundle) => {
        if (!cancelled) {
          setModel(bundle.model);
          setCollab(bundle.collab);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err : new Error(String(err)));
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return { model, collab, loading, error };
}

