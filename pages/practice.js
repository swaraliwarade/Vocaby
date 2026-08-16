import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Layout from '@/components/Layout';
import { useVocaby } from '@/lib/useVocaby';
import { Pill, SectionTitle } from '@/components/ui';
import { SCENARIOS } from '@/lib/data/scenarios';
import { LANGUAGES } from '@/lib/data/languages';

export default function Practice() {
  const { state, loading } = useVocaby();
  const router = useRouter();
  const [mode, setMode] = useState('immersion');

  useEffect(() => {
    if (!loading && (!state || !state.profile || !state.profile.onboarded)) router.replace('/');
  }, [loading, state, router]);

  if (loading || !state || !state.profile || !state.profile.onboarded) return null;

  const L = LANGUAGES[state.profile.language];

  return (
    <Layout active="/practice">
      <div className="row between wrap">
        <div>
          <h1 className="page-title">💬 Practice</h1>
          <p className="page-sub">Realistic conversations with your {L.flag} {L.name} conversation partner.</p>
        </div>
        <div className="card flat row" style={{ padding: 6, gap: 4, background: 'var(--surface-2)' }}>
          <button
            className={`btn sm ${mode === 'immersion' ? '' : 'ghost'}`}
            onClick={() => setMode('immersion')}
          >
            🟢 Immersion
          </button>
          <button
            className={`btn sm ${mode === 'learning' ? '' : 'ghost'}`}
            onClick={() => setMode('learning')}
          >
            🔵 Learning
          </button>
        </div>
      </div>

      <div className="card mt16" style={{ background: 'var(--surface-2)', padding: 14 }}>
        <p className="small soft">
          <b>{mode === 'immersion' ? '🟢 Immersion mode' : '🔵 Learning mode'}: </b>
          {mode === 'immersion'
            ? 'Let the conversation flow — the AI never interrupts. You get full feedback at the end.'
            : 'The AI corrects you after each response ("You said / Better / Why"), then continues.'}
        </p>
      </div>

      <SectionTitle>Choose a scenario</SectionTitle>
      <div className="grid grid-3">
        {SCENARIOS.map((s) => {
          const log = state.practiceLog[s.id];
          return (
            <div
              key={s.id}
              className="card hoverable clickable"
              onClick={() => router.push(`/practice/${s.id}?mode=${mode}`)}
            >
              <div className="row between">
                <div style={{ fontSize: 30 }}>{s.emoji}</div>
                {log && <Pill tone="mint">Practiced ×{log.sessions}</Pill>}
              </div>
              <b style={{ fontSize: 16 }}>{s.title}</b>
              <p className="soft small mt8">{s.desc}</p>
              <div className="small faint mt16">with the {s.role} · in {L.name}</div>
            </div>
          );
        })}
      </div>
    </Layout>
  );
}
