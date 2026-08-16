import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import Layout from '@/components/Layout';
import { useVocaby } from '@/lib/useVocaby';
import { Ring, Pill } from '@/components/ui';
import { generateQuiz, checkAnswer, conceptLabel } from '@/lib/engine';
import { saveQuiz } from '@/lib/store';

export default function Quiz() {
  const { state, loading, set } = useVocaby();
  const router = useRouter();
  const [round, setRound] = useState(0);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState(null);
  const [typed, setTyped] = useState('');
  const [typeResult, setTypeResult] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [phase, setPhase] = useState('quiz'); // quiz | results
  const answersRef = useRef([]);
  const advancedRef = useRef(false);

  const questions = useMemo(() => {
    if (!state || !state.profile) return [];
    return generateQuiz(state, state.profile.language, { count: 8 });
  }, [state, round]);

  useEffect(() => {
    if (!loading && (!state || !state.profile || !state.profile.onboarded)) router.replace('/');
  }, [loading, state, router]);

  if (loading || !state || !state.profile || !state.profile.onboarded) return null;

  const q = questions[idx];

  function record(answer) {
    answersRef.current = [...answersRef.current, answer];
    setAnswers(answersRef.current);
  }

  function advance(correct) {
    if (advancedRef.current) return;
    advancedRef.current = true;
    record({ q, correct, concept: q.concept });
    if (idx + 1 >= questions.length) {
      finish();
    } else {
      setIdx((i) => i + 1);
      advancedRef.current = false;
      setPicked(null);
      setTypeResult(null);
      setTyped('');
    }
  }

  function pick(option) {
    if (picked !== null) return;
    setPicked(option);
    const correct = option === q.answer;
    setTimeout(() => advance(correct), 1100);
  }

  function submitType() {
    if (typeResult) return;
    const res = checkAnswer(typed, q.answers || [q.answer]);
    setTypeResult(res);
    if (res.status === 'correct') setTimeout(() => advance(true), 900);
  }

  function finish() {
    const finalAnswers = answersRef.current;
    const score = finalAnswers.filter((a) => a.correct).length;
    const total = finalAnswers.length;
    const byConcept = {};
    finalAnswers.forEach((a) => {
      byConcept[a.concept] = byConcept[a.concept] || { correct: 0, total: 0 };
      byConcept[a.concept].total += 1;
      if (a.correct) byConcept[a.concept].correct += 1;
    });
    const skillBreakdown = {};
    Object.entries(byConcept).forEach(([k, v]) => {
      skillBreakdown[k] = Math.round((v.correct / v.total) * 100);
    });
    set((s) => saveQuiz(s, { score, total, skillBreakdown }));
    setPhase('results');
  }

  function restart() {
    answersRef.current = [];
    advancedRef.current = false;
    setAnswers([]);
    setRound((r) => r + 1);
    setIdx(0);
    setPicked(null);
    setTyped('');
    setTypeResult(null);
    setPhase('quiz');
  }

  // ---- results ----
  if (phase === 'results') {
    const score = answers.filter((a) => a.correct).length;
    const total = Math.max(1, answers.length);
    const weak = Object.entries(
      answers.reduce((acc, a) => {
        acc[a.concept] = acc[a.concept] || { correct: 0, total: 0 };
        acc[a.concept].total += 1;
        if (a.correct) acc[a.concept].correct += 1;
        return acc;
      }, {})
    )
      .map(([k, v]) => ({ concept: k, pct: Math.round((v.correct / v.total) * 100), total: v.total }))
      .sort((a, b) => a.pct - b.pct);
    const weakest = weak.find((w) => w.total >= 2 && w.pct < 75) || weak[0];
    const voc = answers.filter((a) => a.concept === 'vocabulary');
    const gram = answers.filter((a) => a.concept !== 'vocabulary');
    const vocPct = voc.length ? Math.round((voc.filter((a) => a.correct).length / voc.length) * 100) : 0;
    const gramPct = gram.length ? Math.round((gram.filter((a) => a.correct).length / gram.length) * 100) : 0;
    const allPct = Math.round((score / total) * 100);

    return (
      <Layout active="/quiz">
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <div style={{ fontSize: 52 }}>{allPct >= 80 ? '🏆' : allPct >= 50 ? '🎉' : '💪'}</div>
          <h1 style={{ fontSize: 30 }}>Quiz Results</h1>
          <p className="page-sub" style={{ marginBottom: 24 }}>
            You scored <b style={{ color: 'var(--ink)' }}>{score}/{answers.length}</b> · +{Math.round(score * 8)} XP
          </p>
          <div className="row center wrap" style={{ gap: 28 }}>
            {[
              { label: 'Vocabulary', value: vocPct },
              { label: 'Grammar', value: gramPct, tone: 'mint' },
              { label: 'Sentence construction', value: allPct, tone: 'gold' },
            ].map((s) => (
              <div key={s.label} style={{ textAlign: 'center' }}>
                <Ring value={s.value} size={72} tone={s.tone} />
                <div className="small soft mt8">{s.label}</div>
              </div>
            ))}
          </div>
          {weakest && (
            <div className="card mt24" style={{ background: 'var(--gold-soft)', borderColor: '#ffe0ad' }}>
              <b>Recommended review</b>
              <p className="small soft mt8">
                Your weakest area is <b>{conceptLabel(weakest.concept)}</b> ({weakest.pct}%). Let&apos;s reinforce it before moving on.
              </p>
              <div className="row center mt16">
                <Link href="/learn" className="btn sm">Review weak area →</Link>
              </div>
            </div>
          )}
          <div className="row center mt24 wrap">
            <button className="btn" onClick={restart}>New quiz ↻</button>
            <button className="btn ghost" onClick={() => router.push('/home')}>Back home</button>
          </div>
        </div>
      </Layout>
    );
  }

  if (!q) {
    return (
      <Layout active="/quiz">
        <div className="card">
          <p className="soft">Complete at least one lesson first so Vocaby can build you a quiz.</p>
          <Link href="/learn" className="btn mt16">Go to Learn →</Link>
        </div>
      </Layout>
    );
  }

  const isMC = q.type === 'mc';

  return (
    <Layout active="/quiz">
      <div className="row between wrap mb16">
        <div>
          <h1 className="page-title">📝 Quiz</h1>
          <p className="page-sub">Adaptive — built from what you&apos;ve learned and what needs review.</p>
        </div>
        <Pill>Question {idx + 1} of {questions.length}</Pill>
      </div>
      <div className="progress mb24">
        <div className="progress-fill" style={{ width: `${(idx / questions.length) * 100}%` }} />
      </div>

      <div className="card">
        <h2 style={{ fontSize: 20 }}>{q.prompt}</h2>
        {q.sub && <p className="soft small mt8">{q.sub}</p>}

        {isMC ? (
          <div className="grid mt16" style={{ gap: 10 }}>
            {q.options.map((o) => (
              <button
                key={o}
                className={`quiz-option ${picked !== null ? (o === q.answer ? 'correct' : o === picked ? 'wrong' : '') : ''}`}
                onClick={() => pick(o)}
                disabled={picked !== null}
              >
                {o}
              </button>
            ))}
          </div>
        ) : (
          <>
            <div className="row mt16" style={{ gap: 10 }}>
              <input
                className="input grow"
                placeholder="Type your answer…"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submitType()}
                disabled={!!typeResult}
              />
              <button className="btn" onClick={submitType} disabled={!typed.trim() || !!typeResult}>
                Check
              </button>
            </div>
            {typeResult && (
              <>
                <div className={`feedback-banner ${typeResult.status === 'correct' ? 'correct' : 'incorrect'}`}>
                  {typeResult.status === 'correct' ? '✅ Correct!' : `❌ Not quite — the answer is "${q.answer}".`}
                  <p className="mt8 small">{q.explain}</p>
                </div>
                {typeResult.status !== 'correct' && (
                  <button className="btn mt16" onClick={() => advance(false)}>Next →</button>
                )}
              </>
            )}
          </>
        )}

        {picked !== null && (
          <>
            <div className={`feedback-banner ${picked === q.answer ? 'correct' : 'incorrect'}`}>
              <b>{picked === q.answer ? '✅ Correct!' : `❌ The answer is: ${q.answer}`}</b>
              <p className="mt8 small">{q.explain}</p>
            </div>
            <button className="btn mt16" onClick={() => advance(picked === q.answer)}>
              {idx + 1 >= questions.length ? 'See results →' : 'Next →'}
            </button>
          </>
        )}
      </div>
    </Layout>
  );
}
