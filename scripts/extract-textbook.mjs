// Extract text from a PDF using the project's pdf-parse, for pre-ingesting
// the German Wikibook as a built-in corpus source.
// Usage: node scripts/extract-textbook.mjs <input.pdf> <output.txt>
import fs from 'fs';
import { PDFParse } from 'pdf-parse';

const [, , input, output] = process.argv;
if (!input || !output) {
  console.error('Usage: node scripts/extract-textbook.mjs <input.pdf> <output.txt>');
  process.exit(1);
}

const buffer = fs.readFileSync(input);
const parser = new PDFParse({ data: new Uint8Array(buffer) });
const result = await parser.getText();
let text = (result.text || '')
  .replace(/^\s*-- \d+ of \d+ --\s*$/gm, '')   // page separators
  .replace(/[ \t]+/g, ' ')
  .trim();

fs.writeFileSync(output, text);
console.log(`pages: ${result.pages.length}`);
console.log(`chars: ${text.length}`);
const tokens = Math.ceil(text.length / 4);
console.log(`est. tokens (~4 chars/token): ${tokens}`);
console.log(`est. 500-token chunks: ${Math.ceil(tokens / 450)}`); // ~450 net tokens/chunk after overlap
