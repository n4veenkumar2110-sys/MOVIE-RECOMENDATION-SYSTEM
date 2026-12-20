export type SharedEngineMode = 'smart' | 'discovery' | 'content';

export interface SharedDiscoverState {
  mode: 'single' | 'profile';
  likedIds: number[];
  dislikedIds: number[];
  k: number;
  alpha: number;
  genre: string;
  minVotes: number;
  moodId?: string;
  engine?: SharedEngineMode;
}

const HASH_PREFIX = 'cm=';

export function encodeShareHash(state: SharedDiscoverState): string {
  try {
    const engineCode =
      state.engine === 'discovery' ? 'd' : state.engine === 'content' ? 'c' : 's';
    const payload = JSON.stringify({
      m: state.mode === 'profile' ? 'p' : 's',
      l: state.likedIds.slice(0, 20),
      d: state.dislikedIds.slice(0, 20),
      k: state.k,
      a: Number(state.alpha.toFixed(2)),
      g: state.genre,
      v: state.minVotes,
      md: state.moodId || '',
      e: engineCode,
    });
    const encoded = btoa(unescape(encodeURIComponent(payload)));
    return `#${HASH_PREFIX}${encoded}`;
  } catch {
    return '';
  }
}

export function decodeShareHash(hash: string): SharedDiscoverState | null {
  try {
    const clean = hash.replace(/^#/, '');
    if (!clean.startsWith(HASH_PREFIX)) return null;
    const raw = clean.slice(HASH_PREFIX.length);
    if (!raw || raw.length > 4096) return null;
    const parsed = JSON.parse(decodeURIComponent(escape(atob(raw)))) as Record<string, unknown>;
    const toNumArr = (val: unknown) =>
      Array.isArray(val)
        ? val.filter((n): n is number => typeof n === 'number' && Number.isFinite(n)).slice(0, 20)
        : [];
    const k = typeof parsed.k === 'number' ? Math.min(20, Math.max(3, Math.round(parsed.k))) : 8;
    const alpha =
      typeof parsed.a === 'number' ? Math.min(1, Math.max(0.5, Number(parsed.a.toFixed(2)))) : 0.8;
    const minVotes =
      typeof parsed.v === 'number' ? Math.min(2000, Math.max(0, Math.round(parsed.v))) : 100;
    const engine: SharedEngineMode =
      parsed.e === 'd' ? 'discovery' : parsed.e === 'c' ? 'content' : 'smart';
    return {
      mode: parsed.m === 'p' ? 'profile' : 'single',
      likedIds: toNumArr(parsed.l),
      dislikedIds: toNumArr(parsed.d),
      k,
      alpha,
      genre: typeof parsed.g === 'string' ? parsed.g : '',
      minVotes,
      moodId: typeof parsed.md === 'string' && parsed.md ? parsed.md : undefined,
      engine,
    };
  } catch {
    return null;
  }
}
