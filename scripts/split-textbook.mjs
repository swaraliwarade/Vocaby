// Split the extracted German Wikibook text into named sections, so citations can
// point at real chapters ("German Wikibook — Lesson 1.03: Essen").
// Usage: node scripts/split-textbook.mjs <input.txt> <output.json>
import fs from 'fs';

const [, , input, output] = process.argv;
if (!input || !output) {
  console.error('Usage: node scripts/split-textbook.mjs <input.txt> <output.json>');
  process.exit(1);
}

const raw = fs.readFileSync(input, 'utf8');
const lines = raw.split('\n');

// 1. Content window: from the first real lesson header to the Contributors chapter.
const start = lines.findIndex((l) => /^Lesson 1\.00/.test(l));
const end = lines.findIndex((l) => /^Contributors$/.test(l));
if (start === -1) throw new Error('content start not found');
const window = lines.slice(start, end === -1 ? lines.length : end);

// Header patterns.
// - Lesson/Section/LEVEL headers only split at their FIRST occurrence (later repeats are page headers).
// - Vocabulary table markers split every time (each marks a distinct vocab page).
const HEADER_DEDUPE = /^(Lesson \d+\.\d+ |Lesson [IVX]+\.\d+|Section \d+\.\d+ |LEVEL )/;
const HEADER_EVERY = /^(Vocabulary$|German meaning \(in English\)|Weather$|Weather Wetter$|The Meal Das Essen$|The Bill Die Rechnung$|The Mall Einkaufszentrum$|Freizeit$|Kleidung$|Homework Hausaufgaben$|Television Fernsehen$|Electronics Elektronik$|Bedding Bettwäsche$)/;

// 2. Walk lines, building sections.
const sections = [];
let cur = null;
const seen = new Set();
for (const line of window) {
  const trimmed = line.trim();
  // Drop standalone page-header/noise lines.
  if (/^(German|Contents|-{2,}|\d+)$/.test(trimmed)) continue;

  if (HEADER_DEDUPE.test(line) || HEADER_EVERY.test(trimmed)) {
    if (HEADER_DEDUPE.test(line) && seen.has(line)) {
      // repeated page header — skip (content continues in current section)
      continue;
    }
    seen.add(line);
    if (cur) sections.push(cur);
    cur = { title: trimmed, text: [] };
  } else if (cur) {
    cur.text.push(line);
  }
  // lines before the first header are dropped
}
if (cur) sections.push(cur);

// 3. Merge tiny fragments (repeated headers / orphaned lines) into the previous section.
const merged = [];
for (const s of sections) {
  const text = s.text.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!text) continue;
  if (text.length < 150 && merged.length) {
    merged[merged.length - 1].text += '\n\n' + text;
  } else {
    merged.push({ title: s.title, text });
  }
}

// 4. Write out.
fs.writeFileSync(output, JSON.stringify(merged, null, 0));
let totalChars = 0;
for (const s of merged) totalChars += s.text.length;
console.log(`sections: ${merged.length}`);
console.log(`total chars: ${totalChars}`);
console.log(`est. tokens: ${Math.ceil(totalChars / 4)}`);
console.log('sample titles:');
merged.slice(0, 12).forEach((s) => console.log(' -', s.title, `(${s.text.length} chars)`));
console.log('...');
merged.slice(-6).forEach((s) => console.log(' -', s.title, `(${s.text.length} chars)`));
