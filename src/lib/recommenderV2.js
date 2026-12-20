// CineMatch v2: hybrid recommender = content (TF-IDF, from recommender.js) + collaborative signals
// learned offline from MovieLens ratings (collab.json) + quality + popularity prior.
// recommender.js is unchanged; this file only adds hybridRecommend().
const mm = a => { let lo = Infinity, hi = -Infinity; for (const x of a) { if (x < lo) lo = x; if (x > hi) hi = x; } return [lo, hi - lo || 1]; };

function contentScores(model, liked, disliked) {
  const p = new Map();
  const add = (i, wt) => model.vecs[i].forEach((x, w) => p.set(w, (p.get(w) || 0) + wt * x));
  liked.forEach(i => add(i, 1 / liked.length));
  disliked.forEach(i => add(i, -0.5 / disliked.length));
  const out = new Float32Array(model.movies.length);
  model.vecs.forEach((v, i) => { let s = 0; const [a, b] = p.size < v.size ? [p, v] : [v, p]; a.forEach((x, w) => { const y = b.get(w); if (y) s += x * y; }); out[i] = s; });
  return out;
}
function neighbourScores(table, n, liked, disliked) {
  const out = new Float32Array(n);
  const add = (i, wt) => { const [ids, sc] = table[i] || [[], []]; for (let j = 0; j < ids.length; j++) out[ids[j]] += wt * sc[j] / 1000; };
  liked.forEach(i => add(i, 1 / liked.length));
  disliked.forEach(i => add(i, -0.5 / disliked.length));
  return out;
}

// mode: "accuracy" (best hit-rate), "discovery" (more variety), or "content" (original behaviour via weights)
export function hybridRecommend(model, collab, liked, { disliked = [], k = 8, mode = "accuracy", genre = null, minVotes = 0, weights = null } = {}) {
  const N = model.movies.length, w = weights || collab.weights[mode] || collab.weights.accuracy;
  const skip = new Set([...liked, ...disliked]);
  const ok = i => !skip.has(i) && model.movies[i].v >= minVotes && (!genre || model.movies[i].g.includes(genre));
  const comps = {
    content: contentScores(model, liked, disliked),
    cf: neighbourScores(collab.cf, N, liked, disliked),
    svd: neighbourScores(collab.svd, N, liked, disliked),
    q: model.quality,
    pop: collab.pop.map(x => x / 1000),
  };
  const score = new Float32Array(N), cand = [];
  for (let i = 0; i < N; i++) if (ok(i)) cand.push(i);
  for (const key of Object.keys(w)) {
    if (!w[key]) continue;
    const arr = comps[key], [lo, span] = mm(cand.map(i => arr[i]));
    for (const i of cand) score[i] += w[key] * (arr[i] - lo) / span;
  }
  return cand.sort((a, b) => score[b] - score[a]).slice(0, k).map(i => ({
    ...model.movies[i], index: i, score: score[i],
    similarity: Math.max(0, comps.content[i]),
    parts: { content: comps.content[i], collab: comps.cf[i] + comps.svd[i], quality: model.quality[i] },
  }));
}
