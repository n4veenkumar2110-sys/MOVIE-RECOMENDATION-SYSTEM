const STOP = new Set("a an the and or but if of to in on at by for with from as is are was were be been it its this that these those he she they his her their him them who whom which what when where while after before into out up down over under again then than so not no nor too very can will just do does did has have had i you we our your my me about against between through during above below off own same other some such only more most".split(" "));

export function tokenize(text) {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(w => w.length > 2 && !STOP.has(w));
}
const squash = s => s.toLowerCase().replace(/[^a-z0-9]/g, "");

export function buildModel(movies) {
  const docs = movies.map(m => {
    const t = tokenize(m.o);
    m.g.forEach(g => { for (let i = 0; i < 3; i++) t.push(squash(g)); });
    m.k.forEach(k => { for (let i = 0; i < 2; i++) t.push(squash(k)); });
    return t;
  });
  const df = new Map();
  docs.forEach(d => new Set(d).forEach(w => df.set(w, (df.get(w) || 0) + 1)));
  const N = docs.length;
  const idf = new Map([...df].map(([w, c]) => [w, Math.log((1 + N) / (1 + c)) + 1]));
  const vecs = docs.map(d => {
    const tf = new Map();
    d.forEach(w => tf.set(w, (tf.get(w) || 0) + 1));
    const v = new Map();
    let norm = 0;
    tf.forEach((c, w) => { const x = (1 + Math.log(c)) * idf.get(w); v.set(w, x); norm += x * x; });
    norm = Math.sqrt(norm) || 1;
    v.forEach((x, w) => v.set(w, x / norm));
    return v;
  });
  const C = movies.reduce((s, m) => s + m.r, 0) / N;
  const sorted = movies.map(m => m.v).sort((a, b) => a - b);
  const mVotes = sorted[Math.floor(0.7 * (N - 1))];
  const wr = movies.map(m => (m.v / (m.v + mVotes)) * m.r + (mVotes / (m.v + mVotes)) * C);
  const lo = Math.min(...wr), hi = Math.max(...wr);
  const quality = wr.map(x => (x - lo) / (hi - lo));
  return { movies, vecs, quality };
}

const dot = (a, b) => { if (a.size > b.size) [a, b] = [b, a]; let s = 0; a.forEach((x, w) => { const y = b.get(w); if (y) s += x * y; }); return s; };

function profileVector(model, liked, disliked) {
  const p = new Map();
  const add = (i, wt) => model.vecs[i].forEach((x, w) => p.set(w, (p.get(w) || 0) + wt * x));
  liked.forEach(i => add(i, 1 / liked.length));
  disliked.forEach(i => add(i, -0.5 / disliked.length));
  let n = 0; p.forEach(x => n += x * x); n = Math.sqrt(n) || 1;
  p.forEach((x, w) => p.set(w, x / n));
  return p;
}

export function recommend(model, liked, { disliked = [], k = 8, alpha = 0.8, genre = null, minVotes = 0 } = {}) {
  const p = profileVector(model, liked, disliked);
  const skip = new Set([...liked, ...disliked]);
  const out = [];
  model.movies.forEach((m, i) => {
    if (skip.has(i) || m.v < minVotes || (genre && !m.g.includes(genre))) return;
    const sim = Math.max(0, dot(p, model.vecs[i]));
    out.push({ ...m, index: i, similarity: sim, score: alpha * sim + (1 - alpha) * model.quality[i] });
  });
  return out.sort((a, b) => b.score - a.score).slice(0, k);
}
