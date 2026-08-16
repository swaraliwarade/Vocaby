import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import Layout from '@/components/Layout';
import { useVocaby } from '@/lib/useVocaby';
import { Ring, ProgressBar, Pill } from '@/components/ui';
import { getLesson, getCurriculum, nextLesson, lessonVocab } from '@/lib/data/curriculum';
import { LANGUAGES } from '@/lib/data/languages';
import {
  checkAnswer,
  checkGroups,
  feedbackFor,
  pickReviewWords,
  wordMC,
  evaluateLesson,
} from '@/lib/engine';
import * as store from '@/lib/store';

export default function LessonPlayer() {
  const router = useRouter();
  const { id } = router.query;
  const { state, loading, set } = useVocaby();

  const lesson = useMemo(
    () => (id && state && state.profile ? getLesson(state.profile.language, id) : null),
    [id, state]
  );

  const [step, setStep] = useState('learn');
  const [reviewIdx, setReviewIdx] = useState(0);
  const [reviewQ, setReviewQ] = useState(null);
  const [reviewResults, setReviewResults] = useState([]);
  const [reviewPicked, setReviewPicked] = useState(null);
  const [turnInput, setTurnInput] = useState('');
  const [turnResult, setTurnResult] = useState(null);
  const [attempts, setAttempts] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [challengeText, setChallengeText] = useState('');
  const [challengeResult, setChallengeResult] = useState(null);
  const [saved, setSaved] = useState(false);
  const [alreadyDone, setAlreadyDone] = useState(false);

  const reviewWords = useMemo(() => {
    if (!state || !state.profile || !lesson) return [];
    const exclude = new Set((lesson.vocab || []).map((v) => v[0]));
    return pickReviewWords(state, state.profile.language, 3, [...exclude]);
  }, [state, lesson]);

  useEffect(() => {
    if (!loading && (!state || !state.profile || !state.profile.onboarded)) router.replace('/');
  }, [loading, state, router]);

  useEffect(() => {
    if (id && state) setAlreadyDone(Boolean(state.lessons[id]));
  }, [id, state]);

  // build review question when entering review step
  useEffect(() => {
    if (step !== 'review' || !reviewWords.length) return;
    if (reviewIdx >= reviewWords.length) return;
    const word = reviewWords[reviewIdx];
    const pool = [
      ...reviewWords,
      ...(lesson ? lesson.vocab.map((v) => ({ target: v[0], meaning: v[1] })) : []),
    ];
    setReviewQ(wordMC(state.profile.language, word, pool));
    setReviewPicked(null);
  }, [step, reviewIdx, reviewWords, lesson, state]);

  if (loading || !state || !state.profile || !state.profile.onboarded) return null;
  if (!lesson) {
    return (
      <Layout active="/learn">
        <p className="soft">Lesson not found.</p>
        <Link href="/learn" className="btn mt16">← Back to Learn</Link>
      </Layout>
    );
  }

  const lang = state.profile.language;
  const L = LANGUAGES[lang];
  const isReviewLesson = Boolean(lesson.review);

  const steps = isReviewLesson
    ? ['learn', 'understand', 'review', 'turn', 'results']
    : ['learn', 'understand', 'examples', 'review', 'turn', 'challenge', 'results'];
  const stepNames = {
    learn: 'Learn',
    understand: 'Understand',
    examples: 'Examples',
    review: 'Quick recall',
    turn: 'Your Turn',
    challenge: 'Mini Challenge',
    results: 'Progress',
  };
  const stepIndex = steps.indexOf(step);

  function continueStep() {
    if (step === 'review' && reviewIdx < reviewWords.length) {
      setReviewIdx((i) => i + 1);
      if (reviewIdx + 1 >= reviewWords.length) setStep('turn');
      return;
    }
    if (step === 'learn' && !isReviewLesson) setStep('understand');
    else if (step === 'learn') setStep('understand');
    else if (step === 'understand' && !isReviewLesson) setStep('examples');
    else if (step === 'understand') setStep(reviewWords.length ? 'review' : 'turn');
    else if (step === 'examples') setStep(reviewWords.length ? 'review' : 'turn');
    else if (step === 'review') setStep('turn');
    else if (step === 'turn') setStep(isReviewLesson ? 'results' : 'challenge');
    else if (step === 'challenge') finish();
  }

  function pickReview(option) {
    if (!reviewQ || reviewPicked !== null) return;
    setReviewPicked(option);
    const correct = option === reviewQ.answer;
    setReviewResults((prev) => [...prev, { status: correct ? 'correct' : 'incorrect', word: reviewWords[reviewIdx] }]);
  }

  function submitTurn() {
    if (!turnInput.trim()) return;
    const result = isReviewLesson
      ? checkGroups(turnInput, lesson.turn.requireGroups)
      : checkAnswer(turnInput, lesson.turn.answers);
    setTurnResult(result);
    setAttempts((a) => a + 1);
  }

  function submitChallenge() {
    if (!challengeText.trim()) return;
    if (isReviewLesson) {
      const r = checkGroups(challengeText, lesson.turn.requireGroups);
      setChallengeResult({ score: r.metCount / r.total, status: r.status });
      return;
    }
    const vocabTargets = lesson.vocab.map((v) => v[0]);
    const used = vocabTargets.filter((t) => challengeText.toLowerCase().includes(t.toLowerCase()));
    const score = used.length >= 1 ? 1 : 0;
    setChallengeResult({
      score,
      status: score ? 'correct' : 'incorrect',
      used,
      vocabTargets,
    });
  }

  function finish() {
    if (saved) return;
    setSaved(true);
    const turnStatus = turnResult ? turnResult.status : 'incorrect';
    const results = evaluateLesson(turnResult || { status: 'incorrect' }, reviewResults, challengeResult, lesson);
    set((s) => {
      const turnOk = turnStatus === 'correct';
      const turnClose = turnStatus === 'close';
      (lesson.vocab || []).forEach((v) => {
        store.upsertWord(s, lang, { target: v[0], meaning: v[1], pron: v[2] }, { correct: turnOk });
      });
      reviewResults.forEach((r) => {
        if (r.word) {
          const key = store.wordKey(lang, r.word.target);
          store.reviewWord(s, key, r.status === 'correct');
        }
      });
      store.recordConcept(s, lesson.grammar, turnOk || turnStatus === 'close');
      if (!alreadyDone) store.completeLesson(s, lesson, results);
      return s;
    });
    setStep('results');
  }

  const show = (name) => step === name;

  return (
    <Layout active="/learn">
      <div className="row between wrap mb16">
        <Link href="/learn" className="small soft">← All lessons</Link>
        <div className="row">
          <span className="small soft">{stepNames[step]}</span>
          <div style={{ width: 180 }}>
            <ProgressBar value={((stepIndex + 1) / steps.length) * 100} />
          </div>
        </div>
      </div>

      {/* ---- LEARN ---- */}
      {show('learn') && (
        <div className="card">
          <Pill>{L.flag} {L.name} · {isReviewLesson ? 'Review' : `Lesson ${lesson.id.split('-')[1].replace(/^0/, '')}`}</Pill>
          <h1 style={{ fontSize: 26, marginTop: 10 }}>{lesson.emoji} {lesson.title}</h1>
          <p className="soft mt8">{lesson.desc}</p>

          {!isReviewLesson && lesson.vocab.length > 0 && (
            <div className="grid grid-2 mt24" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))' }}>
              {lesson.vocab.map(([target, meaning, pron]) => (
                <div key={target} className="card flat" style={{ background: 'var(--surface-2)', padding: 14 }}>
                  <div className="row between">
                    <b style={{ fontSize: 17, fontFamily: 'var(--font-display)' }}>{target}</b>
                    {pron && <span className="vocab-pron">{pron}</span>}
                  </div>
                  <div className="vocab-meaning small">{meaning}</div>
                </div>
              ))}
            </div>
          )}

          {isReviewLesson && (
            <div className="card flat mt16" style={{ background: 'var(--surface-2)' }}>
              <p className="soft small">This is a review lesson — you&apos;ll produce full sentences and get feedback. Everything from this module comes together here.</p>
            </div>
          )}

          <button className="btn mt24" onClick={continueStep}>I&apos;ve got it →</button>
        </div>
      )}

      {/* ---- UNDERSTAND ---- */}
      {show('understand') && (
        <div className="card">
          <Pill>📖 Understand</Pill>
          <h2 style={{ fontSize: 20, marginTop: 10 }}>{lesson.title} — how it works</h2>
          <p className="mt16" style={{ fontSize: 15.5 }}>{lesson.note}</p>
          {lesson.grammar && (
            <p className="soft small mt16">
              Concept tracked for your progress: <b>{lesson.grammar}</b>
            </p>
          )}
          <button className="btn mt24" onClick={continueStep}>Got it →</button>
        </div>
      )}

      {/* ---- EXAMPLES ---- */}
      {show('examples') && (
        <div className="card">
          <Pill>💡 Examples</Pill>
          <h2 style={{ fontSize: 20, marginTop: 10 }}>See it in real sentences</h2>
          <div className="grid mt16" style={{ gap: 10 }}>
            {lesson.examples.map(([target, meaning]) => (
              <div key={target} className="card flat" style={{ background: 'var(--surface-2)', padding: 14 }}>
                <b style={{ fontSize: 16 }}>{target}</b>
                <span className="english soft small" style={{ display: 'block' }}>{meaning}</span>
              </div>
            ))}
          </div>
          <button className="btn mt24" onClick={continueStep}>I understand →</button>
        </div>
      )}

      {/* ---- REVIEW (spaced recall) ---- */}
      {show('review') && (
        <div className="card">
          <Pill tone="gold">🧠 Smart review</Pill>
          <h2 style={{ fontSize: 20, marginTop: 10 }}>
            {reviewIdx < reviewWords.length ? 'Before we start — can you still remember these?' : 'Nice, that was quick.'}
          </h2>
          {reviewIdx < reviewWords.length && reviewQ ? (
            <>
              <h3 className="mt24" style={{ fontSize: 18 }}>{reviewQ.prompt}</h3>
              <div className="grid mt16" style={{ gap: 10 }}>
                {reviewQ.options.map((o) => (
                  <button
                    key={o}
                    className={`quiz-option ${reviewPicked !== null ? (o === reviewQ.answer ? 'correct' : o === reviewPicked ? 'wrong' : '') : ''}`}
                    onClick={() => pickReview(o)}
                    disabled={reviewPicked !== null}
                  >
                    {o}
                  </button>
                ))}
              </div>
              {reviewPicked !== null && <div className="quiz-expl">{reviewQ.explain}</div>}
              {reviewPicked !== null && (
                <button className="btn mt16" onClick={continueStep}>
                  {reviewIdx + 1 >= reviewWords.length ? 'Start the lesson →' : 'Next word →'}
                </button>
              )}
            </>
          ) : (
            <button className="btn mt16" onClick={continueStep}>Start the lesson →</button>
          )}
        </div>
      )}

      {/* ---- YOUR TURN ---- */}
      {show('turn') && (
        <div className="card">
          <Pill>✏️ Your Turn</Pill>
          <h2 style={{ fontSize: 20, marginTop: 10 }}>{lesson.turn.prompt}</h2>
          <p className="soft small mt8">
            Type your answer in {L.name}{isReviewLesson ? ' — at least 2–3 sentences.' : '.'}
          </p>
          <textarea
            className="input mt16"
            rows={isReviewLesson ? 4 : 2}
            placeholder={`Type in ${L.name}…`}
            value={turnInput}
            onChange={(e) => setTurnInput(e.target.value)}
          />
          {!turnResult && (
            <button className="btn mt16" disabled={!turnInput.trim()} onClick={submitTurn}>
              Check my answer
            </button>
          )}

          {turnResult && (
            <FeedbackBanner result={turnResult} lesson={lesson} revealed={revealed} />
          )}

          {turnResult && turnResult.status !== 'correct' && !revealed && (
            <div className="row mt16 wrap">
              <button className="btn ghost sm" onClick={() => setRevealed(true)}>Show the answer</button>
              <button className="btn sm" onClick={() => { setTurnResult(null); setTurnInput(''); setRevealed(false); }}>
                Try again
              </button>
            </div>
          )}

          {turnResult && (turnResult.status === 'correct' || revealed) && (
            <button className="btn mt16" onClick={continueStep}>
              {isReviewLesson ? 'See results →' : 'Mini challenge →'}
            </button>
          )}
        </div>
      )}

      {/* ---- CHALLENGE ---- */}
      {show('challenge') && (
        <div className="card">
          <Pill tone="gold">🎯 Mini Challenge</Pill>
          <h2 style={{ fontSize: 20, marginTop: 10 }}>
            {lesson.review
              ? lesson.turn.prompt
              : `Use at least one word from this lesson in a ${L.name} sentence.`}
          </h2>
          {!lesson.review && lesson.vocab.length > 0 && (
            <p className="soft small mt8">Words from this lesson: {lesson.vocab.map((v) => v[0]).join(', ')}</p>
          )}
          <textarea
            className="input mt16"
            rows={3}
            placeholder={`Write your ${L.name} sentence…`}
            value={challengeText}
            onChange={(e) => setChallengeText(e.target.value)}
          />
          {!challengeResult && (
            <button className="btn gold mt16" disabled={!challengeText.trim()} onClick={submitChallenge}>
              Submit challenge
            </button>
          )}
          {challengeResult && (
            <div className={`feedback-banner ${challengeResult.status === 'correct' ? 'correct' : 'incorrect'}`}>
              {challengeResult.status === 'correct'
                ? '✅ Challenge complete! You used the new vocabulary in context.'
                : challengeResult.used && challengeResult.used.length
                  ? `🟡 Close! You used ${challengeResult.used.join(', ')} — try adding a full sentence next time.`
                  : `💡 Hint: try a short sentence like "${lesson.vocab[0] ? lesson.vocab[0][0] : ''} …" using a word from the list above.`}
            </div>
          )}
          {challengeResult && <button className="btn mt16" onClick={finish}>Finish lesson →</button>}
        </div>
      )}

      {/* ---- RESULTS ---- */}
      {show('results') && <Results lesson={lesson} alreadyDone={alreadyDone} />}
    </Layout>
  );
}

function FeedbackBanner({ result, lesson, revealed }) {
  if (result.status === 'empty') {
    return <div className="feedback-banner incorrect">💡 Give it your best attempt — mistakes are part of learning.</div>;
  }
  if (result.status === 'correct' && !result.results) {
    return (
      <div className="feedback-banner correct">
        <b>✅ Correct!</b>
        <p className="mt8 small">{result.note || 'Exactly right. Keep that pattern in mind.'}</p>
      </div>
    );
  }
  if (result.results) {
    // open review lesson
    const missed = result.results.filter((r) => !r.met);
    return (
      <div className={`feedback-banner ${result.status === 'correct' ? 'correct' : result.status === 'close' ? 'close' : 'incorrect'}`}>
        <b>{result.status === 'correct' ? '✅ Great production!' : result.status === 'close' ? '🟡 Almost there!' : '❌ Keep building.'}</b>
        <p className="mt8 small">
          You covered {result.metCount} of {result.total} key elements.
          {missed.length > 0 && (
            <> Missing: {missed.map((m) => <b key={m.phrase}>{m.phrase}</b>).reduce((acc, el, i) => (i ? [...acc, ', ', el] : [el]), [])}.</>
          )}
        </p>
      </div>
    );
  }
  const fb = feedbackFor(result, lesson);
  return (
    <div className={`feedback-banner ${result.status === 'close' ? 'close' : 'incorrect'}`}>
      <b>{fb.title}</b>
      <p className="mt8 small">
        {fb.detail}
        {revealed && fb.answer && <> The full answer: <b>{fb.answer}</b>.</>}
      </p>
    </div>
  );
}

function Results({ lesson, alreadyDone }) {
  const { state } = useVocaby();
  const router = useRouter();
  const [scores, setScores] = useState(null);

  useEffect(() => {
    if (!state) return;
    const saved = state.lessons[lesson.id];
    if (saved) {
      setScores({ vocabPct: saved.vocabPct, grammarPct: saved.grammarPct, understandingPct: saved.understandingPct, xp: saved.xp });
    } else {
      setScores({ vocabPct: 0, grammarPct: 0, understandingPct: 0, xp: 0 });
    }
  }, [state, lesson.id]);

  const next = state ? nextLesson(state.profile.language, Object.keys(state.lessons || {})) : null;

  return (
    <div className="card" style={{ textAlign: 'center', padding: 40 }}>
      <div style={{ fontSize: 52 }}>🎉</div>
      <h1 style={{ fontSize: 26 }}>Lesson completed!</h1>
      <p className="soft">
        {alreadyDone ? 'You already completed this one — replayed for practice.' : `+${scores && scores.xp ? scores.xp : 20} XP earned`}
      </p>
      <div className="row center mt24" style={{ gap: 28 }}>
        {[
          { label: 'Vocabulary', value: scores?.vocabPct },
          { label: 'Grammar', value: scores?.grammarPct },
          { label: 'Understanding', value: scores?.understandingPct },
        ].map((s) => (
          <div key={s.label} style={{ textAlign: 'center' }}>
            <Ring value={s.value || 0} size={72} />
            <div className="small soft mt8">{s.label}</div>
          </div>
        ))}
      </div>
      <div className="divider" />
      <p className="soft small">
        {next
          ? `Next up: ${next.emoji} ${next.title} — ${next.desc}`
          : 'You finished the whole track. Amazing work — try the daily challenge next!'}
      </p>
      <div className="row center mt24 wrap">
        {next && <button className="btn" onClick={() => router.push(`/learn/${next.id}`)}>Next lesson →</button>}
        <button className="btn ghost" onClick={() => router.push('/learn')}>Back to Learn</button>
        <button className="btn ghost" onClick={() => router.push('/home')}>Home</button>
      </div>
    </div>
  );
}
