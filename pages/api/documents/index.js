import { listDocuments, removeDocument } from '@/lib/rag/documents';

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      return res.json({ docs: await listDocuments() });
    }
    if (req.method === 'DELETE') {
      const { id } = req.body || {};
      if (!id) return res.status(400).json({ ok: false, error: 'Missing id' });
      const removed = await removeDocument(id);
      return res.json({ ok: removed });
    }
    res.setHeader('Allow', 'GET, DELETE');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('[documents] error:', err.message);
    return res.status(500).json({ error: err.message });
  }
}
