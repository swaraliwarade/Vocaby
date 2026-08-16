import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Layout from '@/components/Layout';
import { useVocaby } from '@/lib/useVocaby';
import { SectionTitle, Modal } from '@/components/ui';
import { LANGUAGES, LEVELS, GOALS, COMMITMENTS } from '@/lib/data/languages';
import { setProfile } from '@/lib/store';

export default function Settings() {
  const { state, loading, set, resetAll, aiAvailable } = useVocaby();
  const router = useRouter();
  const [name, setName] = useState('');
  const [language, setLanguage] = useState('');
  const [level, setLevel] = useState('');
  const [goal, setGoal] = useState('');
  const [goalCustom, setGoalCustom] = useState('');
  const [minutes, setMinutes] = useState(10);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!loading && (!state || !state.profile || !state.profile.onboarded)) router.replace('/');
  }, [loading, state, router]);

  useEffect(() => {
    if (state && state.profile) {
      setName(state.profile.name || '');
      setLanguage(state.profile.language);
      setLevel(state.profile.level);
      setGoal(state.profile.goal);
      setGoalCustom(state.profile.goalCustom || '');
      setMinutes(state.profile.dailyMinutes || 10);
    }
  }, [state]);

  if (loading || !state || !state.profile || !state.profile.onboarded) return null;

  function save() {
    set((s) => setProfile(s, { ...s.profile, name, language, level, goal, goalCustom, dailyMinutes: minutes }));
    router.push('/home');
  }

  return (
    <Layout active="/settings">
      <h1 className="page-title">⚙️ Settings</h1>
      <p className="page-sub">Your profile, preferences and account.</p>

      <SectionTitle>Profile</SectionTitle>
      <div className="card">
        <div className="grid grid-2">
          <div>
            <label className="small soft" style={{ fontWeight: 700 }}>Your name</label>
            <input className="input mt8" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="small soft" style={{ fontWeight: 700 }}>Language</label>
            <select className="input mt8" value={language} onChange={(e) => setLanguage(e.target.value)}>
              {Object.values(LANGUAGES).map((l) => (
                <option key={l.code} value={l.code}>{l.flag} {l.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="small soft" style={{ fontWeight: 700 }}>Current level</label>
            <select className="input mt8" value={level} onChange={(e) => setLevel(e.target.value)}>
              {LEVELS.map((l) => (
                <option key={l.id} value={l.id}>{l.emoji} {l.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="small soft" style={{ fontWeight: 700 }}>Daily commitment</label>
            <select className="input mt8" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
              {COMMITMENTS.map((m) => (
                <option key={m} value={m}>{m} minutes</option>
              ))}
            </select>
          </div>
          <div>
            <label className="small soft" style={{ fontWeight: 700 }}>Learning goal</label>
            <select className="input mt8" value={goal} onChange={(e) => setGoal(e.target.value)}>
              {GOALS.map((g) => (
                <option key={g.id} value={g.id}>{g.emoji} {g.label}</option>
              ))}
            </select>
            {goal === 'custom' && (
              <input className="input mt8" placeholder="Your custom goal…" value={goalCustom} onChange={(e) => setGoalCustom(e.target.value)} />
            )}
          </div>
        </div>
        <button className="btn mt24" onClick={save}>Save changes</button>
      </div>

      <SectionTitle>AI Preferences</SectionTitle>
      <div className="card">
        <div className="row between wrap">
          <div>
            <b>AI tutor mode</b>
            <p className="soft small mt4">
              {aiAvailable
                ? '✨ Claude is connected — you get full AI tutoring and free-form conversations.'
                : '🧠 No API key detected — running on the built-in offline teaching engine. Set ANTHROPIC_API_KEY to enable full AI mode.'}
            </p>
          </div>
          <span className={`pill ${aiAvailable ? 'mint' : 'gray'}`}>{aiAvailable ? 'AI connected' : 'Offline engine'}</span>
        </div>
      </div>

      <SectionTitle>Account</SectionTitle>
      <div className="card">
        <b>Reset all progress</b>
        <p className="soft small mt4">Clears your profile, XP, streak, words and lessons. This cannot be undone.</p>
        <button className="btn ghost mt16" style={{ color: 'var(--danger)', borderColor: '#f5c8c8' }} onClick={() => setConfirmReset(true)}>
          Reset everything
        </button>
      </div>

      <div className="card flat mt24" style={{ textAlign: 'center', padding: 18 }}>
        <b>Vocaby</b> <span className="soft small">· Learn. Practice. Speak.</span>
        <p className="small faint mt4">Your personal AI language teacher · v1.0</p>
      </div>

      <Modal open={confirmReset} onClose={() => setConfirmReset(false)}>
        <h3>Reset all progress?</h3>
        <p className="soft small mt8">Your profile, XP, streak, words and lessons will be deleted. This cannot be undone.</p>
        <div className="row mt24">
          <button className="btn ghost grow" onClick={() => setConfirmReset(false)}>Cancel</button>
          <button
            className="btn grow"
            style={{ background: 'var(--danger)' }}
            onClick={() => {
              resetAll();
              router.push('/');
            }}
          >
            Yes, reset
          </button>
        </div>
      </Modal>
    </Layout>
  );
}
