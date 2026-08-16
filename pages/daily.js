import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import Layout from '@/components/Layout';
import { useVocaby } from '@/lib/useVocaby';
import { Pill } from '@/components/ui';
import { generateDailyChallenge } from '@/lib/engine';
import { LANGUAGES } from '@/lib/data/languages';
import { completeChallenge, todayKey } from '@/lib/store';

export default function Daily() {
  const { state, loading, set } = useVocaby();
  const router = useRouter();
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);

  const challenge = useMemo(
    () => (state && state.profile ? generateDailyChallenge(state, state.profile.language) : null),
    [state]
  );

  useEffect(() => {
    if (!loading && (!state || !state.profile || !state.profile.onboarded)) router.replace('/');
  }, [loading, state, router]);

  if (loading || !state || !state.profile || !state.profile.onboarded) return null;

  const L = LANGUAGES[state.profile.language];
  const today = todayKey();
  const done = state.stats.challenges[today];

  function submit() {
    if (!text.trim() || !challenge || result) return;
    const r = challenge.evaluate(text);
    setResult(r);
    if (r.xp > 0) {
      set((s) => completeChallenge(s, today, r.xp, challenge.title));
    }
  }

  return (
    <Layout active="/daily">
      <div className="row between wrap mb16">
        <div>
          <h1 className="page-title">🎯 Today&apos;s Challenge</h1>
          <p className="page-sub">One personalized challenge every day — keeps your streak alive.</p>
        </div>
        <div className="row">
          <Pill tone="gold">🔥 {state.stats.streak} day streak</Pill>
        </div>
      </div>

      {done ? (
        <div className="challenge-banner" style={{ textAlign: 'center', padding: 40 }}>
          <div style={{ fontSize: 52 }}>🎉</div>
          <h2 style={{ fontSize: 22 }}>Challenge Complete!</h2>
          <p className="soft mt8">
            {done.title} · +{done.xp} XP · streak updated
          </p>
          <div className="row center mt24 wrap">
            <Link href="/practice" className="btn">Practice a conversation</Link>
            <Link href="/home" className="btn ghost">Back home</Link>
          </div>
        </div>
      ) : challenge ? (
        <>
          <div className="challenge-banner">
            <div className="row between wrap">
              <div>
                <Pill tone="gold">Daily · {L.flag} {L.name}</Pill>
                <h2 style={{ fontSize: 22, marginTop: 10 }}>{challenge.title}</h2>
                <p className="soft mt8" style={{ maxWidth: 640 }}>{challenge.prompt}</p>
              </div>
            </div>
            <div className="mt16">
              <b className="small">Requirements</b>
              <div className="mt8">
                {challenge.requirements.map((r, i) => (
                  <div key={r} className="row small soft mb8">
                    <span style={{ color: 'var(--gold)' }}>{result ? (result.checks[i].ok ? '☑' : '☐') : '☐'}</span>
                    {r}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="card mt24">
            <b>Your answer</b>
            <textarea
              className="input mt16"
              rows={4}
              placeholder={`Write your answer in ${L.name}…`}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            {!result && (
              <button className="btn gold mt16" disabled={!text.trim()} onClick={submit}>
                Submit challenge
              </button>
            )}

            {result && (
              <>
                <div className={`feedback-banner mt16 ${result.met === 3 ? 'correct' : result.met >= 1 ? 'close' : 'incorrect'}`}>
                  <b>{result.feedback}</b>
                </div>
                {result.checks && (
                  <div className="mt16">
                    {result.checks.map((c, i) => (
                      <div key={i} className="mb8">
                        <div className="row">
                          <b className="small" style={{ color: c.ok ? 'var(--success)' : 'var(--danger)' }}>
                            {c.ok ? '✓' : '✗'}
                          </b>
                          <span className="small">{c.label}</span>
                        </div>
                        {c.detail && <p className="small soft" style={{ marginLeft: 22 }}>{c.detail}</p>}
                      </div>
                    ))}
                  </div>
                )}
                <div className="card flat mt16" style={{ background: 'var(--gold-soft)' }}>
                  <b>+{result.xp} XP earned</b>
                  <p className="small soft mt4">{result.met === 3 ? 'Perfect — see you tomorrow!' : 'Come back tomorrow for a new challenge — every day counts.'}</p>
                </div>
              </>
            )}
          </div>
        </>
      ) : null}
    </Layout>
  );
}
