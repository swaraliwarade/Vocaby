# Vocaby 🌍 — Learn. Practice. Speak.

**Vocaby** is a polished, AI-powered language learning web app that takes a learner from **absolute beginner to conversational level** through personalized lessons, interactive exercises, AI conversations, corrections, vocabulary reinforcement, adaptive quizzes and spaced review.

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm start          # serve the production build
```

## What's inside

- **Onboarding** — welcome → language (🇩🇪 German) → level (with a quick placement test) → goal → daily commitment.
- **Home dashboard** — progress bar, "continue learning" card, today's goals, stats (streak, XP, words, lessons).
- **Learn** — a structured, non-random curriculum. German ships with the full A1 track (3 modules, 23 lessons: greetings → introductions → numbers → age → countries → questions → family → food → drinks → routine → time → shopping → directions → pronouns → verbs → articles → word order → negation + module reviews).
- **Lesson player** — Learn → Understand → Examples → Smart review → Your Turn → Mini challenge → Progress (vocabulary/grammar/understanding scores + XP + next-lesson recommendation). Answer checking detects typos (Levenshtein) and accepts common variants.
- **AI Tutor chat** — answers at the learner's level, corrects with "You said / Better / Why", ends with practice prompts.
- **Practice** — 8 realistic roleplay scenarios (Café, Airport, Hotel, College, Shopping, Directions, Job Interview, Meeting Someone) in two modes: 🟢 Immersion (no interruptions, full feedback at the end) and 🔵 Learning (corrects after each reply).
- **Vocabulary** — mastery tracking (Learning / Familiar / Mastered) with example sentences and search/filter.
- **Smart review** — learned words are pulled back into later lessons, quizzes and the daily challenge (spaced recall).
- **Adaptive quiz** — generated from the learner's actual word pool, prioritizing weak/old words; results show skill breakdown and a recommended review.
- **Daily challenge** — one personalized challenge per day with requirements, XP and streak updates.
- **Progress** — skill bars (vocabulary, grammar, reading, writing, conversation), statistics and a 14-day activity chart.
- **Settings** — profile, language, level, goal, daily commitment, AI mode, reset.

## How the AI works

Two layers:

1. **Offline teaching engine** (`lib/engine.js`) — pure JS. Answer checking, quiz/challenge generation, review scheduling, conversation feedback heuristics and a rule-based tutor persona. Works with zero configuration, so the whole app is functional out of the box.
2. **Chat provider chain** (`lib/ai.js` + `pages/api/ai`) — the tutor chat, practice conversations and evaluation are handled by a real model with a carefully crafted teacher persona (level-aware, target-language-first, never shames, never over-explains, structured output). Providers are tried in order: **Claude** (`ANTHROPIC_API_KEY`) first, then **OpenAI chat** (`OPENAI_API_KEY`). If a key is missing, invalid or out of quota, that provider is marked failed and the chain moves on — the offline engine answers when every provider is unavailable.

```bash
# OpenAI (chat + embeddings):
export OPENAI_API_KEY=sk-...
# optional: export OPENAI_CHAT_MODEL=gpt-4o-mini
# optional: export EMBEDDING_MODEL=text-embedding-3-small

# Claude (alternative chat provider):
export ANTHROPIC_API_KEY=sk-ant-...
# optional: export ANTHROPIC_MODEL=claude-sonnet-4-20250514
```

`GET /api/ai/status` reports the active provider and model.

## RAG pipeline

Every tutor question is answered through a retrieval pipeline over the German curriculum **plus any PDFs you upload**:

| Step | Implementation |
|---|---|
| 1. Corpus | 23 lessons + a German grammar reference + 8 scenario scripts + **the German Wikibook** → 83 documents (`lib/rag/corpus.js`) |
| 2. Chunking | **500 tokens per chunk, 50 tokens overlap** (`lib/rag/chunker.js`) — the grammar reference splits into 5 chunks |
| 3. Embeddings | **text-embedding-3** via OpenAI when `OPENAI_API_KEY` is set; otherwise a local 1024-dim feature-hashing embedder so the pipeline never breaks (`lib/rag/embedder.js`) |
| 4. Store | Vector index with normalized embeddings, persisted to `.cache/vocaby-rag-index.json` and rebuilt when the corpus version changes (`lib/rag/index.js`) |
| 5. Search | **Cosine similarity, top 5 chunks** (`lib/rag/vectorStore.js`) |
| 6. Answer | Retrieved chunks are injected into the Claude system prompt as grounded context, with instructions to cite `[n]` inline (`lib/ai.js`) |
| 7. Streaming | **SSE streaming** — `/api/ai` streams `data: {delta}` events for both Claude and the offline engine; the chat UI renders tokens incrementally (`pages/tutor.js`) |
| 8. Citations | Answers end with `📖 From: Lesson 19 — Articles, Document: notes.pdf, German Wikibook — Lesson 1.03: Essen`; only strongly-relevant chunks (score threshold) are cited |

### Built-in textbook

The full **German Wikibook** (399 pages) ships with the app: `lib/rag/data/textbook-sections.json` holds the book pre-split into 51 named sections (lessons, vocab tables, grammar appendices), and `lib/rag/textbook.js` feeds them into the corpus. The book is chunked and embedded with everything else, so the tutor answers from it and cites real chapters ("German Wikibook — Lesson 1.01: Wie heißt du?"). The original PDF is bundled at `public/textbooks/German_Wikibook.pdf`. Rebuild the sections from a new PDF with `node scripts/extract-textbook.mjs <in.pdf> <out.txt> && node scripts/split-textbook.mjs <out.txt> lib/rag/data/textbook-sections.json`, then bump `CORPUS_VERSION` in `lib/rag/index.js`.

### PDF uploads (the full user-document flow)

Upload a PDF on the **📄 Library** page (`/library`). The upload endpoint (`pages/api/documents/upload.js`) runs the numbered pipeline:

1. **PDF uploaded** — raw body, `X-Filename` header, 12 MB cap
2. **Text extracted** — `pdf-parse` (`lib/rag/documents.js`)
3. **Chunked** — 500 tokens / 50 overlap (same chunker as the curriculum)
4. **Embedded** — `text-embedding-3` (or the local fallback)
5. **Stored** — **pgvector** when `DATABASE_URL` + `VOCABY_PG=1` are set (`lib/rag/documents.js` creates the `vector(1024)` tables with an HNSW cosine index); otherwise the local JSON vector cache `.cache/vocaby-docs.json`
6. **Searched** — cosine, top 5, merged with the curriculum index
7. **Answered** — Claude + context (or the offline engine, which quotes the matched document passage)

Ask the tutor "According to my document, …" and it cites `Document: <filename>`. A lexical-overlap fallback keeps document Q&A working offline when the local embedder can't bridge languages (real text-embedding-3 handles that semantically).

If a configured API key is missing, invalid or out of quota, the app **degrades gracefully**: Claude failures fall back to the offline teaching engine, and OpenAI embedding failures trip a circuit breaker that switches to the local embedder for the rest of the process — the pipeline keeps working and the status endpoint reports what's actually active.

Diagnostics: `POST /api/ai` with `{"mode":"debug-retrieve"}` returns the top-5 chunks with scores for any query. `GET /api/ai/status` reports the active embedder and storage backend. Generate a test PDF with `python3 scripts/make-test-pdf.py`.

```bash
# enable real pgvector storage (Postgres + pgvector extension required):
export DATABASE_URL=postgres://user:pass@localhost:5432/vocaby
export VOCABY_PG=1
```

## Architecture

- **Stack**: Next.js 14 (Pages Router), React 18, plain CSS design system (`styles/globals.css`), no UI framework.
- **State**: `lib/store.js` — a single localStorage document (`vocaby:state:v1`) holding profile, stats, words, weak concepts, lessons, quiz results and chat logs. All updates go through pure-ish updater functions.
- **Data**: `lib/data/curriculum.js` (4 languages), `lib/data/scenarios.js` (roleplays), `lib/data/languages.js` (metadata). Adding a language = adding a metadata entry + a curriculum.
- **Adding content**: lessons are plain objects `{ id, title, desc, note, vocab, examples, turn, grammar }` — the engine and UI consume them generically.

> Note: `prisma/` and `sql/` are leftovers from the original project template and are not used by the app.

## The product loop

**Assess → Teach → Practice → Correct → Remember → Adapt → Progress**

Vocaby tracks what you know, what you don't, what to learn next, how to practice it, whether you understood, and what needs review later — so the learner always feels the app genuinely understands their journey.
# Vocaby
