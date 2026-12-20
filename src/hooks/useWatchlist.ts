import { useCallback, useRef, useState } from 'react';
import { readWatchlist, writeWatchlist } from '../lib/watchlist';

export function useWatchlist() {
  const [ids, setIds] = useState<number[]>(() => readWatchlist());
  const idsRef = useRef<number[]>(ids);

  const commit = useCallback((next: number[]) => {
    idsRef.current = next;
    setIds(next);
    writeWatchlist(next);
  }, []);

  const toggle = useCallback(
    (movieId: number): { added: boolean; previousIndex: number } => {
      const current = idsRef.current;
      const previousIndex = current.indexOf(movieId);
      const added = previousIndex < 0;
      const next = added
        ? [movieId, ...current]
        : current.filter((id) => id !== movieId);
      commit(next);
      return { added, previousIndex };
    },
    [commit]
  );

  const insertAt = useCallback(
    (movieId: number, index: number) => {
      const current = idsRef.current;
      if (current.includes(movieId)) return;
      const next = [...current];
      const clamped = Math.max(0, Math.min(next.length, index));
      next.splice(clamped, 0, movieId);
      commit(next);
    },
    [commit]
  );

  const reorder = useCallback(
    (fromIndex: number, toIndex: number) => {
      const current = idsRef.current;
      if (
        fromIndex === toIndex ||
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= current.length ||
        toIndex >= current.length
      ) {
        return;
      }
      const next = [...current];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      commit(next);
    },
    [commit]
  );

  const clear = useCallback(() => {
    commit([]);
  }, [commit]);

  const isSaved = useCallback((movieId: number) => ids.includes(movieId), [ids]);

  return { ids, toggle, insertAt, reorder, clear, isSaved };
}
