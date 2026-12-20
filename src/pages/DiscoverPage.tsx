import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  GitCompare,
  Layers,
  LayoutGrid,
  List,
  RotateCcw,
  Share2,
  Shuffle,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { recommend, type Recommendation, type RecommenderModel } from '../lib/recommender.js';
import { hybridRecommend, type CollabData } from '../lib/recommenderV2.js';
import { MOOD_PRESETS, type MoodPreset } from '../lib/moods';
import { decodeShareHash, encodeShareHash } from '../lib/shareState';
import { MovieCard, type ExplanationData } from '../components/MovieCard';
import { SearchAutocomplete, type IndexedMovie } from '../components/SearchAutocomplete';
import { MovieMarquee } from '../components/MovieMarquee';
import { MovieDetailDrawer } from '../components/MovieDetailDrawer';
import { CountUp } from '../components/CountUp';
import { EmptyIllustration } from '../components/EmptyIllustration';
import { useGeminiStatus } from '../hooks/useGeminiStatus';
import type { ToastMessage } from '../components/Toast';

const SwipeDeck = lazy(() => import('../components/SwipeDeck').then((m) => ({ default: m.SwipeDeck })));
const TasteDNA = lazy(() => import('../components/TasteDNA').then((m) => ({ default: m.TasteDNA })));
const ComparePanel = lazy(() =>
  import('../components/ComparePanel').then((m) => ({ default: m.ComparePanel }))
);

type Mode = 'single' | 'profile';
type EngineMode = 'smart' | 'discovery' | 'content';
type ProfileTarget = 'liked' | 'disliked';
type SortOption = 'match' | 'rating' | 'popular' | 'newest';
type LayoutMode = 'grid' | 'list';

const ENGINE_OPTIONS: Array<{ id: EngineMode; label: string; description: string }> = [
  {
    id: 'smart',
    label: 'Smart',
    description: 'Best accuracy: blends content, MovieLens ratings, SVD, and popularity.',
  },
  {
    id: 'discovery',
    label: 'Discovery',
    description: 'More variety: trades a little hit rate for broader catalog exploration.',
  },
  {
    id: 'content',
    label: 'Content only',
    description: 'Classic TF-IDF plot, genre, and keyword similarity with alpha tuning.',
  },
];

const STARTER_TITLES = ['The Dark Knight', 'Inception', 'Spirited Away', 'Pulp Fiction', 'Interstellar'];

interface DiscoverPageProps {
  model: RecommenderModel;
  collab?: CollabData | null;
  indexedMovies: IndexedMovie[];
  allGenres: string[];
  initialSeedIndex: number | null;
  onClearInitialSeed: () => void;
  surpriseCounter: number;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  isSaved: (movieId: number) => boolean;
  onToggleWatchlist: (movie: Recommendation) => void;
  onShowToast: (msg: Omit<ToastMessage, 'id'>) => void;
}

export function DiscoverPage({
  model,
  collab = null,
  indexedMovies,
  allGenres,
  initialSeedIndex,
  onClearInitialSeed,
  surpriseCounter,
  searchInputRef,
  isSaved,
  onToggleWatchlist,
  onShowToast,
}: DiscoverPageProps) {
  const [mode, setMode] = useState<Mode>('single');
  const [engine, setEngine] = useState<EngineMode>('smart');
  const [seedIndex, setSeedIndex] = useState<number | null>(null);
  const [likedIndices, setLikedIndices] = useState<number[]>([]);
  const [dislikedIndices, setDislikedIndices] = useState<number[]>([]);
  const [profileTarget, setProfileTarget] = useState<ProfileTarget>('liked');
  const [swipeOpen, setSwipeOpen] = useState(false);

  const effectiveEngine: EngineMode = collab ? engine : 'content';

  const [count, setCount] = useState(8);
  const [alpha, setAlpha] = useState(0.8);
  const [genre, setGenre] = useState<string>('');
  const [minVotes, setMinVotes] = useState(100);
  const [activeMoodId, setActiveMoodId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('match');
  const [layout, setLayout] = useState<LayoutMode>('grid');

  const [notFoundQuery, setNotFoundQuery] = useState<string | null>(null);
  const [detailMovie, setDetailMovie] = useState<Recommendation | null>(null);
  const [compareList, setCompareList] = useState<Recommendation[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  // Optional Gemini explanation state (OFF by default)
  const { available: geminiAvailable } = useGeminiStatus();
  const [geminiEnabled, setGeminiEnabled] = useState(false);
  const [geminiCache, setGeminiCache] = useState<Record<string, string>>({});
  const [geminiErrors, setGeminiErrors] = useState<Record<string, string>>({});
  const [geminiInFlightKey, setGeminiInFlightKey] = useState<string | null>(null);

  const lastSurpriseRef = useRef(0);
  const restoredHashRef = useRef(false);

  // Restore shareable URL hash state once on mount
  useEffect(() => {
    if (restoredHashRef.current) return;
    restoredHashRef.current = true;
    const decoded = decodeShareHash(window.location.hash);
    if (!decoded) return;
    const mapIds = (ids: number[]) =>
      ids
        .map((id) => model.movies.findIndex((m) => m.id === id))
        .filter((idx) => idx >= 0);
    const lIdx = mapIds(decoded.likedIds);
    const dIdx = mapIds(decoded.dislikedIds);
    setMode(decoded.mode);
    if (decoded.mode === 'single') {
      setSeedIndex(lIdx[0] ?? null);
    } else {
      setLikedIndices(lIdx);
      setDislikedIndices(dIdx);
    }
    setCount(decoded.k);
    setAlpha(decoded.alpha);
    setGenre(allGenres.includes(decoded.genre) ? decoded.genre : '');
    setMinVotes(decoded.minVotes);
    if (decoded.moodId) setActiveMoodId(decoded.moodId);
    if (decoded.engine) setEngine(decoded.engine);
  }, [allGenres, model.movies]);

  // Handle seed passed from Watchlist / CommandPalette
  useEffect(() => {
    if (initialSeedIndex !== null && model.movies[initialSeedIndex]) {
      setMode('single');
      setSeedIndex(initialSeedIndex);
      setNotFoundQuery(null);
      onClearInitialSeed();
    }
  }, [initialSeedIndex, model.movies, onClearInitialSeed]);

  // Ensure toggle stays off if server unavailable
  useEffect(() => {
    if (!geminiAvailable) setGeminiEnabled(false);
  }, [geminiAvailable]);

  const highVoteIndices = useMemo(() => {
    const indices: number[] = [];
    model.movies.forEach((m, idx) => {
      if (m.v >= 1000) indices.push(idx);
    });
    return indices;
  }, [model.movies]);

  const handleSurpriseMe = useCallback(() => {
    if (highVoteIndices.length === 0) return;
    setNotFoundQuery(null);
    let pick = highVoteIndices[Math.floor(Math.random() * highVoteIndices.length)];
    if (highVoteIndices.length > 1 && pick === seedIndex) {
      const nextPos = (highVoteIndices.indexOf(pick) + 1) % highVoteIndices.length;
      pick = highVoteIndices[nextPos];
    }
    setMode('single');
    setSeedIndex(pick);
    onShowToast({ text: `Picked "${model.movies[pick].t}"`, tone: 'info' });
  }, [highVoteIndices, seedIndex, model.movies, onShowToast]);

  // Trigger Surprise Me from global shortcut / command palette
  useEffect(() => {
    if (surpriseCounter > lastSurpriseRef.current) {
      lastSurpriseRef.current = surpriseCounter;
      handleSurpriseMe();
    }
  }, [surpriseCounter, handleSurpriseMe]);

  const starterEntries = useMemo(() => {
    return STARTER_TITLES.map((title) => {
      const idx = model.movies.findIndex((m) => m.t === title);
      return idx >= 0 ? { index: idx, movie: model.movies[idx] } : null;
    }).filter((item): item is { index: number; movie: (typeof model.movies)[number] } => item !== null);
  }, [model.movies]);

  const activeLiked = useMemo(() => {
    if (mode === 'single') return seedIndex !== null ? [seedIndex] : [];
    return likedIndices;
  }, [mode, seedIndex, likedIndices]);

  const activeDisliked = useMemo(() => (mode === 'profile' ? dislikedIndices : []), [mode, dislikedIndices]);

  const likedMovies = useMemo(
    () => activeLiked.map((i) => model.movies[i]).filter(Boolean),
    [activeLiked, model.movies]
  );

  const rawRecommendations = useMemo(() => {
    if (activeLiked.length === 0) return [];
    if (effectiveEngine !== 'content' && collab) {
      const results = hybridRecommend(model, collab, activeLiked, {
        disliked: activeDisliked,
        k: count,
        mode: effectiveEngine === 'discovery' ? 'discovery' : 'accuracy',
        genre: genre || null,
        minVotes,
      });
      const topScore = results[0]?.score ?? 0;
      return results.map((r) => ({
        ...r,
        similarity: topScore > 0 ? Math.max(0, Math.min(1, r.score / topScore)) : 0,
      }));
    }
    return recommend(model, activeLiked, {
      disliked: activeDisliked,
      k: count,
      alpha,
      genre: genre || null,
      minVotes,
    });
  }, [model, collab, effectiveEngine, activeLiked, activeDisliked, count, alpha, genre, minVotes]);

  const recommendations = useMemo(() => {
    if (sortBy === 'match') return rawRecommendations;
    const copy = [...rawRecommendations];
    if (sortBy === 'rating') copy.sort((a, b) => b.r - a.r || b.score - a.score);
    else if (sortBy === 'popular') copy.sort((a, b) => b.v - a.v || b.score - a.score);
    else if (sortBy === 'newest') copy.sort((a, b) => (b.y ?? 0) - (a.y ?? 0) || b.score - a.score);
    return copy;
  }, [rawRecommendations, sortBy]);

  const inputFeatureSets = useMemo(() => {
    const genres = new Set<string>();
    const keywords = new Set<string>();
    for (const m of likedMovies) {
      m.g.forEach((g) => genres.add(g));
      m.k.forEach((k) => keywords.add(k.toLowerCase()));
    }
    return { genres, keywords };
  }, [likedMovies]);

  const getExplanation = useCallback(
    (rec: Recommendation): ExplanationData => {
      const sharedGenres = rec.g.filter((g) => inputFeatureSets.genres.has(g));
      const sharedKeywords = rec.k.filter((k) => inputFeatureSets.keywords.has(k.toLowerCase()));
      const sourceLabel =
        likedMovies.length === 1
          ? likedMovies[0].t
          : `${likedMovies.length} liked films`;
      const parts: string[] = [];
      if (sharedGenres.length > 0) {
        parts.push(`${sharedGenres.length} ${sharedGenres.length === 1 ? 'genre' : 'genres'}`);
      }
      if (sharedKeywords.length > 0) {
        parts.push(
          `keywords like ${sharedKeywords.slice(0, 2).join(', ')}`
        );
      }
      const summarySentence =
        parts.length > 0
          ? `Shares ${parts.join(' and ')} with ${sourceLabel}.`
          : `Matched via synopsis similarity and audience quality relative to ${sourceLabel}.`;
      return {
        sharedGenres,
        sharedKeywords,
        qualityScore: model.quality[rec.index] ?? 0,
        summarySentence,
      };
    },
    [inputFeatureSets, likedMovies, model.quality]
  );

  const handleSelectMovie = useCallback(
    (idx: number) => {
      setNotFoundQuery(null);
      if (mode === 'single') {
        setSeedIndex(idx);
        return;
      }
      if (profileTarget === 'liked') {
        setLikedIndices((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
        setDislikedIndices((prev) => prev.filter((item) => item !== idx));
      } else {
        setDislikedIndices((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
        setLikedIndices((prev) => prev.filter((item) => item !== idx));
      }
    },
    [mode, profileTarget]
  );

  const handleApplyMood = useCallback(
    (mood: MoodPreset) => {
      if (activeMoodId === mood.id) {
        setActiveMoodId(null);
        setGenre('');
        return;
      }
      setActiveMoodId(mood.id);
      setGenre(mood.defaultGenreFilter);
      setMinVotes(mood.minVotes);
      setAlpha(mood.alpha);
      // If user hasn't picked a movie yet, pick a strong matching seed from dataset
      if (activeLiked.length === 0) {
        const moodKw = new Set(mood.keywords.map((k) => k.toLowerCase()));
        let bestIdx = -1;
        let bestScore = -1;
        for (let i = 0; i < model.movies.length; i++) {
          const m = model.movies[i];
          if (m.v < 1000 || !m.g.includes(mood.defaultGenreFilter)) continue;
          const kwHit = m.k.filter((k) => moodKw.has(k.toLowerCase())).length;
          const gHit = m.g.filter((g) => mood.genres.includes(g)).length;
          const s = kwHit * 3 + gHit * 2 + m.r * 0.5;
          if (s > bestScore) {
            bestScore = s;
            bestIdx = i;
          }
        }
        if (bestIdx >= 0) {
          setMode('single');
          setSeedIndex(bestIdx);
        }
      }
      onShowToast({ text: `Mood applied: ${mood.label}`, tone: 'info' });
    },
    [activeMoodId, activeLiked.length, model.movies, onShowToast]
  );

  const handleCopyShareLink = useCallback(async () => {
    const hash = encodeShareHash({
      mode,
      likedIds: activeLiked.map((i) => model.movies[i]?.id).filter((id): id is number => id !== undefined),
      dislikedIds: activeDisliked.map((i) => model.movies[i]?.id).filter((id): id is number => id !== undefined),
      k: count,
      alpha,
      genre,
      minVotes,
      moodId: activeMoodId ?? undefined,
      engine: effectiveEngine,
    });
    const url = `${window.location.origin}${window.location.pathname}${hash}`;
    try {
      window.history.replaceState(null, '', `${window.location.pathname}${hash}`);
    } catch {
      // ignore history errors in restricted sandboxes
    }
    try {
      await navigator.clipboard.writeText(url);
      onShowToast({ text: 'Share link copied to clipboard', tone: 'success' });
    } catch {
      onShowToast({ text: 'Share URL updated in address bar', tone: 'info' });
    }
  }, [activeDisliked, activeLiked, activeMoodId, alpha, count, effectiveEngine, genre, minVotes, mode, model.movies, onShowToast]);

  const handleToggleCompare = useCallback((movie: Recommendation) => {
    setCompareList((prev) => {
      if (prev.some((m) => m.id === movie.id)) return prev.filter((m) => m.id !== movie.id);
      if (prev.length >= 2) {
        const next = [prev[1], movie];
        return next;
      }
      const next = [...prev, movie];
      if (next.length === 2) setCompareOpen(true);
      return next;
    });
  }, []);

  const handleSwapChip = (idx: number, from: ProfileTarget) => {
    if (from === 'liked') {
      setLikedIndices((prev) => prev.filter((x) => x !== idx));
      setDislikedIndices((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
    } else {
      setDislikedIndices((prev) => prev.filter((x) => x !== idx));
      setLikedIndices((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
    }
  };

  const resetFilters = () => {
    setGenre('');
    setMinVotes(0);
    setAlpha(0.8);
    setCount(8);
    setActiveMoodId(null);
  };

  const buildGeminiKey = useCallback(
    (movie: Recommendation) => `${[...activeLiked].sort((a, b) => a - b).join(',')}::${movie.id}`,
    [activeLiked]
  );

  const handleRequestGeminiExplain = useCallback(
    async (movie: Recommendation) => {
      if (geminiInFlightKey !== null || activeLiked.length === 0) return;
      const key = buildGeminiKey(movie);
      if (geminiCache[key]) return;
      const likedTitles = activeLiked.map((idx) => model.movies[idx]?.t).filter((t): t is string => Boolean(t));

      setGeminiInFlightKey(key);
      setGeminiErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });

      try {
        const response = await fetch('/api/gemini/explain', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ likedTitles, title: movie.t, genres: movie.g, overview: movie.o }),
        });
        const data = (await response.json().catch(() => ({}))) as { explanation?: string; error?: string };
        if (response.status === 429) {
          const msg = data.error || 'Free quota reached, try again in a minute';
          setGeminiErrors((prev) => ({ ...prev, [key]: msg }));
          onShowToast({ text: msg, tone: 'error' });
          return;
        }
        if (!response.ok || !data.explanation) {
          setGeminiErrors((prev) => ({ ...prev, [key]: data.error || 'Unable to generate explanation right now.' }));
          return;
        }
        setGeminiCache((prev) => ({ ...prev, [key]: data.explanation as string }));
      } catch {
        setGeminiErrors((prev) => ({ ...prev, [key]: 'Unable to reach the explanation service right now.' }));
      } finally {
        setGeminiInFlightKey(null);
      }
    },
    [activeLiked, buildGeminiKey, geminiCache, geminiInFlightKey, model.movies, onShowToast]
  );

  const hasInputs = activeLiked.length > 0;
  const hasOnlyDisliked = mode === 'profile' && likedIndices.length === 0 && dislikedIndices.length > 0;
  const countPct = ((count - 3) / (20 - 3)) * 100;
  const alphaPct = ((alpha - 0.5) / 0.5) * 100;
  const votesPct = (minVotes / 2000) * 100;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-12 pt-8 sm:px-6 sm:pt-14 lg:px-8">
      {/* Hero section */}
      <section className="mx-auto max-w-3xl text-center">
        <motion.h1
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="font-display text-4xl font-bold leading-[1.06] tracking-tight text-[var(--cm-text)] sm:text-6xl"
        >
          Find your next{' '}
          <span className="text-aurora">favourite movie</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.06 }}
          className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[var(--cm-muted)] sm:text-lg"
        >
          Instant TF-IDF recommendations tuned by audience quality—no accounts, no trackers, 100% local in your browser.
        </motion.p>

        {/* Animated count-up stats */}
        <p className="mt-4 font-mono text-xs text-[var(--cm-muted)] sm:text-sm">
          <CountUp value={model.movies.length} className="font-semibold text-[var(--cm-text)]" /> movies
          <span aria-hidden="true" className="mx-2 opacity-40">·</span>
          <CountUp value={allGenres.length} className="font-semibold text-[#00E5A3]" /> genres
          <span aria-hidden="true" className="mx-2 opacity-40">·</span>
          runs 100% in your browser
        </p>

        {/* Mode switch */}
        <div
          className="glass-card mt-8 inline-flex items-center rounded-full p-1"
          role="tablist"
          aria-label="Recommendation mode"
        >
          {(['single', 'profile'] as Mode[]).map((m) => {
            const active = mode === m;
            return (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setMode(m);
                  setNotFoundQuery(null);
                  if (m === 'single') setSwipeOpen(false);
                }}
                className={`relative rounded-full px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap sm:px-5 sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E5A3] ${
                  active ? 'text-white' : 'text-[var(--cm-muted)] hover:text-[var(--cm-text)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="cm-mode-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-full bg-gradient-to-r from-[#D93800] to-[#EA580C]"
                  />
                )}
                {m === 'single' ? 'Similar to one movie' : 'My taste profile'}
              </button>
            );
          })}
        </div>

        {/* Profile mode add-target + Swipe toggle */}
        {mode === 'profile' && (
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="text-[var(--cm-muted)]">Add searches to:</span>
            <button
              type="button"
              onClick={() => setProfileTarget('liked')}
              aria-pressed={profileTarget === 'liked'}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3.5 font-semibold transition-all focus-visible:outline-2 focus-visible:outline-[#00E5A3] ${
                profileTarget === 'liked'
                  ? 'border-emerald-500/60 bg-emerald-500/18 text-emerald-700 dark:text-emerald-200'
                  : 'border-[var(--cm-border)] bg-[var(--cm-surface)] text-[var(--cm-muted)] hover:text-[var(--cm-text)]'
              }`}
            >
              <ThumbsUp className="h-3.5 w-3.5" />
              Liked
            </button>
            <button
              type="button"
              onClick={() => setProfileTarget('disliked')}
              aria-pressed={profileTarget === 'disliked'}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3.5 font-semibold transition-all focus-visible:outline-2 focus-visible:outline-[#00E5A3] ${
                profileTarget === 'disliked'
                  ? 'border-rose-500/60 bg-rose-500/18 text-rose-700 dark:text-rose-200'
                  : 'border-[var(--cm-border)] bg-[var(--cm-surface)] text-[var(--cm-muted)] hover:text-[var(--cm-text)]'
              }`}
            >
              <ThumbsDown className="h-3.5 w-3.5" />
              Disliked
            </button>
            <button
              type="button"
              onClick={() => setSwipeOpen((v) => !v)}
              aria-pressed={swipeOpen}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3.5 font-semibold transition-all focus-visible:outline-2 focus-visible:outline-[#00E5A3] ${
                swipeOpen
                  ? 'border-[#FFB800]/60 bg-[#FFB800]/18 text-[#B45309] dark:text-[#FDE68A]'
                  : 'border-[var(--cm-border)] bg-[var(--cm-surface)] text-[var(--cm-text)] hover:border-[#FF4F17]/50'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              {swipeOpen ? 'Hide swipe deck' : 'Swipe to build taste'}
            </button>
          </div>
        )}

        {/* Glowing search autocomplete */}
        <div className="mt-5">
          <SearchAutocomplete
            indexedMovies={indexedMovies}
            inputRef={searchInputRef}
            label={
              mode === 'single'
                ? 'Search for a movie to find similar films'
                : `Search for a movie to add to your ${profileTarget} list`
            }
            onSelectMovie={handleSelectMovie}
            onSubmitNotFound={(q) => setNotFoundQuery(q)}
            onQueryChange={() => setNotFoundQuery(null)}
          />
        </div>

        {/* Starter pills & Surprise me */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
          <button
            type="button"
            onClick={handleSurpriseMe}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#FFB800]/40 bg-[#FFB800]/12 px-4 font-semibold text-[#B45309] dark:text-[#FDE68A] transition-all hover:bg-[#FFB800]/22 active:scale-95 focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Surprise me
          </button>

          {starterEntries.map(({ index, movie }) => (
            <button
              key={movie.id}
              type="button"
              onClick={() => handleSelectMovie(index)}
              className="inline-flex min-h-[36px] items-center rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface)] px-3.5 font-medium text-[var(--cm-text)] transition-all hover:border-[#FF4F17]/50 hover:bg-[#FF4F17]/12 active:scale-95 focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
            >
              {movie.t}
            </button>
          ))}
        </div>

        {/* Movie not found alert */}
        {notFoundQuery && (
          <div
            role="alert"
            className="glass-card mx-auto mt-5 flex max-w-lg items-center gap-4 rounded-2xl border-[#FFB800]/40 p-4 text-left text-sm text-[var(--cm-text)]"
          >
            <EmptyIllustration variant="error" />
            <div>
              No movie titled <span className="font-semibold">&ldquo;{notFoundQuery}&rdquo;</span> was found in the dataset. Pick from autocomplete or click Surprise me.
            </div>
          </div>
        )}
      </section>

      {/* Mood preset pills */}
      <section aria-label="Mood presets" className="mt-8 flex flex-wrap items-center justify-center gap-2">
        {MOOD_PRESETS.map((mood) => {
          const active = activeMoodId === mood.id;
          return (
            <button
              key={mood.id}
              type="button"
              onClick={() => handleApplyMood(mood)}
              aria-pressed={active}
              title={mood.description}
              className={`inline-flex min-h-[38px] items-center rounded-full border px-4 text-xs font-semibold transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-[#00E5A3] ${
                active
                  ? 'border-transparent bg-gradient-to-r from-[#D93800] to-[#EA580C] text-white shadow-[0_8px_22px_-8px_rgba(255,79,23,0.75)]'
                  : 'border-[var(--cm-border)] bg-[var(--cm-surface)] text-[var(--cm-muted)] hover:border-[#FF4F17]/45 hover:text-[var(--cm-text)]'
              }`}
            >
              {mood.label}
            </button>
          );
        })}
      </section>

      {/* Decorative 2-row marquee (before user has selected films) */}
      {!hasInputs && !swipeOpen && (
        <MovieMarquee movies={model.movies} onPickMovie={handleSelectMovie} />
      )}

      {/* Active seed / profile chips */}
      <AnimatePresence>
        {mode === 'single' && seedIndex !== null && model.movies[seedIndex] && (
          <motion.section
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="glass-card mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl px-5 py-4"
          >
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span className="text-[var(--cm-muted)]">Based on:</span>
              <span className="font-display text-lg font-bold text-[var(--cm-text)]">
                {model.movies[seedIndex].t}
              </span>
              <span className="rounded-full bg-[#00E5A3]/15 px-2.5 py-0.5 font-mono text-xs text-[#047857] dark:text-[#6EE7B7] tabular-nums">
                {model.movies[seedIndex].y ?? '—'} · ★ {model.movies[seedIndex].r.toFixed(1)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface-hover)] px-3.5 text-xs font-semibold text-[var(--cm-text)] transition-colors hover:border-[#00E5A3]/60 focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
              >
                <Share2 className="h-3.5 w-3.5" />
                Copy share link
              </button>
              <button
                type="button"
                onClick={() => setSeedIndex(null)}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-full px-3 text-xs font-medium text-[var(--cm-muted)] hover:bg-[var(--cm-surface-hover)] hover:text-[var(--cm-text)] focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
              >
                <X className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {mode === 'profile' && (likedIndices.length > 0 || dislikedIndices.length > 0) && (
        <section
          className="glass-card mt-8 space-y-3 rounded-2xl p-5"
          aria-label="Selected taste profile movies"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-300">
                Liked ({likedIndices.length}):
              </span>
              <AnimatePresence>
                {likedIndices.map((idx) => {
                  const m = model.movies[idx];
                  if (!m) return null;
                  return (
                    <motion.span
                      key={m.id}
                      layout
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.85 }}
                      transition={{ duration: 0.16 }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-800 dark:text-emerald-100"
                    >
                      <ThumbsUp className="h-3 w-3 text-emerald-500" />
                      <span>{m.t}</span>
                      <button
                        type="button"
                        onClick={() => handleSwapChip(idx, 'liked')}
                        aria-label={`Move ${m.t} to disliked`}
                        className="rounded-full p-0.5 hover:bg-black/15 focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
                      >
                        <ArrowLeftRight className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setLikedIndices((prev) => prev.filter((x) => x !== idx))}
                        aria-label={`Remove ${m.t} from liked`}
                        className="rounded-full p-0.5 hover:bg-black/15 focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </motion.span>
                  );
                })}
              </AnimatePresence>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface-hover)] px-3 text-xs font-semibold text-[var(--cm-text)] hover:border-[#00E5A3]/60"
              >
                <Share2 className="h-3.5 w-3.5" />
                Copy share link
              </button>
              <button
                type="button"
                onClick={() => {
                  setLikedIndices([]);
                  setDislikedIndices([]);
                }}
                className="text-xs text-[var(--cm-muted)] underline underline-offset-4 hover:text-[var(--cm-text)]"
              >
                Clear
              </button>
            </div>
          </div>

          {dislikedIndices.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-rose-600 dark:text-rose-300">
                Disliked ({dislikedIndices.length}):
              </span>
              <AnimatePresence>
                {dislikedIndices.map((idx) => {
                  const m = model.movies[idx];
                  if (!m) return null;
                  return (
                    <motion.span
                      key={m.id}
                      layout
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.85 }}
                      transition={{ duration: 0.16 }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/15 px-3 py-1 text-xs font-medium text-rose-800 dark:text-rose-100"
                    >
                      <ThumbsDown className="h-3 w-3 text-rose-500" />
                      <span>{m.t}</span>
                      <button
                        type="button"
                        onClick={() => handleSwapChip(idx, 'disliked')}
                        aria-label={`Move ${m.t} to liked`}
                        className="rounded-full p-0.5 hover:bg-black/15 focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
                      >
                        <ArrowLeftRight className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDislikedIndices((prev) => prev.filter((x) => x !== idx))}
                        aria-label={`Remove ${m.t} from disliked`}
                        className="rounded-full p-0.5 hover:bg-black/15 focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </motion.span>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </section>
      )}

      {/* Tuning controls glass panel */}
      <section
        aria-label="Recommendation filters and tuning"
        className="glass-card mt-6 rounded-3xl p-5 sm:p-6"
      >
        {/* Recommendation engine radiogroup */}
        <div
          role="radiogroup"
          aria-label="Recommendation engine"
          className="mb-6 border-b border-[var(--cm-border)] pb-5"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--cm-text)]">Recommendation engine</span>
            {!collab && (
              <span className="text-[11px] text-[var(--cm-muted)]">
                Collaborative data unavailable — using Content only
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {ENGINE_OPTIONS.map((opt) => {
              const disabled = !collab && opt.id !== 'content';
              const checked = effectiveEngine === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={checked}
                  disabled={disabled}
                  onClick={() => setEngine(opt.id)}
                  className={`rounded-2xl border p-3.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E5A3] disabled:cursor-not-allowed disabled:opacity-45 ${
                    checked
                      ? 'border-[#FF4F17]/60 bg-gradient-to-br from-[#FF4F17]/16 via-[#00E5A3]/8 to-transparent shadow-[0_6px_18px_-10px_rgba(255,79,23,0.45)]'
                      : 'border-[var(--cm-border)] bg-[var(--cm-surface-hover)] hover:border-[#FF4F17]/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--cm-text)]">{opt.label}</span>
                    <span
                      aria-hidden="true"
                      className={`h-3.5 w-3.5 rounded-full border-2 ${
                        checked
                          ? 'border-[#FF4F17] bg-[#FF4F17] shadow-[inset_0_0_0_2px_var(--cm-surface-solid)]'
                          : 'border-[var(--cm-muted)]/60'
                      }`}
                    />
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-[var(--cm-muted)]">
                    {opt.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div
          className={`grid grid-cols-1 gap-6 sm:grid-cols-2 ${
            effectiveEngine === 'content' ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
          }`}
        >
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="control-count" className="font-semibold text-[var(--cm-text)]">
                Results
              </label>
              <span className="rounded-full bg-[#FF4F17]/15 px-2 py-0.5 font-mono font-semibold text-[#C23100] dark:text-[#FFBE98] tabular-nums">
                {count}
              </span>
            </div>
            <input
              id="control-count"
              type="range"
              min={3}
              max={20}
              step={1}
              value={count}
              aria-valuemin={3}
              aria-valuemax={20}
              aria-valuenow={count}
              style={{ ['--pct' as string]: `${countPct}%` }}
              onChange={(e) => setCount(Number(e.target.value))}
              className="cm-slider"
            />
            <div className="flex justify-between font-mono text-[10px] text-[var(--cm-muted)] tabular-nums">
              <span>3</span>
              <span>20</span>
            </div>
          </div>

          {effectiveEngine === 'content' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="control-alpha" className="font-semibold text-[var(--cm-text)]">
                  Content vs quality (alpha)
                </label>
                <span className="rounded-full bg-[#00E5A3]/15 px-2 py-0.5 font-mono font-semibold text-[#047857] dark:text-[#6EE7B7] tabular-nums">
                  {alpha.toFixed(2)}
                </span>
              </div>
              <input
                id="control-alpha"
                type="range"
                min={0.5}
                max={1}
                step={0.05}
                value={alpha}
                aria-valuemin={0.5}
                aria-valuemax={1}
                aria-valuenow={alpha}
                style={{ ['--pct' as string]: `${alphaPct}%` }}
                onChange={(e) => setAlpha(Number(e.target.value))}
                className="cm-slider"
              />
              <div className="flex justify-between text-[10px] text-[var(--cm-muted)]">
                <span>Quality ({Math.round((1 - alpha) * 100)}%)</span>
                <span>Content ({Math.round(alpha * 100)}%)</span>
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            <label htmlFor="control-genre" className="block text-xs font-semibold text-[var(--cm-text)]">
              Genre filter
            </label>
            <select
              id="control-genre"
              value={genre}
              onChange={(e) => {
                setGenre(e.target.value);
                setActiveMoodId(null);
              }}
              className="h-11 w-full rounded-xl border border-[var(--cm-border)] bg-[var(--cm-surface-solid)] px-3 text-sm text-[var(--cm-text)] focus:border-[#FF4F17] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00E5A3]/40"
            >
              <option value="">All genres</option>
              {allGenres.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="control-min-votes" className="font-semibold text-[var(--cm-text)]">
                Minimum votes
              </label>
              <span className="rounded-full bg-[#FFB800]/14 px-2 py-0.5 font-mono font-semibold text-[#B45309] dark:text-[#FDE68A] tabular-nums">
                {minVotes.toLocaleString()}
              </span>
            </div>
            <input
              id="control-min-votes"
              type="range"
              min={0}
              max={2000}
              step={50}
              value={minVotes}
              aria-valuemin={0}
              aria-valuemax={2000}
              aria-valuenow={minVotes}
              style={{ ['--pct' as string]: `${votesPct}%` }}
              onChange={(e) => setMinVotes(Number(e.target.value))}
              className="cm-slider"
            />
            <div className="flex justify-between font-mono text-[10px] text-[var(--cm-muted)] tabular-nums">
              <span>0</span>
              <span>2,000</span>
            </div>
          </div>
        </div>

        {/* Optional Gemini toggle (OFF by default, hidden if unavailable) */}
        {geminiAvailable && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--cm-border)] pt-4">
            <div className="flex items-center gap-2 text-xs text-[var(--cm-muted)]">
              <Sparkles className="h-3.5 w-3.5 text-[#FF4F17] dark:text-[#00E5A3]" aria-hidden="true" />
              <span>Optional: request a 2-sentence explanation per film (cached, one at a time).</span>
            </div>
            <div className="inline-flex items-center gap-3 text-xs font-semibold text-[var(--cm-text)]">
              <label htmlFor="toggle-gemini" className="cursor-pointer">
                Explain with Gemini (free tier)
              </label>
              <button
                id="toggle-gemini"
                type="button"
                role="switch"
                aria-checked={geminiEnabled}
                onClick={() => setGeminiEnabled((prev) => !prev)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E5A3] ${
                  geminiEnabled
                    ? 'border-transparent bg-gradient-to-r from-[#FF4F17] to-[#00E5A3]'
                    : 'border-[var(--cm-border)] bg-[var(--cm-surface-hover)]'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                    geminiEnabled ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Optional Taste DNA (when liked movies exist) */}
      {likedMovies.length > 0 && (
        <Suspense fallback={<div className="shimmer mt-6 h-56 rounded-3xl" />}>
          <TasteDNA likedMovies={likedMovies} />
        </Suspense>
      )}

      {/* Main content area (optionally side-by-side with SwipeDeck in profile mode) */}
      <div className={`mt-8 ${swipeOpen && mode === 'profile' ? 'grid grid-cols-1 gap-6 lg:grid-cols-12' : ''}`}>
        {swipeOpen && mode === 'profile' && (
          <div className="lg:col-span-4">
            <Suspense fallback={<div className="shimmer h-[460px] rounded-3xl" />}>
              <SwipeDeck
                movies={model.movies}
                likedIndices={likedIndices}
                dislikedIndices={dislikedIndices}
                onLike={(idx) => setLikedIndices((prev) => (prev.includes(idx) ? prev : [...prev, idx]))}
                onDislike={(idx) => setDislikedIndices((prev) => (prev.includes(idx) ? prev : [...prev, idx]))}
              />
            </Suspense>
          </div>
        )}

        <section
          aria-live="polite"
          className={swipeOpen && mode === 'profile' ? 'lg:col-span-8' : ''}
        >
          {!hasInputs ? (
            <div className="glass-card rounded-3xl px-6 py-14 text-center">
              <EmptyIllustration variant="search" />
              <h2 className="mt-4 font-display text-2xl font-bold text-[var(--cm-text)]">
                {hasOnlyDisliked
                  ? 'Add at least one liked movie'
                  : mode === 'single'
                  ? 'Start with a movie you love'
                  : 'Build your taste profile'}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--cm-muted)]">
                {hasOnlyDisliked
                  ? 'Your profile subtracts disliked films from liked ones. Add at least one liked movie above to see matches.'
                  : mode === 'single'
                  ? 'Search above, tap a mood preset, or hit Surprise me for instant recommendations.'
                  : 'Add liked and disliked movies—or toggle the Swipe deck to rate popular films quickly.'}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => searchInputRef.current?.focus()}
                  className="btn-aurora rounded-full px-6 py-2.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E5A3]"
                >
                  Search a movie
                </button>
                <button
                  type="button"
                  onClick={handleSurpriseMe}
                  className="rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface-hover)] px-6 py-2.5 text-sm font-semibold text-[var(--cm-text)] hover:border-[#FF4F17]/50 focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
                >
                  Surprise me
                </button>
              </div>
            </div>
          ) : recommendations.length === 0 ? (
            <div className="glass-card rounded-3xl px-6 py-14 text-center">
              <EmptyIllustration variant="filter" />
              <h2 className="mt-4 font-display text-2xl font-bold text-[var(--cm-text)]">
                No matches under current filters
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[var(--cm-muted)]">
                Lower minimum votes ({minVotes.toLocaleString()}) or clear the {genre || 'genre'} filter to unlock recommendations.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="btn-aurora mt-6 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
              >
                <RotateCcw className="h-4 w-4" />
                Reset filters
              </button>
            </div>
          ) : (
            <>
              {/* Results header: Sort chips + Layout toggle */}
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <h2 className="font-display text-2xl font-bold text-[var(--cm-text)]">
                    Recommended for you
                  </h2>
                  <span className="font-mono text-xs text-[var(--cm-muted)] tabular-nums">
                    {recommendations.length} films
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Sort chips */}
                  <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-[var(--cm-border)] bg-[var(--cm-surface)] p-1 sm:rounded-full">
                    {(
                      [
                        { id: 'match', label: 'Best match' },
                        { id: 'rating', label: 'Highest rated' },
                        { id: 'popular', label: 'Most popular' },
                        { id: 'newest', label: 'Newest' },
                      ] as Array<{ id: SortOption; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSortBy(opt.id)}
                        aria-pressed={sortBy === opt.id}
                        className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#00E5A3] ${
                          sortBy === opt.id
                            ? 'bg-[#D93800] text-white'
                            : 'text-[var(--cm-muted)] hover:text-[var(--cm-text)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {/* Grid / List toggle */}
                  <div className="inline-flex items-center rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface)] p-1">
                    <button
                      type="button"
                      onClick={() => setLayout('grid')}
                      aria-pressed={layout === 'grid'}
                      aria-label="Grid view"
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-[#00E5A3] ${
                        layout === 'grid'
                          ? 'bg-[#00E5A3] text-[#08090B]'
                          : 'text-[var(--cm-muted)] hover:text-[var(--cm-text)]'
                      }`}
                    >
                      <LayoutGrid className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setLayout('list')}
                      aria-pressed={layout === 'list'}
                      aria-label="List view"
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-[#00E5A3] ${
                        layout === 'list'
                          ? 'bg-[#00E5A3] text-[#08090B]'
                          : 'text-[var(--cm-muted)] hover:text-[var(--cm-text)]'
                      }`}
                    >
                      <List className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Cards grid or list */}
              <div
                className={
                  layout === 'grid'
                    ? swipeOpen && mode === 'profile'
                      ? 'grid grid-cols-2 gap-4 xl:grid-cols-3'
                      : 'grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4'
                    : 'flex flex-col gap-3'
                }
              >
                {recommendations.map((rec, idx) => {
                  const gKey = buildGeminiKey(rec);
                  return (
                    <MovieCard
                      key={rec.id}
                      movie={rec}
                      explanation={getExplanation(rec)}
                      saved={isSaved(rec.id)}
                      compared={compareList.some((m) => m.id === rec.id)}
                      layout={layout}
                      onToggleWatchlist={onToggleWatchlist}
                      onToggleCompare={handleToggleCompare}
                      onFindSimilar={(movieIdx) => {
                        setMode('single');
                        setSeedIndex(movieIdx);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onOpenDetails={(m) => setDetailMovie(m)}
                      index={idx}
                      geminiEnabled={geminiAvailable && geminiEnabled}
                      geminiBusy={geminiInFlightKey !== null}
                      geminiText={geminiCache[gKey]}
                      geminiError={geminiErrors[gKey]}
                      onRequestGeminiExplain={handleRequestGeminiExplain}
                    />
                  );
                })}
              </div>
            </>
          )}
        </section>
      </div>

      {/* Floating Compare bar when 1-2 movies selected */}
      <AnimatePresence>
        {compareList.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            className="glass-card-strong fixed bottom-20 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full px-4 py-2 text-xs md:bottom-6"
          >
            <GitCompare className="h-4 w-4 text-[#00E5A3]" aria-hidden="true" />
            <span className="font-medium text-[var(--cm-text)] whitespace-nowrap">
              {compareList.length}/2 selected to compare
            </span>
            {compareList.length === 2 && (
              <button
                type="button"
                onClick={() => setCompareOpen(true)}
                className="btn-aurora rounded-full px-3 py-1 font-semibold whitespace-nowrap"
              >
                Compare
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setCompareList([]);
                setCompareOpen(false);
              }}
              aria-label="Clear comparison"
              className="rounded-full p-1 text-[var(--cm-muted)] hover:bg-[var(--cm-surface-hover)] hover:text-[var(--cm-text)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Movie Detail Slide-over Drawer */}
      <MovieDetailDrawer
        movie={detailMovie}
        model={model}
        collab={collab}
        saved={detailMovie ? isSaved(detailMovie.id) : false}
        onClose={() => setDetailMovie(null)}
        onToggleWatchlist={onToggleWatchlist}
        onFindSimilar={(idx) => {
          setMode('single');
          setSeedIndex(idx);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSelectRelated={(rel) => setDetailMovie(rel)}
      />

      {/* Lazy-loaded Compare Modal */}
      {compareList.length === 2 && (
        <Suspense fallback={null}>
          <ComparePanel
            open={compareOpen}
            movies={[compareList[0], compareList[1]]}
            model={model}
            onClose={() => setCompareOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
}
