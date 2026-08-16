import {
  streamChat,
  chat,
  tutorSystemPrompt,
  practiceSystemPrompt,
  evaluateSystemPrompt,
  parseEvaluation,
  aiAvailable,
  withRetrievedContext,
} from '@/lib/ai';
import { offlineTutor, computeConversationFeedback } from '@/lib/engine';
import { getScenario } from '@/lib/data/scenarios';
import { retrieve, formatContext, sourceList, ragInfo } from '@/lib/rag';

export const config = { api: { bodyParser: { sizeLimit: '1mb' } } };

function sseHeaders(res) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
}

function sendEvent(res, payload) {
  res.write(`data: ${JSON.stringify(payload)}\n\n`);
}

function endStream(res, sources) {
  if (sources && sources.length) sendEvent(res, { sources });
  sendEvent(res, { done: true });
  res.end();
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const { mode, profile, state, messages, scenarioId, practiceMode, scriptEvents } = req.body || {};

    if (mode === 'status') {
      return res.json({ available: aiAvailable(), rag: await ragInfo() });
    }

    const lastUser = (messages || []).filter((m) => m.role === 'user').slice(-1)[0];
    const query = lastUser ? lastUser.text : '';

    if (mode === 'debug-retrieve') {
      const results = await retrieve(query, 5);
      return res.json({
        query,
        results: results.map((r) => ({
          score: r.score,
          title: r.chunk.meta && r.chunk.meta.title,
          id: r.chunk.id,
          preview: r.chunk.text.slice(0, 140),
        })),
      });
    }

    // ---- RAG retrieval: top-5 chunks by cosine similarity ----
    let retrieved = [];
    try {
      retrieved = await retrieve(query, 5);
    } catch (err) {
      console.error('[rag] retrieval failed:', err.message);
    }
    const context = formatContext(retrieved);
    const sources = sourceList(retrieved);

    // ---- Tutor: SSE stream (Claude when available, offline engine otherwise) ----
    if (mode === 'tutor') {
      sseHeaders(res);
      let streamedAny = false;
      if (aiAvailable()) {
        try {
          const system = withRetrievedContext(tutorSystemPrompt(profile, state), context);
          const full = await streamChat(profile, state, system, messages, (delta) => {
            streamedAny = true;
            sendEvent(res, { delta });
          });
          if (full) {
            endStream(res, sources);
            return;
          }
        } catch (err) {
          console.error('[ai] Chat failed, falling back to offline engine:', err.message);
          if (streamedAny) {
            endStream(res, sources); // partial reply already sent — don't double-answer
            return;
          }
        }
      }
      // Offline engine: grounded, cited, streamed over the same SSE channel.
      let text;
      // Direct document Q&A: if the question targets an uploaded PDF, answer from its chunks.
      const topDoc = retrieved.find((r) => r.chunk.meta && r.chunk.meta.type === 'document');
      const asksAboutDoc = /\b(document|pdf|according to|what does (it|the|my) (document|file|pdf) say|summarize|summary|uploaded)\b/i.test(query);
      if (topDoc && asksAboutDoc && !/how do i say|how to say|explain|why is it/i.test(query)) {
        text = `Here's what your document says (the ${topDoc.chunk.meta.title.replace('Document: ', '')} passage most relevant to your question):\n\n> ${topDoc.chunk.text}\n\nAsk me a follow-up and I'll look deeper into the document.`;
      } else {
        text = offlineTutor(state, query);
      }
      // Cite only chunks that are actually relevant (score near the best hit).
      const strong = retrieved
        .filter((r) => r.score >= Math.max(0.3, retrieved[0] ? retrieved[0].score * 0.75 : 0))
        .slice(0, 3);
      const cited = sourceList(strong);
      if (cited.length) text += `\n\n📖 From: ${[...new Set(cited)].join(', ')}`;
      // Stream in word-sized chunks so the client sees a natural typing effect.
      const words = text.split(/(?<=\s)/);
      let i = 0;
      const timer = setInterval(() => {
        if (i >= words.length) {
          clearInterval(timer);
          endStream(res, sources);
          return;
        }
        const chunk = words.slice(i, i + 3).join('');
        i += 3;
        sendEvent(res, { delta: chunk });
      }, 18);
      req.on('close', () => clearInterval(timer));
      return;
    }

    // ---- Practice: SSE stream the persona's next line ----
    if (mode === 'practice') {
      sseHeaders(res);
      if (aiAvailable()) {
        try {
          const scenario = getScenario(scenarioId);
          const system = withRetrievedContext(practiceSystemPrompt(profile, state, scenario, practiceMode), context);
          const full = await streamChat(profile, state, system, messages, (delta) => {
            sendEvent(res, { delta });
          });
          if (full) {
            endStream(res, sources);
            return;
          }
        } catch (err) {
          console.error('[ai] Chat practice failed, using scripted engine:', err.message);
        }
      }
      // scripted engines handle practice client-side; nothing to stream
      sendEvent(res, { delta: '' });
      endStream(res, []);
      return;
    }

    // ---- Evaluate: non-streaming JSON ----
    if (mode === 'evaluate') {
      const scenario = getScenario(scenarioId);
      if (aiAvailable()) {
        try {
          const text = await chat(profile, state, evaluateSystemPrompt(profile, state, scenario), messages);
          const parsed = parseEvaluation(text);
          if (parsed) return res.json({ source: 'claude', evaluation: parsed });
        } catch (err) {
          console.error('[ai] Chat evaluate failed, using offline evaluation:', err.message);
        }
      }
      return res.json({
        source: 'offline',
        evaluation: computeConversationFeedback(scriptEvents || [], scenario.scripts[profile?.language] || []),
      });
    }

    return res.json({ source: 'offline', text: "I'm here! What would you like to practice?" });
  } catch (err) {
    console.error('AI route error', err);
    try {
      res.write(`data: ${JSON.stringify({ delta: 'Sorry — something went wrong on my end. Try again?' })}\n\n`);
      res.write('data: [DONE]\n\n');
    } catch {
      /* stream already closed */
    }
    return res.end();
  }
}
