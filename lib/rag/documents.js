// User-document store — the "PDF uploaded" half of the RAG pipeline.
//   upload → pdf-parse extraction → chunk (500/50) → embed → store → searchable
// Storage is a local JSON cache by default; when DATABASE_URL + VOCABY_PG=1 are
// set, chunks/embeddings are persisted to Postgres with pgvector instead.

import fs from 'fs';
import path from 'path';
import { chunkText, estimateTokens } from '@/lib/rag/chunker';
import { embed, cosine, tokenizeWords } from '@/lib/rag/embedder';

const CACHE_DIR = path.join(process.cwd(), '.cache');
const CACHE_FILE = path.join(CACHE_DIR, 'vocaby-docs.json');
const STORE_VERSION = 1;

let storePromise = null;
let memory = null;

function emptyStore() {
  return { version: STORE_VERSION, docs: [] };
}

async function loadFromDisk() {
  try {
    if (fs.existsSync(CACHE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8'));
      if (parsed.version === STORE_VERSION && Array.isArray(parsed.docs)) return parsed;
    }
  } catch (err) {
    console.error('[docs] cache read failed:', err.message);
  }
  return emptyStore();
}

function persist() {
  try {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    fs.writeFileSync(CACHE_FILE, JSON.stringify(memory));
  } catch (err) {
    console.error('[docs] cache write failed:', err.message);
  }
}

export function ensureDocs() {
  if (!storePromise) {
    storePromise = (async () => {
      memory = await loadFromDisk();
      return memory;
    })();
  }
  return storePromise;
}

// ---- pgvector backend (opt-in: DATABASE_URL + VOCABY_PG=1) ----
let pgPool = null;
async function getPg() {
  if (pgPool) return pgPool;
  const { Pool } = await import('pg');
  pgPool = new Pool({ connectionString: process.env.DATABASE_URL });
  await pgPool.query('CREATE EXTENSION IF NOT EXISTS vector');
  await pgPool.query(`
    CREATE TABLE IF NOT EXISTS vocaby_docs (
      id TEXT PRIMARY KEY, filename TEXT, size_bytes INT, page_count INT,
      token_count INT, chunk_count INT, uploaded_at BIGINT
    )`);
  await pgPool.query(`
    CREATE TABLE IF NOT EXISTS vocaby_chunks (
      id TEXT PRIMARY KEY, doc_id TEXT, chunk_index INT, content TEXT,
      embedding vector(1024)
    )`);
  await pgPool.query('CREATE INDEX IF NOT EXISTS vocaby_chunks_hnsw ON vocaby_chunks USING hnsw (embedding vector_cosine_ops)');
  return pgPool;
}

export function pgConfigured() {
  return Boolean(process.env.DATABASE_URL && process.env.VOCABY_PG);
}

async function pgInsertDoc(doc) {
  const pool = await getPg();
  await pool.query('INSERT INTO vocaby_docs (id, filename, size_bytes, page_count, token_count, chunk_count, uploaded_at) VALUES ($1,$2,$3,$4,$5,$6,$7)', [
    doc.id, doc.filename, doc.size, doc.pageCount, doc.tokenCount, doc.chunkCount, doc.uploadedAt,
  ]);
  for (let i = 0; i < doc.chunks.length; i++) {
    const c = doc.chunks[i];
    const emb = doc.embeddings[i];
    await pool.query(
      'INSERT INTO vocaby_chunks (id, doc_id, chunk_index, content, embedding) VALUES ($1,$2,$3,$4,$5)',
      [c.id, doc.id, i, c.text, JSON.stringify(emb)]
    );
  }
}

async function pgDeleteDoc(id) {
  const pool = await getPg();
  await pool.query('DELETE FROM vocaby_chunks WHERE doc_id = $1', [id]);
  await pool.query('DELETE FROM vocaby_docs WHERE id = $1', [id]);
}

// ---- Ingest: the numbered pipeline steps ----

export async function ingestDocument(buffer, filename) {
  const store = await ensureDocs();

  // 2. Text extracted — pdf-parse
  let text;
  let pageCount = 0;
  try {
    const { PDFParse } = await import('pdf-parse');
    const parser = new PDFParse({ data: new Uint8Array(buffer) });
    const result = await parser.getText();
    pageCount = result.pages.length;
    text = (result.text || '')
      // strip pdf-parse's page separators ("-- 1 of 1 --")
      .replace(/^\s*-- \d+ of \d+ --\s*$/gm, '')
      .replace(/[ \t]+/g, ' ')
      .trim();
  } catch (err) {
    throw new Error(`Could not parse PDF "${filename}": ${err.message}`);
  }
  if (!text) throw new Error(`No extractable text found in "${filename}". Is it a scanned/image PDF?`);

  // 3. Chunked — 500 tokens, 50 overlap
  const pieces = chunkText(text, { chunkTokens: 500, overlapTokens: 50 });
  if (!pieces.length) throw new Error(`No chunkable content in "${filename}".`);

  // 4. Embedded
  const chunks = pieces.map((piece, i) => ({
    id: `doc:${filename}:${i}`,
    text: piece,
    meta: { type: 'document', documentId: filename, title: `Document: ${filename}` },
  }));
  const embeddings = [];
  for (const c of chunks) embeddings.push(await embed(c.text));

  const doc = {
    id: `doc:${Date.now()}`,
    filename,
    size: buffer.length,
    pageCount,
    tokenCount: estimateTokens(text),
    chunkCount: chunks.length,
    uploadedAt: Date.now(),
    chunks,
    embeddings,
  };

  // 5. Stored — pgvector when configured, otherwise the local vector cache
  if (pgConfigured()) {
    await pgInsertDoc(doc);
  }
  memory.docs.push(doc);
  persist();

  console.log(`[docs] ingested "${filename}": ${pageCount} pages, ${doc.tokenCount} tokens → ${chunks.length} chunks (${pgConfigured() ? 'pgvector' : 'local store'})`);
  return summary(doc);
}

export async function removeDocument(id) {
  const store = await ensureDocs();
  const idx = store.docs.findIndex((d) => d.id === id);
  if (idx === -1) return false;
  if (pgConfigured()) {
    try {
      await pgDeleteDoc(id);
    } catch (err) {
      console.error('[docs] pg delete failed:', err.message);
    }
  }
  store.docs.splice(idx, 1);
  persist();
  return true;
}

export function summary(doc) {
  return {
    id: doc.id,
    filename: doc.filename,
    size: doc.size,
    pageCount: doc.pageCount,
    tokenCount: doc.tokenCount,
    chunkCount: doc.chunkCount,
    uploadedAt: doc.uploadedAt,
  };
}

export async function listDocuments() {
  const store = await ensureDocs();
  return store.docs.map(summary);
}

// Flatten all document chunks + embeddings for merged retrieval.
export async function documentChunks() {
  const store = await ensureDocs();
  const chunks = [];
  const embeddings = [];
  for (const doc of store.docs) {
    doc.chunks.forEach((c, i) => {
      chunks.push(c);
      embeddings.push(doc.embeddings[i]);
    });
  }
  return { chunks, embeddings };
}

export async function docCount() {
  const store = await ensureDocs();
  return store.docs.length;
}

// Lexical fallback for the local embedder: rank document chunks by raw word
// overlap with the query, so document Q&A still works offline (and with
// same-language documents). Semantic text-embedding-3 makes this unnecessary.
export async function lexicalDocSearch(query, limit = 3) {
  const { chunks } = await documentChunks();
  if (!chunks.length) return [];
  const q = new Set(tokenizeWords(query));
  if (!q.size) return [];
  const scored = chunks
    .map((c) => {
      const words = tokenizeWords(c.text);
      let hits = 0;
      for (const w of words) if (q.has(w)) hits++;
      const ratio = hits / q.size;
      return { chunk: c, score: ratio };
    })
    .filter((r) => r.score > 0.25)
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}
