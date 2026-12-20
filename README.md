# CineMatch

CineMatch is a browser-based hybrid movie recommender combining TF-IDF content similarity, MovieLens collaborative filtering signals, and audience quality scores over the TMDB 5000 movie dataset (4,799 movies).

## Features

- **Discover**: Search autocomplete with keyboard navigation, single-movie and multi-movie taste profile modes, interactive **Recommendation engine** selector (**Smart**, **Discovery**, and **Content only**), alpha tuning slider (for Content only), swipe deck, mood presets, genre/vote filters, sorting, side-by-side comparison modal, local watchlist, and shareable URL hash state (including selected engine).
- **Analytics**: Live genre counts, top-rated movies (minimum 1,000 votes), rating distribution histogram, and movies-per-decade chart.
- **Evaluation**: Held-out MovieLens rating evaluation table & chart (`Hit rate@10`, `NDCG@10`, `Recall@10`, `Coverage`) alongside content-only offline proxy metrics.
- **Methodology & About**: Pipeline diagram showing parallel content and collaborative filtering branches merging into the hybrid re-ranker, scoring equation, tuned weights, limitations, implemented features, and future work.
- **Self-Tests (`/tests`)**: Live verification suite testing both `recommender.js` and `recommenderV2.js`.
- **Optional Gemini Explanations**: Server-side `/api/gemini/explain` endpoint (OFF by default in the UI and hidden if no API key is configured).

## How It Works

1. **Content branch (`src/lib/recommender.js`)**: Builds a token soup from each movie's overview, genres (×3), and keywords (×2) using stop-word removal, sublinear TF, smooth IDF, and L2-normalised sparse vectors. Cosine similarity is computed as a sparse dot product against the user's liked/disliked taste vector, blended with min-max normalised IMDB weighted rating (`WR = v/(v+m)*R + m/(v+m)*C`).
2. **Collaborative branch (`src/data/collab.json`)**: Precomputed offline from MovieLens ratings (610 users, 2,285 matched films) providing item-item neighbour similarity (`cf`), SVD embedding neighbours (`svd`), and a popularity prior (`pop`).
3. **Hybrid re-ranker (`src/lib/recommenderV2.js`)**: Combines min-max normalised content similarity, collaborative neighbour score, SVD score, quality, and popularity using weights tuned on validation users:
   - **Smart (Accuracy mode, default)**: `content: 0.60, cf: 0.60, svd: 0.40, q: 0.00, pop: 0.20`
   - **Discovery mode**: `content: 0.20, cf: 0.00, svd: 0.40, q: 0.05, pop: 0.00`
   - Movies without collaborative data automatically fall back to content and quality.

## Evaluation Results

### Held-out rating evaluation (MovieLens)

610 MovieLens users, last 20% of each user's liked movies held out, weights tuned on half the users and tested on 275 unseen users.

| Model | Hit rate@10 | NDCG@10 | Recall@10 | Coverage |
| --- | ---: | ---: | ---: | ---: |
| Popularity only | 36.0% | 0.091 | 0.064 | 1.5% |
| Current engine (TF-IDF + quality) | 16.0% | 0.029 | 0.026 | 14.7% |
| TF-IDF content only | 8.4% | 0.018 | 0.017 | 15.0% |
| Item-item collaborative filtering | 43.6% | 0.115 | 0.089 | 4.9% |
| SVD embeddings | 38.2% | 0.077 | 0.063 | 18.0% |
| Hybrid, Accuracy mode (default) | 48.7% | 0.138 | 0.107 | 6.6% |
| Hybrid, Discovery mode | 42.9% | 0.111 | 0.083 | 12.1% |

> Accuracy mode lifts the hit rate but concentrates recommendations on popular films; Discovery mode trades some accuracy for variety. Only 2,285 movies have collaborative data; others fall back to content and quality.

## Install & Run

```bash
npm install
npm run dev
```

For type-checking and production builds:

```bash
npm run lint
npm run build
npm start
```

The app runs on `http://localhost:3000`.

## Optional `GEMINI_API_KEY` Setup

The app works completely without any API key. To optionally enable the **"Explain with Gemini (free tier)"** toggle:

1. Copy `.env.example` to `.env`.
2. Set `GEMINI_API_KEY` on the server side only (never prefix with `VITE_` or put it in client code).
3. Restart the server. The toggle stays OFF by default and is automatically hidden if no key is configured.

## Data Credits & Disclaimer

- **Movie metadata**: TMDB 5000 Movie Dataset (Kaggle). This product uses data derived from TMDB but is not endorsed or certified by TMDB.
- **Ratings research**: MovieLens by GroupLens, University of Minnesota (Harper & Konstan, 2015).
