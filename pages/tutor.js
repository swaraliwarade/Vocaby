import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import Layout from '@/components/Layout';
import RichText from '@/components/RichText';
import { useVocaby } from '@/lib/useVocaby';
import { LANGUAGES } from '@/lib/data/languages';
import * as store from '@/lib/store';

export default function Tutor() {
  const { state, loading, set, aiAvailable } = useVocaby();
  const router = useRouter();
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [streaming, setStreaming] = useState(null); // { text, sources } while streaming
  const bodyRef = useRef(null);

  useEffect(() => {
    if (!loading && (!state || !state.profile || !state.profile.onboarded)) router.replace('/');
  }, [loading, state, router]);

  const logLen = state && state.tutorLog ? state.tutorLog.length : 0;
  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [logLen, busy, streaming && streaming.text.length]);

  if (loading || !state || !state.profile || !state.profile.onboarded) return null;

  const lang = state.profile.language;
  const L = LANGUAGES[lang];
  const log = state.tutorLog || [];

  async function send(text) {
    const message = (text || input).trim();
    if (!message || busy) return;
    setInput('');
    set((s) => store.appendTutor(s, 'user', message));
    setBusy(true);
    setStreaming({ text: '', sources: [] });

    let full = '';
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'tutor',
          profile: state.profile,
          state,
          messages: [...log, { role: 'user', text: message }],
        }),
      });
      if (!res.ok || !res.body) throw new Error('bad response');

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop();
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data: ')) continue;
          const payload = trimmed.slice(6);
          if (payload === '[DONE]') continue;
          try {
            const data = JSON.parse(payload);
            if (typeof data.delta === 'string') {
              full += data.delta;
              setStreaming((s2) => ({ text: full, sources: s2 ? s2.sources : [] }));
            }
            if (data.sources) setStreaming((s2) => ({ text: s2 ? s2.text : '', sources: data.sources }));
          } catch {
            /* partial frame — ignore */
          }
        }
      }
      if (full) set((s) => store.appendTutor(s, 'ai', full));
      else set((s) => store.appendTutor(s, 'ai', 'Hmm, I lost my words there — could you repeat that?'));
    } catch {
      set((s) => store.appendTutor(s, 'ai', 'Sorry, something went wrong on my end. Try again?'));
    }
    setStreaming(null);
    setBusy(false);
  }

  const suggestions = [
    'Why is it "der Tisch" but "die Lampe"?',
    'How do I say "I am studying computer engineering"?',
    'What\u2019s the difference between Guten Morgen and Guten Tag?',
    'Explain the articles to me',
    'Correct this: "Ich bin heiße Alex."',
    'I know nothing about this language — where do I start?',
  ];

  return (
    <Layout active="/tutor">
      <div className="row between wrap mb16">
        <div>
          <h1 className="page-title">🧑‍🏫 AI Tutor</h1>
          <p className="page-sub">
            Ask anything about {L.name}. Vocaby retrieves your lessons and answers with sources.
          </p>
        </div>
        <div className="row wrap">
          <span className="pill gray">{aiAvailable ? '✨ AI mode' : '🧠 Offline engine'}</span>
          <button className="btn sm ghost" onClick={() => set((s) => store.clearTutor(s))}>
            Clear chat
          </button>
        </div>
      </div>

      <div className="chat-shell">
        <div className="chat-head">
          <div className="avatar" style={{ background: 'linear-gradient(135deg,#2EC4A0,#5B8DEF)' }}>🧑‍🏫</div>
          <div>
            <b>Vocaby</b>
            <div className="small soft">Your {L.name} teacher · RAG-grounded answers with citations</div>
          </div>
        </div>

        <div className="chat-body" ref={bodyRef}>
          {log.length === 0 && !streaming && (
            <div className="msg ai">
              <RichText
                text={`Hallo! 👋 I'm Vocaby, your ${L.flag} ${L.name} tutor.

Ask me anything — why a rule works, how to say something, or what to practice next. I search your curriculum (the top 5 most relevant lessons by vector similarity) and answer with citations you can check.

Here are a few things people usually ask me:`}
              />
              <div className="row wrap mt8" style={{ gap: 6 }}>
                {suggestions.slice(0, 4).map((s) => (
                  <button key={s} className="btn sm ghost" onClick={() => send(s)} style={{ fontSize: 12.5 }}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {log.map((m, i) => (
            <div key={i} className={`msg ${m.role === 'user' ? 'user' : 'ai'}`}>
              {m.role === 'ai' && <span className="msg-meta ai-name">Vocaby</span>}
              {m.role === 'ai' ? <RichText text={m.text} /> : <>{m.text}</>}
            </div>
          ))}

          {streaming && (
            <div className="msg ai">
              <span className="msg-meta ai-name">Vocaby</span>
              <RichText text={streaming.text || '…'} />
              {busy && streaming.text === '' && (
                <span className="typing" style={{ padding: 0 }}>
                  <i /><i /><i />
                </span>
              )}
            </div>
          )}

          {busy && !streaming && (
            <div className="msg ai typing">
              <i /><i /><i />
            </div>
          )}
        </div>

        <div className="chat-input">
          <textarea
            rows={1}
            placeholder={`Ask something in English or try ${L.name}…`}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
          />
          <button className="btn" disabled={!input.trim() || busy} onClick={() => send()}>
            ➤
          </button>
        </div>
      </div>
    </Layout>
  );
}
