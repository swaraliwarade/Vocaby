// Built-in textbook: the German Wikibook (English-language guide to German),
// pre-split into named sections so citations can point at real chapters.
// The sections are chunked + embedded with the rest of the corpus at index time;
// this module only supplies the source text.
// The JSON is imported (bundled) rather than read from disk at runtime, so the
// sections always ship inside the serverless function on Vercel.

import sectionsData from '@/lib/rag/data/textbook-sections.json';

// Sections whose extracted text is huge (the book's back half has no clean
// chapter headers) get a neutral title instead of an accidental lesson number.
const MAX_TITLE_CHARS = 30000;
const FALLBACK_TITLE = 'Advanced Reader (Levels II–V)';

let cache = null;

export function textbookSections() {
  if (cache) return cache;
  cache = sectionsData.map((s, i) => {
    const title = s.text.length > MAX_TITLE_CHARS ? FALLBACK_TITLE : s.title;
    return {
      id: `textbook:${i + 1}`,
      meta: { type: 'textbook', title: `German Wikibook — ${title}` },
      text: s.text,
    };
  });
  return cache;
}

export function textbookStats() {
  const sections = textbookSections();
  const chars = sections.reduce((n, s) => n + s.text.length, 0);
  return {
    title: 'German Wikibook',
    sections: sections.length,
    chars,
    tokens: Math.ceil(chars / 4),
    chunks: Math.max(1, Math.ceil(chars / 4 / 450)), // ~450 net tokens per 500-token chunk
  };
}
