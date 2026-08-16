// RAG pipeline orchestration:
//   documents → chunk (500 tokens / 50 overlap) → embed → store → cosine top-5 → retrieved context
// The index is built lazily on first use and cached to disk so it is built once.

import fs from 'fs';
import path from 'path';
import { chunkText } from '@/lib/rag/chunker';
import { embed, embeddingSource } from '@/lib/rag/embedder';
import { searchTopK } from '@/lib/rag/vectorStore';
import { buildDocuments } from '@/lib/rag/corpus';
import { documentChunks, docCount, pgConfigured, lexicalDocSearch } from '@/lib/rag/documents';
import { textbookSections, textbookStats } from '@/lib/rag/textbook';

const CORPUS_VERSION = 5;
const CACHE_DIR = path.join(process.cwd(), '.cache');
const CACHE_FILE = path.join(CACHE_DIR, 'vocaby-rag-index.json');

let indexPromise = null;

export async function ragInfo() {
  const docs = await docCount().catch(() => 0);
  return {
    chunkTokens: 500,
    overlapTokens: 50,
    embedding: embeddingSource(),
    similarity: 'cosine',
    contextWindow: 'top 5 chunks',
    streaming: 'SSE',
    citations: true,
    corpusVersion: CORPUS_VERSION,
    storage: pgConfigured() ? 'pgvector' : 'local vector store',
    documents: docs,
    textbook: textbookStats(),
  };
}

async function buildIndex() {
  const docs = buildDocuments();

  // Chunk each document (500-token chunks, 50-token overlap).
  const chunks = [];
  for (const doc of docs) {
    const pieces = chunkText(doc.text, { chunkTokens: 500, overlapTokens: 50 });
    pieces.forEach((text, i) => {
      chunks.push({
        id: `${doc.id}#${i}`,
        text,
        meta: doc.meta,
        documentId: doc.id,
      });
    });
  }

  // Embed everything (text-embedding-3 when available, local fallback otherwise).
  const embeddings = [];
  for (const chunk of chunks) {
    embeddings.push(await embed(chunk.text));
  }

  const index = { version: CORPUS_VERSION, builtAt: Date.now(), chunks, embeddings };
  try {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    fs.writeFileSync(CACHE_FILE, JSON.stringify(index));
  } catch (err) {
    console.error('Could not cache RAG index:', err.message);
  }
  console.log(`[rag] indexed ${chunks.length} chunks from ${docs.length} documents (${embeddingSource()})`);
  return index;
}

export function ensureIndex() {
  if (!indexPromise) {
    indexPromise = (async () => {
      // Reuse a cached index when the corpus hasn't changed.
      try {
        if (fs.existsSync(CACHE_FILE)) {
          const cached = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8'));
          if (cached.version === CORPUS_VERSION && Array.isArray(cached.chunks) && cached.chunks.length) {
            console.log(`[rag] loaded ${cached.chunks.length} chunks from cache`);
            return cached;
          }
        }
      } catch {
        /* rebuild */
      }
      return buildIndex();
    })();
  }
  return indexPromise;
}

// Retrieve the top-k most relevant chunks for a query — across the curriculum AND
// any user-uploaded PDF documents. Cosine search first; a lexical overlap fallback
// guarantees document chunks surface even when the local embedder can't bridge
// languages (real text-embedding-3 handles that semantically).
export async function retrieve(query, k = 5) {
  const [index, docs] = await Promise.all([ensureIndex(), documentChunks()]);
  const chunks = [...index.chunks, ...docs.chunks];
  const embeddings = [...index.embeddings, ...docs.embeddings];
  if (!chunks.length) return [];
  const queryEmbedding = await embed(String(query || ''));
  const results = searchTopK({ chunks, embeddings }, queryEmbedding, k);
  const hasDoc = results.some((r) => r.chunk.meta && r.chunk.meta.type === 'document');
  if (!hasDoc && docs.chunks.length) {
    const lexical = await lexicalDocSearch(query, 2);
    for (const lr of lexical) {
      if (!results.some((r) => r.chunk.id === lr.chunk.id)) results.push(lr);
    }
    results.sort((a, b) => b.score - a.score);
    results.length = Math.min(results.length, k);
  }
  return results;
}

// Format retrieved chunks as numbered context with citations for a prompt.
export function formatContext(results) {
  if (!results || !results.length) return '';
  return (
    'RETRIEVED CONTEXT (ground your answer in these — cite them as [n] where you use them):\n' +
    results
      .map((r, i) => {
        const meta = r.chunk.meta || {};
        return `[${i + 1}] ${meta.title || 'Source'} (similarity ${r.score})\n${r.chunk.text}`;
      })
      .join('\n\n---\n\n')
  );
}

export function sourceList(results, limit = 5) {
  if (!results || !results.length) return [];
  const seen = new Set();
  const out = [];
  for (const r of results) {
    const title = r.chunk.meta && r.chunk.meta.title;
    if (title && !seen.has(title)) {
      seen.add(title);
      out.push(title);
    }
    if (out.length >= limit) break;
  }
  return out;
}
