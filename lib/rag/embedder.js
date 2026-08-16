// Embeddings — text-embedding-3 via the OpenAI API when a key is configured,
// falling back to a deterministic local feature-hashing embedder so the pipeline
// always works. Both produce normalized vectors that cosine similarity can rank.

// Local fallback dimension (wider than text-embedding-3 to compensate for hashing collisions).
const DIM = 1024;

let openaiClient = null;
let openaiModel = null;
// Circuit breaker: once an OpenAI call fails (e.g. quota exhausted), fall back to
// the local embedder for the rest of the process instead of paying a failed API
// round-trip on every embed call.
let openaiFailed = false;

function getOpenAI() {
  if (typeof window !== 'undefined') return null; // server-only
  if (openaiFailed) return null;
  if (process.env.OPENAI_API_KEY && !openaiClient) {
    // lazy require to keep the browser bundle clean
    // eslint-disable-next-line global-require
    const OpenAI = require('openai').default;
    openaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    openaiModel = process.env.EMBEDDING_MODEL || 'text-embedding-3-small';
  }
  return openaiClient;
}

function hashString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h << 5) - h + str.charCodeAt(i);
    h |= 0;
  }
  return h;
}

const STOPWORDS = new Set([
  'der', 'die', 'das', 'den', 'dem', 'ein', 'eine', 'einen', 'einer', 'einem', 'und', 'oder', 'ist', 'sind',
  'ich', 'du', 'sie', 'er', 'wir', 'ihr', 'es', 'zu', 'mit', 'auf', 'aus', 'bei', 'von', 'für', 'in',
  'the', 'and', 'is', 'are', 'was', 'were', 'a', 'an', 'of', 'to', 'for', 'with', 'on', 'at', 'in', 'it',
  'i', 'you', 'your', 'my', 'me', 'we', 'they', 'he', 'she', 'this', 'that', 'these', 'those', 'what',
  'why', 'how', 'where', 'when', 'which', 'who', 'do', 'does', 'did', 'can', 'could', 'would', 'will',
  'not', 'no', 'so', 'be', 'have', 'has', 'been', 'say', 'said', 'please', 'please', 'bitte', 'danke',
]);

// Word-level tokens (stopwords removed) — reused by the lexical document fallback.
export function tokenizeWords(text) {
  return String(text)
    .toLowerCase()
    .split(/[^a-zäöüß0-9\u3040-\u30ff\u4e00-\u9fff]+/)
    .filter((w) => w.length > 1 && !STOPWORDS.has(w));
}

function tokenize(text) {
  const words = tokenizeWords(text);
  const grams = [];
  for (const w of words) {
    grams.push(w);
    if (w.length >= 4) {
      for (let i = 0; i + 3 <= w.length; i++) grams.push(w.slice(i, i + 3));
    }
  }
  // bigrams capture phrase-level signal (e.g. "der tisch", "die lampe")
  for (let i = 0; i + 1 < words.length; i++) grams.push(`${words[i]}_${words[i + 1]}`);
  return grams;
}

// Local deterministic embedder (lexical feature hashing + char 3-grams).
export function localEmbed(text) {
  const vec = new Float64Array(DIM);
  for (const tok of tokenize(text)) {
    const h = hashString(tok);
    const idx = Math.abs(h) % DIM;
    vec[idx] += h < 0 ? -1 : 1;
  }
  let norm = 0;
  for (let i = 0; i < DIM; i++) norm += vec[i] * vec[i];
  norm = Math.sqrt(norm) || 1;
  for (let i = 0; i < DIM; i++) vec[i] /= norm;
  return Array.from(vec);
}

// Async embed with automatic fallback. Never throws on missing keys.
export async function embed(text) {
  const client = getOpenAI();
  if (client) {
    try {
      const res = await client.embeddings.create({
        model: openaiModel,
        input: String(text).slice(0, 8000),
      });
      return res.data[0].embedding;
    } catch (err) {
      console.error('OpenAI embedding failed, using local embedder:', err.message);
      // Only trip the breaker on permanent-ish failures (bad key / quota);
      // transient 5xx/network errors fall back per-call and are retried later.
      if (err && (err.status === 401 || err.status === 403 || err.status === 429)) {
        openaiFailed = true;
      }
    }
  }
  return localEmbed(String(text));
}

export function embeddingSource() {
  return getOpenAI() ? `text-embedding-3 (${openaiModel})` : 'local hashing embedder (fallback)';
}

// Cosine similarity between two vectors.
export function cosine(a, b) {
  const len = Math.min(a.length, b.length);
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}
