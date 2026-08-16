import { useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { LANGUAGES, LEVELS, GOALS, COMMITMENTS } from '@/lib/data/languages';
import { placementQuiz, estimateLevel } from '@/lib/engine';
import { Modal } from '@/components/ui';

const STEPS = ['Welcome', 'Language', 'Level', 'Goal', 'Commitment'];

export default function Onboarding({ saveProfile }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [language, setLanguage] = useState('de');
  const [level, setLevel] = useState(null);
  const [goal, setGoal] = useState(null);
  const [goalCustom, setGoalCustom] = useState('');
  const [minutes, setMinutes] = useState(null);
  const [testOpen, setTestOpen] = useState(false);
  const [testDone, setTestDone] = useState(false);

  const canContinue =
    (step === 0 && name.trim().length > 0) ||
    (step === 1 && language) ||
    (step === 2 && level) ||
    (step === 3 && goal) ||
    (step === 4 && minutes);

  function next() {
    if (step === 4) {
      saveProfile({ name: name.trim(), language, level, goal, goalCustom, dailyMinutes: minutes, createdAt: Date.now() });
      router.push('/home');
      return;
    }
    setStep((s) => s + 1);
  }

  return (
    <div className="onboarding">
      <div className="onboard-card">
        {step > 0 && (
          <div className="onboard-progress">
            {STEPS.map((s, i) => (
              <i key={s} className={i <= step ? 'on' : ''} />
            ))}
          </div>
        )}

        {step === 0 && (
          <>
            <div style={{ fontSize: 44, marginBottom: 12 }}>🌍</div>
            <h1 className="onboard-title">Welcome to Vocaby</h1>
            <p className="onboard-sub" style={{ fontWeight: 700 }}>
              Learn. Practice. Speak.
            </p>
            <p className="soft" style={{ marginBottom: 20 }}>
              Your personal AI language teacher — available 24/7.
            </p>
            <label className="small soft" style={{ fontWeight: 700 }}>
              What should we call you?
            </label>
            <input
              className="input mt8"
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && canContinue && next()}
              autoFocus
            />
          </>
        )}

        {step === 1 && (
          <>
            <h1 className="onboard-title">What language do you want to learn?</h1>
            <p className="onboard-sub">Vocaby currently teaches German — more languages coming soon.</p>
            <div className="grid grid-2">
              {Object.values(LANGUAGES).map((l) => (
                <div
                  key={l.code}
                  className={`lang-card ${language === l.code ? 'selected' : ''}`}
                  onClick={() => setLanguage(l.code)}
                >
                  <div className="flag">{l.flag}</div>
                  <b style={{ fontSize: 16 }}>{l.name}</b>
                  <div className="small faint">{l.native}</div>
                </div>
              ))}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h1 className="onboard-title">How much do you already know?</h1>
            <p className="onboard-sub">Be honest — Vocaby adapts to you either way.</p>
            <div className="grid" style={{ gap: 10 }}>
              {LEVELS.map((l) => (
                <div key={l.id} className={`option-card ${level === l.id ? 'selected' : ''}`} onClick={() => setLevel(l.id)}>
                  <div className="opt-emoji">{l.emoji}</div>
                  <div>
                    <b>{l.label}</b>
                    <span>{l.blurb}</span>
                  </div>
                </div>
              ))}
            </div>
            <button
              className="btn ghost block mt16"
              onClick={() => {
                setTestOpen(true);
              }}
            >
              🧪 Take a quick placement test
            </button>
          </>
        )}

        {step === 3 && (
          <>
            <h1 className="onboard-title">Why are you learning this language?</h1>
            <p className="onboard-sub">Your goal shapes your lessons and practice scenarios.</p>
            <div className="grid grid-2" style={{ gap: 10 }}>
              {GOALS.map((g) => (
                <div key={g.id} className={`option-card ${goal === g.id ? 'selected' : ''}`} onClick={() => setGoal(g.id)}>
                  <div className="opt-emoji">{g.emoji}</div>
                  <b>{g.label}</b>
                </div>
              ))}
              <div className={`option-card ${goal === 'custom' ? 'selected' : ''}`} onClick={() => setGoal('custom')}>
                <div className="opt-emoji">✍️</div>
                <div className="grow">
                  <b>Something else</b>
                  {goal === 'custom' && (
                    <input
                      className="input mt8"
                      placeholder="Tell me your goal…"
                      value={goalCustom}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => setGoalCustom(e.target.value)}
                    />
                  )}
                </div>
              </div>
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <h1 className="onboard-title">How much time can you practice each day?</h1>
            <p className="onboard-sub">We&apos;ll size your lessons and daily goals to fit.</p>
            <div className="grid grid-2" style={{ gap: 10 }}>
              {COMMITMENTS.map((m) => (
                <div
                  key={m}
                  className={`option-card ${minutes === m ? 'selected' : ''}`}
                  onClick={() => setMinutes(m)}
                >
                  <div className="opt-emoji">{m >= 30 ? '🚀' : m >= 15 ? '⚡' : '🌱'}</div>
                  <b>{m} minutes</b>
                </div>
              ))}
            </div>
            {minutes && (
              <p className="soft small mt16">
                {minutes <= 10
                  ? 'Short and sweet — one small lesson a day. Perfect.'
                  : minutes <= 15
                    ? 'A solid daily lesson plus a quick conversation.'
                    : 'Great — we can do full lessons plus practice sessions.'}
              </p>
            )}
          </>
        )}

        <div className="row mt24">
          {step > 0 && (
            <button className="btn ghost" onClick={() => setStep((s) => s - 1)}>
              ← Back
            </button>
          )}
          <button className="btn grow" disabled={!canContinue} onClick={next}>
            {step === 4 ? 'Start Learning 🚀' : 'Continue →'}
          </button>
        </div>
      </div>

      {testOpen && (
        <PlacementTest
          lang={language}
          onDone={(lv) => {
            setLevel(lv);
            setTestDone(true);
            setTestOpen(false);
          }}
          onClose={() => setTestOpen(false)}
        />
      )}
    </div>
  );
}

function PlacementTest({ lang, onDone, onClose }) {
  const questions = useMemo(() => (lang ? placementQuiz(lang) : []), [lang]);
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState(null);
  const q = questions[idx];

  function pick(option) {
    if (picked !== null) return;
    setPicked(option);
    if (option === q.answer) setScore((s) => s + 1);
    setTimeout(() => {
      if (idx + 1 >= questions.length) {
        onDone(estimateLevel(score + (option === q.answer ? 1 : 0), questions.length));
      } else {
        setIdx((i) => i + 1);
        setPicked(null);
      }
    }, 900);
  }

  if (!q) {
    return (
      <Modal open onClose={onClose}>
        <p>Select a language first so we can build your test.</p>
        <button className="btn block mt16" onClick={onClose}>OK</button>
      </Modal>
    );
  }

  return (
    <Modal open onClose={onClose}>
      <div className="row between mb16">
        <b>Quick placement test</b>
        <span className="small faint">
          {idx + 1} / {questions.length}
        </span>
      </div>
      <div className="progress sm mb16">
        <div className="progress-fill" style={{ width: `${(idx / questions.length) * 100}%` }} />
      </div>
      <h3 style={{ fontSize: 18 }}>{q.prompt}</h3>
      {q.sub && <p className="soft small mt8">{q.sub}</p>}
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
      {picked !== null && (
        <div className="quiz-expl">
          {picked === q.answer ? '✅ Correct!' : `Answer: ${q.answer}.`} {q.explain}
        </div>
      )}
    </Modal>
  );
}
