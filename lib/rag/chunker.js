// Chunking — 500 tokens per chunk, 50 tokens of overlap between adjacent chunks.
// Works on whole documents and on sectioned content (each section is chunked
// independently so citations stay per-lesson).

// Rough token estimate: ~4 characters per token for Latin script, 1 per CJK character.
export function estimateTokens(text) {
  const cjk = (String(text).match(/[\u3040-\u30ff\u4e00-\u9fff]/g) || []).length;
  const other = String(text).length - cjk;
  return Math.ceil(other / 4) + cjk;
}

// Split a single document into chunks of ~chunkTokens with ~overlapTokens of overlap.
export function chunkText(text, { chunkTokens = 500, overlapTokens = 50 } = {}) {
  const segments = String(text || '')
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (segments.length === 0) return [];

  const chunks = [];
  let current = [];
  let currentTokens = 0;

  const takeOverlap = (lines) => {
    // Re-seed the next chunk with the tail of the previous one (~overlapTokens).
    const tail = [];
    let tailTokens = 0;
    for (let i = lines.length - 1; i >= 0; i--) {
      const t = estimateTokens(lines[i]);
      if (tailTokens + t > overlapTokens && tail.length > 0) break;
      tail.unshift(lines[i]);
      tailTokens += t;
    }
    return { lines: tail, tokens: tailTokens };
  };

  for (const seg of segments) {
    const segTokens = estimateTokens(seg);
    if (current.length > 0 && currentTokens + segTokens > chunkTokens) {
      chunks.push(current.join('\n'));
      const overlap = takeOverlap(current);
      current = overlap.lines.slice();
      currentTokens = overlap.tokens;
    }
    current.push(seg);
    currentTokens += segTokens;
  }
  if (current.length) chunks.push(current.join('\n'));
  return chunks;
}
