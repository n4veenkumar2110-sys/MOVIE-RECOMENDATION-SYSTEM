# CineMatch

Browser-based hybrid movie recommender built with React, TypeScript, Vite, Tailwind CSS, and an optional Express endpoint for Gemini explanations.

## Features

- **Discover**: Search autocomplete over 4,799 TMDB movies, single-movie and multi-movie taste profile modes, swipe deck, mood presets, genre/vote filters, sorting, comparison modal, watchlist, and shareable URL hash state.
- **Hybrid Recommendation Engine**:
  - `src/lib/recommender.js`: Content-based TF-IDF + cosine similarity blended with IMDB weighted rating.
  - `src/lib/recommenderV2.js` + `src/data/collab.json`: Hybrid scoring combining min-max normalised content similarity, MovieLens item-item collaborative neighbour scores, SVD embeddings, quality, and popularity prior.
- **Analytics**: Live genre counts, top-rated movies, rating distribution histogram, and movies-per-decade chart.
- **Evaluation**: Held-out MovieLens rating evaluation table & chart (`Hit rate@10`, `NDCG@10`, `Recall@10`, `Coverage`) plus content-only offline proxy metrics.
- **Methodology & About**: Pipeline diagram with parallel content and collaborative filtering branches, hybrid scoring equation, tuned weights, limitations, implemented features, and future work.
- **Self-Tests (`/tests`)**: Live checks verifying both `recommender.js` and `recommenderV2.js`.
- **Optional Gemini Explanations**: Server-side `/api/gemini/explain` endpoint (OFF by default in the UI, hidden if no server key is configured).

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Optional: copy `.env.example` to `.env` and add `GEMINI_API_KEY` if you want to enable the optional server-side explanation toggle.
3. Start the dev server (port 3000):
   ```bash
   npm run dev
   ```
4. Type-check and build for production:
   ```bash
   npm run lint
   npm run build
   npm start
   ```

## Data Credits

- Movie metadata: TMDB 5000 Movie Dataset (Kaggle). This product uses data derived from TMDB but is not endorsed or certified by TMDB.
- Collaborative filtering ratings research: MovieLens by GroupLens, University of Minnesota (Harper & Konstan, 2015).
