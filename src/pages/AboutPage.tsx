import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Lightbulb,
} from 'lucide-react';

const CONTENT_BRANCH_STEPS = [
  { label: 'Data', detail: 'TMDB 5000 metadata' },
  { label: 'Pre-processing', detail: 'Tokenize & stop words' },
  { label: 'TF-IDF', detail: 'Sublinear tf, smooth idf' },
  { label: 'Cosine similarity', detail: 'Sparse dot product' },
];

const HYBRID_FORMULA =
  'score(i) = w_content * norm(content_i) + w_cf * norm(cf_i) + w_svd * norm(svd_i) + w_q * norm(q_i) + w_pop * norm(pop_i)';

const HYBRID_WEIGHT_MODES = [
  {
    mode: 'Accuracy mode (default)',
    weights: [
      { label: 'Content', value: '0.60' },
      { label: 'Item-item CF', value: '0.60' },
      { label: 'SVD', value: '0.40' },
      { label: 'Quality', value: '0.00' },
      { label: 'Popularity', value: '0.20' },
    ],
  },
  {
    mode: 'Discovery mode',
    weights: [
      { label: 'Content', value: '0.20' },
      { label: 'Item-item CF', value: '0.00' },
      { label: 'SVD', value: '0.40' },
      { label: 'Quality', value: '0.05' },
      { label: 'Popularity', value: '0.00' },
    ],
  },
];

const FORMULAS = [
  {
    name: 'Soup construction',
    expression: 'soup(m) = tokenize(overview) + 3 * squash(genres) + 2 * squash(keywords)',
    note: 'Multi-word genres and keywords are squashed (lowercased, punctuation removed) so they act as single tokens.',
  },
  {
    name: 'TF-IDF weighting',
    expression:
      'tf(t, d) = 1 + ln(count(t, d))   |   idf(t) = ln((1 + N) / (1 + df(t))) + 1   |   w(t, d) = tf * idf (L2-normalised)',
    note: 'Sublinear term frequency dampens repeated words, while smooth IDF prevents division by zero.',
  },
  {
    name: 'Cosine similarity',
    expression: 'sim(p, d) = max(0, sum_t (p_t * d_t))',
    note: 'Because vectors are L2-normalised, cosine similarity reduces to a sparse dot product.',
  },
  {
    name: 'Taste profile vector',
    expression: 'p = normalize( (1 / |L|) * sum_{i in L} v_i  -  (0.5 / |D|) * sum_{j in D} v_j )',
    note: 'Liked movies (L) pull the query vector toward shared features; optional disliked movies (D) push it away.',
  },
  {
    name: 'IMDB weighted rating',
    expression: 'WR = v/(v+m)*R + m/(v+m)*C',
    note: 'R is the movie rating, v is its vote count, C is the catalog mean rating, and m is the 70th percentile of vote counts.',
  },
  {
    name: 'Hybrid score',
    expression: 'score(i) = alpha * sim(p, v_i) + (1 - alpha) * normWR(i)',
    note: 'normWR is min-max normalised weighted rating in [0, 1]. Default alpha = 0.8 balances relevance and quality.',
  },
];

const LIMITATIONS = [
  'Cold start for new movies: films without synopsis, genres, or keywords cannot be placed accurately in TF-IDF space.',
  'No user ratings in the dataset: TMDB 5000 only provides aggregate ratings, so individual preference patterns cannot be learned.',
  'English-only text: tokenization and the stop-word list only handle ASCII English characters and ignore non-English semantics.',
  'Content-based gives similar movies / low serendipity: recommendations cluster closely around the seed film rather than discovering surprising cross-genre favorites.',
];

const IMPLEMENTED = [
  'Collaborative filtering on MovieLens ratings (item-item neighbour similarity and SVD embeddings) blended into the hybrid re-ranker.',
];

const FUTURE_WORK = [
  'Sentiment analysis of user reviews to distinguish divisive films from universally praised ones.',
  'Cast and director features (directors, lead actors, writers, composers) weighted inside the content soup.',
  'Official poster integration with proper caching and TMDB API key proxying when deployed with external data access.',
];

export function AboutPage() {
  const [copiedName, setCopiedName] = useState<string | null>(null);

  const handleCopy = async (name: string, expression: string) => {
    try {
      await navigator.clipboard.writeText(expression);
      setCopiedName(name);
      window.setTimeout(() => setCopiedName((prev) => (prev === name ? null : prev)), 1800);
    } catch {
      // ignore clipboard errors gracefully
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-12 pt-10 sm:px-6 sm:pt-14 lg:px-8">
      <div className="border-b border-[var(--cm-border)] pb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--cm-text)] sm:text-4xl">
          Methodology &amp; <span className="text-aurora">About</span>
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--cm-muted)]">
          CineMatch is a browser-based hybrid content recommender built as a college project with zero
          paid APIs, no database, and full local execution.
        </p>
      </div>

      {/* Animated pipeline diagram with parallel collaborative filtering branch */}
      <section className="mt-10">
        <h2 className="font-display text-2xl font-bold text-[var(--cm-text)]">
          Recommendation pipeline
        </h2>
        <div
          className="glass-card mt-5 overflow-x-auto rounded-3xl p-6"
          role="img"
          aria-label="Pipeline diagram: Content branch (Data to Pre-processing to TF-IDF to Cosine similarity) and parallel Collaborative filtering branch (MovieLens ratings to Item-item CF and SVD) both feeding into Hybrid re-rank, then Results"
        >
          <div className="flex min-w-[860px] items-center gap-3">
            {/* Left: two parallel branches */}
            <div className="flex flex-[2.6] flex-col gap-3">
              {/* Top branch: Content TF-IDF */}
              <div className="flex items-center gap-2">
                {CONTENT_BRANCH_STEPS.map((step, idx) => (
                  <div key={step.label} className="flex flex-1 items-center gap-2">
                    <div className="flex-1 rounded-2xl border border-[var(--cm-border)] bg-[var(--cm-surface-hover)] px-3 py-3 text-center">
                      <div className="font-mono text-[10px] font-semibold text-[#00E5A3] tabular-nums">
                        0{idx + 1}
                      </div>
                      <div className="mt-0.5 text-xs font-semibold text-[var(--cm-text)] whitespace-nowrap">
                        {step.label}
                      </div>
                      <div className="mt-0.5 text-[10px] text-[var(--cm-muted)] whitespace-nowrap">
                        {step.detail}
                      </div>
                    </div>
                    {idx < CONTENT_BRANCH_STEPS.length - 1 && (
                      <ArrowRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[#FF4F17]" />
                    )}
                  </div>
                ))}
              </div>

              {/* Bottom parallel branch: Collaborative filtering */}
              <div className="flex items-center gap-2">
                <div className="flex flex-1 items-center gap-2">
                  <div className="flex-1 rounded-2xl border border-[#00E5A3]/35 bg-[#00E5A3]/[0.06] px-3 py-3 text-center">
                    <div className="font-mono text-[10px] font-semibold text-[#047857] dark:text-[#00E5A3]">
                      CF · 01
                    </div>
                    <div className="mt-0.5 text-xs font-semibold text-[var(--cm-text)] whitespace-nowrap">
                      MovieLens ratings
                    </div>
                    <div className="mt-0.5 text-[10px] text-[var(--cm-muted)] whitespace-nowrap">
                      610 users · 2,285 matched films
                    </div>
                  </div>
                  <ArrowRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[#00E5A3]" />
                </div>
                <div className="flex-[1.9] rounded-2xl border border-[#00E5A3]/45 bg-[#00E5A3]/[0.09] px-4 py-3 text-center">
                  <div className="font-mono text-[10px] font-semibold text-[#047857] dark:text-[#00E5A3]">
                    CF · 02 (parallel branch)
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-[var(--cm-text)] whitespace-nowrap">
                    Collaborative filtering
                  </div>
                  <div className="mt-0.5 text-[10px] text-[var(--cm-muted)] whitespace-nowrap">
                    Item-item neighbour score &amp; SVD embeddings
                  </div>
                </div>
              </div>
            </div>

            {/* Merge arrows into Hybrid re-rank */}
            <div className="flex flex-col justify-around self-stretch py-6">
              <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-[#FF4F17]" />
              <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-[#00E5A3]" />
            </div>

            {/* Merge node: Hybrid re-rank */}
            <div className="flex flex-1 items-center gap-2">
              <div className="flex-1 rounded-2xl border border-[#FF4F17]/45 bg-gradient-to-br from-[#FF4F17]/15 via-[#FFB800]/8 to-[#00E5A3]/12 px-4 py-6 text-center">
                <div className="font-mono text-[10px] font-semibold text-[#C23100] dark:text-[#FFB800] tabular-nums">
                  05
                </div>
                <div className="mt-1 text-sm font-semibold text-[var(--cm-text)] whitespace-nowrap">
                  Hybrid re-rank
                </div>
                <div className="mt-1 text-[10px] text-[var(--cm-muted)]">
                  Content + CF + SVD + quality + popularity
                </div>
              </div>
              <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-[#FF4F17]" />
            </div>

            {/* Final node: Results */}
            <div className="w-36 shrink-0 rounded-2xl border border-[var(--cm-border)] bg-[var(--cm-surface-hover)] px-3 py-6 text-center">
              <div className="font-mono text-[10px] font-semibold text-[#00E5A3] tabular-nums">
                06
              </div>
              <div className="mt-1 text-sm font-semibold text-[var(--cm-text)] whitespace-nowrap">
                Results
              </div>
              <div className="mt-1 text-[10px] text-[var(--cm-muted)]">
                Top-K recommendations
              </div>
            </div>
          </div>

          {/* Animated glowing dot traveling along rail */}
          <div className="relative mt-5 h-3 min-w-[860px] overflow-hidden">
            <div className="absolute inset-x-10 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-gradient-to-r from-[#FF4F17]/30 via-[#00E5A3]/35 to-[#FFB800]/30" />
            <div className="pipeline-glow-runner absolute inset-x-10 top-1/2 -translate-y-1/2">
              <span className="block h-3 w-3 rounded-full bg-[#00E5A3] shadow-[0_0_16px_4px_rgba(0,229,163,0.85)]" />
            </div>
          </div>
        </div>
      </section>

      {/* Hybrid model section */}
      <section className="mt-12" aria-labelledby="hybrid-model-heading">
        <h2
          id="hybrid-model-heading"
          className="font-display text-2xl font-bold text-[var(--cm-text)]"
        >
          Hybrid model
        </h2>
        <div className="glass-card mt-5 rounded-3xl p-6">
          <p className="max-w-3xl text-sm leading-relaxed text-[var(--cm-muted)]">
            Final score = weighted sum of min-max normalised content similarity, collaborative
            neighbour score, SVD score, quality and popularity, with weights tuned on validation
            users.
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--cm-text)]">Hybrid scoring equation</span>
            <button
              type="button"
              onClick={() => handleCopy('Hybrid model', HYBRID_FORMULA)}
              aria-label="Copy hybrid model formula"
              className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface-hover)] px-3 text-[11px] font-medium text-[var(--cm-muted)] transition-colors hover:border-[#FF4F17]/50 hover:text-[var(--cm-text)] focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
            >
              {copiedName === 'Hybrid model' ? (
                <>
                  <Check className="h-3 w-3 text-emerald-400" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Copy
                </>
              )}
            </button>
          </div>
          <pre className="mt-2 overflow-x-auto rounded-2xl border border-[var(--cm-border)] bg-[#08090B] px-4 py-3 font-mono text-xs leading-relaxed text-[#00E5A3]">
            {HYBRID_FORMULA}
          </pre>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {HYBRID_WEIGHT_MODES.map((preset) => (
              <div
                key={preset.mode}
                className="rounded-2xl border border-[var(--cm-border)] bg-[var(--cm-surface-hover)] p-4"
              >
                <div className="text-xs font-semibold text-[var(--cm-text)]">{preset.mode}</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {preset.weights.map((item) => (
                    <span
                      key={item.label}
                      className="rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface-solid)] px-3 py-1 font-mono text-[11px] text-[var(--cm-text)] tabular-nums"
                    >
                      {item.label}: <span className="font-semibold text-[#047857] dark:text-[#00E5A3]">{item.value}</span>
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Formulas in styled code cards with copy button */}
      <section className="mt-12">
        <h2 className="font-display text-2xl font-bold text-[var(--cm-text)]">Formulas</h2>
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {FORMULAS.map((f) => {
            const isCopied = copiedName === f.name;
            return (
              <div key={f.name} className="glass-card flex flex-col rounded-3xl p-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-semibold text-[var(--cm-text)]">{f.name}</h3>
                  <button
                    type="button"
                    onClick={() => handleCopy(f.name, f.expression)}
                    aria-label={`Copy ${f.name} formula`}
                    className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface-hover)] px-3 text-[11px] font-medium text-[var(--cm-muted)] transition-colors hover:border-[#FF4F17]/50 hover:text-[var(--cm-text)] focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
                <pre className="mt-3 overflow-x-auto rounded-2xl border border-[var(--cm-border)] bg-[#08090B] px-4 py-3 font-mono text-xs leading-relaxed text-[#00E5A3]">
                  {f.expression}
                </pre>
                <p className="mt-3 text-xs leading-relaxed text-[var(--cm-muted)]">{f.note}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Limitations, Implemented & Future work bento cards */}
      <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="glass-card rounded-3xl p-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFB800]/15 text-[#FFB800]">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2 className="font-display text-xl font-bold text-[var(--cm-text)]">Limitations</h2>
          </div>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[var(--cm-muted)]">
            {LIMITATIONS.map((item) => (
              <li key={item} className="flex gap-3">
                <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FFB800]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="glass-card rounded-3xl p-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2 className="font-display text-xl font-bold text-[var(--cm-text)]">Implemented</h2>
          </div>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[var(--cm-muted)]">
            {IMPLEMENTED.map((item) => (
              <li key={item} className="flex gap-3">
                <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="glass-card rounded-3xl p-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#00E5A3]/15 text-[#00E5A3]">
              <Lightbulb className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2 className="font-display text-xl font-bold text-[var(--cm-text)]">Future work</h2>
          </div>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[var(--cm-muted)]">
            {FUTURE_WORK.map((item) => (
              <li key={item} className="flex gap-3">
                <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#00E5A3]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Credits */}
      <section className="glass-card mt-6 rounded-3xl p-6">
        <h2 className="font-display text-xl font-bold text-[var(--cm-text)]">Credits</h2>
        <p className="mt-3 text-sm leading-relaxed text-[var(--cm-muted)]">
          Movie data: TMDB 5000 Movie Dataset (Kaggle). Ratings research: MovieLens by GroupLens,
          University of Minnesota (Harper &amp; Konstan, 2015).
        </p>
      </section>

      {/* How to download the code as ZIP */}
      <section className="glass-card mt-6 rounded-3xl p-6">
        <h2 className="font-display text-xl font-bold text-[var(--cm-text)]">
          How to download the code as ZIP
        </h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-[var(--cm-muted)]">
          <li>Open the project toolbar menu in Google AI Studio (or your connected GitHub repository).</li>
          <li>
            Choose <span className="font-semibold text-[var(--cm-text)]">Download code</span> /{' '}
            <span className="font-semibold text-[var(--cm-text)]">Export as ZIP</span> to save all source files locally.
          </li>
          <li>
            Extract the archive, run{' '}
            <span className="font-mono text-xs text-[#FF4F17] dark:text-[#00E5A3]">npm install</span>, and start locally with{' '}
            <span className="font-mono text-xs text-[#FF4F17] dark:text-[#00E5A3]">npm run dev</span> (or build with{' '}
            <span className="font-mono text-xs text-[#FF4F17] dark:text-[#00E5A3]">npm run build</span>).
          </li>
        </ol>
      </section>
    </div>
  );
}
