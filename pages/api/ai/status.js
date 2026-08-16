import { aiAvailable, chatProvider, chatModel } from '@/lib/ai';
import { ragInfo } from '@/lib/rag';

export default async function handler(req, res) {
  const rag = await ragInfo().catch(() => ({}));
  return res.json({ available: aiAvailable(), provider: chatProvider(), model: chatModel(), rag });
}
