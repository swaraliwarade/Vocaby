import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import Layout from '@/components/Layout';
import RichText from '@/components/RichText';
import { useVocaby } from '@/lib/useVocaby';
import { getScenario } from '@/lib/data/scenarios';
import { LANGUAGES } from '@/lib/data/languages';
import { computeConversationFeedback } from '@/lib/engine';
import * as store from '@/lib/store';

export default function PracticePlayer() {
  const router = useRouter();
  const { id, mode: modeParam } = router.query;
  const { state, loading, set, aiAvailable } = useVocaby();

  const scenario = useMemo(() => (id ? getScenario(String(id)) : null), [id]);
  const script = useMemo(() => {
    if (!state || !state.profile || !scenario) return [];
    return scenario.scripts[state.profile.language] || [];
  }, [state, scenario]);

  const [practiceMode, setPracticeMode] = useState('immersion');
  const [messages, setMessages] = useState([]);
  const [stepIdx, setStepIdx] = useState(0);
  const [events, setEvents] = useState([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState('chat'); // chat | feedback
  const [feedback, setFeedback] = useState(null);
  const [saved, setSaved] = useState(false);
  const bodyRef = useRef(null);

  useEffect(() => {
    if (!loading && (!state || !state.profile || !state.profile.onboarded)) router.replace('/');
  }, [loading, state, router]);

  useEffect(() => {
    if (modeParam) setPracticeMode(String(modeParam));
  }, [modeParam]);

  useEffect(() => {
    if (!scenario || !script.length || messages.length) return;
    // AI opens the conversation
    setMessages([{ role: 'ai', text: script[0][0], english: script[0][1] }]);
  }, [scenario, script, messages.length]);

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [messages, busy]);

  if (loading || !state || !state.profile || !state.profile.onboarded) return null;
  if (!scenario || !script.length) {
    return (
      <Layout active="/practice">
        <p className="soft">Scenario not available for this language yet.</p>
        <Link href="/practice" className="btn mt16">← All scenarios</Link>
      </Layout>
    );
  }

  const L = LANGUAGES[state.profile.language];
  const role = scenario.role;

  function finishConversation(overrideEvents) {
    if (phase === 'feedback' || !state.profile) return;
    const evts = overrideEvents || events;
    setBusy(true);
    const finish = (fb) => {
      setFeedback(fb);
      setPhase('feedback');
      setBusy(false);
      if (!saved) {
        setSaved(true);
        set((s) => store.logPracticeSession(s, scenario.id, 3));
      }
    };
    if (aiAvailable) {
      fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'evaluate',
          profile: state.profile,
          state,
          scenarioId: scenario.id,
          messages: messages.map((m) => ({ role: m.role, text: m.text })),
          scriptEvents: evts,
        }),
      })
        .then((r) => r.json())
        .then((data) => {
          finish(data.evaluation || computeConversationFeedback(evts, script));
        })
        .catch(() => finish(computeConversationFeedback(evts, script)));
    } else {
      finish(computeConversationFeedback(evts, script));
    }
  }

  async function send() {
    const text = input.trim();
    if (!text || busy || phase !== 'chat') return;
    setInput('');
    const userMsg = { role: 'user', text };
    const wordCount = text.trim().split(/\s+/).length;

    if (aiAvailable) {
      setMessages((m) => [...m, userMsg]);
      setBusy(true);
      try {
        const res = await fetch('/api/ai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: 'practice',
            practiceMode,
            profile: state.profile,
            state,
            scenarioId: scenario.id,
            messages: [...messages, userMsg].map((m) => ({ role: m.role, text: m.text })),
          }),
        });
        // SSE stream
        let full = '';
        if (res.body) {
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
                if (typeof data.delta === 'string') full += data.delta;
              } catch {
                /* ignore partial */
              }
            }
          }
        }
        setMessages((m) => [...m, { role: 'ai', text: full.trim() || '…', english: '' }]);
        setEvents((e) => [...e, { matched: true, partial: false, wordCount }]);
      } catch {
        setMessages((m) => [...m, { role: 'ai', text: 'Sorry — could you repeat that?', english: '' }]);
      }
      setBusy(false);
      return;
    }

    // ---- offline scripted engine ----
    const step = script[Math.min(stepIdx, script.length - 1)];
    const expected = step[2] || [];
    const u = text.toLowerCase();
    const matched = expected.some((k) => u.includes(k.toLowerCase()));
    const partial = !matched && wordCount >= 2;
    setEvents((e) => [...e, { matched, partial, wordCount, userText: text }]);

    const nextMessages = [...messages, userMsg];

    if (matched) {
      const nextIdx = stepIdx + 1;
      if (nextIdx >= script.length) {
        // wrap up
        nextMessages.push({ role: 'ai', text: step[0], english: step[1] });
        setMessages(nextMessages);
        setStepIdx(nextIdx);
        setTimeout(() => finishConversation([...events, { matched, partial, wordCount, userText: text }]), 900);
        return;
      }
      const nxt = script[nextIdx];
      nextMessages.push({ role: 'ai', text: nxt[0], english: nxt[1] });
      setStepIdx(nextIdx);
      setMessages(nextMessages);
    } else if (practiceMode === 'learning') {
      // correct them, then continue the conversation
      nextMessages.push({
        role: 'ai',
        text: `You said: "${text}"
Better: ${step[0]}
Why: ${step[3] || 'Try using the key words from the scenario.'}

${script[Math.min(stepIdx + 1, script.length - 1)][0]}`,
        english: script[Math.min(stepIdx + 1, script.length - 1)][1],
      });
      setStepIdx((i) => Math.min(i + 1, script.length - 1));
      setMessages(nextMessages);
      if (stepIdx + 1 >= script.length) setTimeout(() => finishConversation([...events, { matched, partial, wordCount, userText: text }]), 1200);
    } else {
      // immersion: gentle re-prompt, don't advance
      nextMessages.push({
        role: 'ai',
        text: `(I couldn't quite catch that in ${L.name} — try again.)

💡 ${step[0]} — ${step[1]}`,
        english: '',
      });
      setMessages(nextMessages);
    }
  }

  if (phase === 'feedback' && feedback) {
    return (
      <Layout active="/practice">
        <FeedbackView
          feedback={feedback}
          scenario={scenario}
          onRetry={() => {
            setMessages([{ role: 'ai', text: script[0][0], english: script[0][1] }]);
            setEvents([]);
            setStepIdx(0);
            setPhase('chat');
            setSaved(false);
          }}
          onBack={() => router.push('/practice')}
        />
      </Layout>
    );
  }

  return (
    <Layout active="/practice">
      <div className="row between wrap mb16">
        <Link href="/practice" className="small soft">← All scenarios</Link>
        <div className="card flat row" style={{ padding: 6, gap: 4, background: 'var(--surface-2)' }}>
          <button
            className={`btn sm ${practiceMode === 'immersion' ? '' : 'ghost'}`}
            onClick={() => setPracticeMode('immersion')}
          >
            🟢 Immersion
          </button>
          <button
            className={`btn sm ${practiceMode === 'learning' ? '' : 'ghost'}`}
            onClick={() => setPracticeMode('learning')}
          >
            🔵 Learning
          </button>
        </div>
      </div>

      <div className="chat-shell">
        <div className="chat-head">
          <div className="avatar">{scenario.emoji}</div>
          <div className="grow">
            <b>{scenario.title}</b>
            <div className="small soft">
              You&apos;re talking to the {role} · {L.flag} {L.name} · {practiceMode === 'immersion' ? 'Immersion mode' : 'Learning mode'}
            </div>
          </div>
          <button className="btn sm ghost" onClick={finishConversation} disabled={busy || messages.length < 2}>
            End &amp; get feedback
          </button>
        </div>

        <div className="chat-body" ref={bodyRef}>
          {messages.map((m, i) => (
            <div key={i} className={`msg ${m.role === 'user' ? 'user' : 'ai'}`}>
              {m.role === 'ai' && <span className="msg-meta ai-name">{role}</span>}
              {m.role === 'ai' ? <RichText text={m.text} /> : <>{m.text}</>}
              {m.english && <span className="english">💬 {m.english}</span>}
            </div>
          ))}
          {busy && (
            <div className="msg ai typing">
              <i /><i /><i />
            </div>
          )}
        </div>

        <div className="chat-input">
          <textarea
            rows={1}
            placeholder={`Answer in ${L.name}…`}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
          />
          <button className="btn" disabled={!input.trim() || busy} onClick={send}>
            ➤
          </button>
        </div>
      </div>
    </Layout>
  );
}

function FeedbackView({ feedback, scenario, onRetry, onBack }) {
  const items = [
    { label: 'Grammar', value: feedback.grammar },
    { label: 'Vocabulary', value: feedback.vocabulary },
    { label: 'Naturalness', value: feedback.naturalness },
    { label: 'Fluency', value: feedback.fluency },
  ];
  return (
    <>
      <h1 className="page-title">💬 Conversation Feedback</h1>
      <p className="page-sub">
        {scenario.emoji} {scenario.title} — here&apos;s how you did in {scenario.role} roleplay.
      </p>

      <div className="card mt24">
        <div className="feedback-grid">
          {items.map((it) => (
            <div key={it.label} className="feedback-item">
              <b>{it.value}%</b>
              <span>{it.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-2 mt24">
        <div className="card">
          <b>Common mistakes</b>
          <div className="mt16">
            {(feedback.mistakes || []).map((m, i) => (
              <div key={i} className="mb16" style={{ padding: '10px 12px', background: 'var(--danger-soft)', borderRadius: 10 }}>
                <b className="small">{i + 1}. {m.label}</b>
                <p className="small soft mt4">{m.detail}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <b>Better phrases</b>
          <div className="mt16">
            {(feedback.betterPhrases || []).map((p, i) => (
              <div key={i} className="mb16" style={{ padding: '10px 12px', background: 'var(--success-soft)', borderRadius: 10 }}>
                <b className="small">{p.target}</b>
                <p className="small soft mt4">💬 {p.english}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="row mt24 wrap">
        <button className="btn" onClick={onRetry}>Practice again ↻</button>
        <button className="btn ghost" onClick={onBack}>Try another scenario</button>
      </div>
    </>
  );
}
