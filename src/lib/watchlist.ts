const STORAGE_KEY = 'cinematch:watchlist:v1';

let memoryFallback: number[] = [];

export function readWatchlist(): number[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [...memoryFallback];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [...memoryFallback];
    const ids = parsed.filter((id): id is number => typeof id === 'number' && Number.isFinite(id));
    memoryFallback = ids;
    return [...ids];
  } catch {
    return [...memoryFallback];
  }
}

export function writeWatchlist(ids: number[]): boolean {
  memoryFallback = [...ids];
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    return true;
  } catch {
    return false;
  }
}
