import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, RotateCw, XCircle } from 'lucide-react';
import { recommend, type RecommenderModel } from '../lib/recommender.js';
import { hybridRecommend, type CollabData } from '../lib/recommenderV2.js';

interface TestResult {
  id: string;
  name: string;
  passed: boolean;
  detail: string;
  durationMs: number;
}

interface TestsPageProps {
  model: RecommenderModel;
  collab: CollabData | null;
}

function runSuite(model: RecommenderModel, collab: CollabData | null): TestResult[] {
  const results: TestResult[] = [];

  // Test 1: "The Dark Knight" recommendations include "The Dark Knight Rises"
  {
    const t0 = performance.now();
    const dkIdx = model.movies.findIndex((m) => m.t === 'The Dark Knight');
    const recs = dkIdx >= 0 ? recommend(model, [dkIdx]) : [];
    const found = recs.some((r) => r.t === 'The Dark Knight Rises');
    const durationMs = performance.now() - t0;
    results.push({
      id: 'dark-knight-rises',
      name: '"The Dark Knight" recommendations include "The Dark Knight Rises"',
      passed: dkIdx >= 0 && found,
      detail:
        dkIdx < 0
          ? 'Seed movie "The Dark Knight" not found in dataset.'
          : found
          ? `Found in top ${recs.length} results: ${recs.map((r) => r.t).slice(0, 4).join(', ')}.`
          : `Not found in top ${recs.length} results (${recs.map((r) => r.t).join(', ')}).`,
      durationMs,
    });
  }

  // Test 2: Recommendations never include the query movie
  {
    const t0 = performance.now();
    const sampleIndices = [0, 65, 96, 150, 500].filter((i) => i < model.movies.length);
    const violations: string[] = [];
    for (const idx of sampleIndices) {
      const recs = recommend(model, [idx], { k: 20 });
      if (recs.some((r) => r.index === idx || r.id === model.movies[idx].id)) {
        violations.push(model.movies[idx].t);
      }
    }
    const durationMs = performance.now() - t0;
    results.push({
      id: 'exclude-query',
      name: 'Recommendations never include the query movie',
      passed: violations.length === 0,
      detail:
        violations.length === 0
          ? `Checked ${sampleIndices.length} seed movies across top-20 recommendations; 0 self-matches.`
          : `Self-match found for: ${violations.join(', ')}.`,
      durationMs,
    });
  }

  // Test 3: Genre filter "Horror" returns only horror movies
  {
    const t0 = performance.now();
    const seedIdx = model.movies.findIndex((m) => m.t === 'The Dark Knight');
    const recs = seedIdx >= 0 ? recommend(model, [seedIdx], { k: 20, genre: 'Horror' }) : [];
    const nonHorror = recs.filter((r) => !r.g.includes('Horror'));
    const durationMs = performance.now() - t0;
    results.push({
      id: 'horror-filter',
      name: 'Genre filter "Horror" returns only horror movies',
      passed: recs.length > 0 && nonHorror.length === 0,
      detail:
        nonHorror.length === 0
          ? `All ${recs.length} returned recommendations include the "Horror" genre.`
          : `${nonHorror.length} returned movies missing "Horror": ${nonHorror.map((m) => m.t).join(', ')}.`,
      durationMs,
    });
  }

  // Test 4: hybridRecommend never returns the query movie
  {
    const t0 = performance.now();
    if (!collab) {
      results.push({
        id: 'hybrid-exclude-query',
        name: 'hybridRecommend never returns the query movie',
        passed: false,
        detail: 'Collaborative data (collab.json) is not loaded.',
        durationMs: performance.now() - t0,
      });
    } else {
      const sampleIndices = [0, 65, 96, 150, 500].filter((i) => i < model.movies.length);
      const violations: string[] = [];
      for (const mode of ['accuracy', 'discovery'] as const) {
        for (const idx of sampleIndices) {
          const recs = hybridRecommend(model, collab, [idx], { k: 20, mode });
          if (recs.some((r) => r.index === idx || r.id === model.movies[idx].id)) {
            violations.push(`${model.movies[idx].t} (${mode})`);
          }
        }
      }
      const durationMs = performance.now() - t0;
      results.push({
        id: 'hybrid-exclude-query',
        name: 'hybridRecommend never returns the query movie',
        passed: violations.length === 0,
        detail:
          violations.length === 0
            ? `Checked ${sampleIndices.length} seed movies across accuracy & discovery top-20 results; 0 self-matches.`
            : `Self-match found for: ${violations.join(', ')}.`,
        durationMs,
      });
    }
  }

  // Test 5: "Toy Story" Smart results include "Toy Story 2"
  {
    const t0 = performance.now();
    if (!collab) {
      results.push({
        id: 'toy-story-2',
        name: '"Toy Story" Smart results include "Toy Story 2"',
        passed: false,
        detail: 'Collaborative data (collab.json) is not loaded.',
        durationMs: performance.now() - t0,
      });
    } else {
      const tsIdx = model.movies.findIndex((m) => m.t === 'Toy Story');
      const recs = tsIdx >= 0 ? hybridRecommend(model, collab, [tsIdx], { mode: 'accuracy' }) : [];
      const found = recs.some((r) => r.t === 'Toy Story 2');
      const durationMs = performance.now() - t0;
      results.push({
        id: 'toy-story-2',
        name: '"Toy Story" Smart results include "Toy Story 2"',
        passed: tsIdx >= 0 && found,
        detail:
          tsIdx < 0
            ? 'Seed movie "Toy Story" not found in dataset.'
            : found
            ? `Found in top ${recs.length} Smart results: ${recs.map((r) => r.t).slice(0, 4).join(', ')}.`
            : `Not found in top ${recs.length} Smart results (${recs.map((r) => r.t).join(', ')}).`,
        durationMs,
      });
    }
  }

  // Test 6: hybridRecommend with genre "Horror" returns only horror movies
  {
    const t0 = performance.now();
    if (!collab) {
      results.push({
        id: 'hybrid-horror-filter',
        name: 'hybridRecommend with genre "Horror" returns only horror movies',
        passed: false,
        detail: 'Collaborative data (collab.json) is not loaded.',
        durationMs: performance.now() - t0,
      });
    } else {
      const seedIdx = model.movies.findIndex((m) => m.t === 'The Dark Knight');
      const recs =
        seedIdx >= 0
          ? hybridRecommend(model, collab, [seedIdx], { k: 20, mode: 'accuracy', genre: 'Horror' })
          : [];
      const nonHorror = recs.filter((r) => !r.g.includes('Horror'));
      const durationMs = performance.now() - t0;
      results.push({
        id: 'hybrid-horror-filter',
        name: 'hybridRecommend with genre "Horror" returns only horror movies',
        passed: recs.length > 0 && nonHorror.length === 0,
        detail:
          nonHorror.length === 0
            ? `All ${recs.length} returned hybrid recommendations include the "Horror" genre.`
            : `${nonHorror.length} returned movies missing "Horror": ${nonHorror.map((m) => m.t).join(', ')}.`,
        durationMs,
      });
    }
  }

  return results;
}

export function TestsPage({ model, collab }: TestsPageProps) {
  const [runCount, setRunCount] = useState(1);
  const results = useMemo(() => {
    void runCount;
    return runSuite(model, collab);
  }, [model, collab, runCount]);

  const passedCount = results.filter((r) => r.passed).length;

  return (
    <div className="mx-auto max-w-4xl px-4 pb-12 pt-10 sm:px-6 sm:pt-14 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--cm-border)] pb-6">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--cm-text)] sm:text-4xl">
            Self-<span className="text-aurora">Tests</span>
          </h1>
          <p className="mt-2 text-sm text-[var(--cm-muted)]">
            Live assertions verifying <span className="font-mono text-[var(--cm-text)]">recommender.js</span>{' '}
            and <span className="font-mono text-[var(--cm-text)]">recommenderV2.js</span>{' '}
            against {model.movies.length.toLocaleString()} loaded movies.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setRunCount((c) => c + 1)}
          className="btn-aurora inline-flex h-10 items-center gap-2 rounded-full px-5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E5A3]"
        >
          <RotateCw className="h-3.5 w-3.5" />
          Run again
        </button>
      </div>

      <div className="mt-6 flex items-center justify-between text-sm">
        <span className="text-[var(--cm-muted)]">
          Summary:{' '}
          <span className="font-mono font-semibold text-[var(--cm-text)] tabular-nums">
            {passedCount}/{results.length} passed
          </span>
        </span>
        <span className="font-mono text-xs text-[var(--cm-muted)] tabular-nums">
          Run #{runCount}
        </span>
      </div>

      <ul key={runCount} className="mt-4 space-y-3">
        {results.map((test, idx) => (
          <motion.li
            key={test.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: idx * 0.06 }}
            className="glass-card flex flex-col gap-3 rounded-3xl p-5 sm:flex-row sm:items-start sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <motion.span
                initial={{ scale: 0.5, rotate: -15 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 460, damping: 20, delay: idx * 0.08 }}
                className="mt-0.5 shrink-0"
              >
                {test.passed ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" aria-hidden="true" />
                ) : (
                  <XCircle className="h-5 w-5 text-[#FFB800]" aria-hidden="true" />
                )}
              </motion.span>
              <div>
                <div className="text-sm font-semibold text-[var(--cm-text)]">{test.name}</div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--cm-muted)]">{test.detail}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 pl-8 sm:pl-0 shrink-0">
              <span className="font-mono text-xs text-[var(--cm-muted)] tabular-nums">
                {test.durationMs.toFixed(1)} ms
              </span>
              <span
                className={`rounded-full px-3 py-1 font-mono text-xs font-bold ${
                  test.passed
                    ? 'bg-emerald-500/18 text-emerald-600 dark:text-emerald-300'
                    : 'bg-[#FFB800]/18 text-[#B45309] dark:text-[#FDE68A]'
                }`}
              >
                {test.passed ? 'PASS' : 'FAIL'}
              </span>
            </div>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}
