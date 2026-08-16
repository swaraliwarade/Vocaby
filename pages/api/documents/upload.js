import { ingestDocument } from '@/lib/rag/documents';

export const config = { api: { bodyParser: false } };

const MAX_BYTES = 12 * 1024 * 1024;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const filename = String(req.headers['x-filename'] || 'document.pdf').replace(/[\\/:*?"<>|]/g, '_');
    const parts = [];
    for await (const chunk of req) {
      parts.push(chunk);
      if (parts.reduce((s, c) => s + c.length, 0) > MAX_BYTES) {
        return res.status(413).json({ ok: false, error: 'File too large (max 12 MB)' });
      }
    }
    const buffer = Buffer.concat(parts);
    if (!buffer.length) return res.status(400).json({ ok: false, error: 'Empty upload' });

    const doc = await ingestDocument(buffer, filename);
    return res.json({ ok: true, doc });
  } catch (err) {
    console.error('[upload] failed:', err.message);
    return res.status(400).json({ ok: false, error: err.message });
  }
}
