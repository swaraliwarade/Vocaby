// Vector store — embeddings stored per chunk, cosine similarity search, top-k.

import { cosine } from '@/lib/rag/embedder';

// Returns the top k chunks by cosine similarity with the query embedding.
export function searchTopK(index, queryEmbedding, k = 5) {
  const scored = index.chunks.map((chunk, i) => ({
    chunk,
    score: cosine(queryEmbedding, index.embeddings[i]),
  }));
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, k).map((s) => ({ ...s, score: Number(s.score.toFixed(4)) }));
}
