import { useEffect, useMemo } from 'react';
import { useRouter } from 'next/router';
import Layout from '@/components/Layout';
import { useVocaby } from '@/lib/useVocaby';
import { Ring, ProgressBar, StatCard, SectionTitle } from '@/components/ui';
import { getCurriculum, lessonCount } from '@/lib/data/curriculum';
import { LANGUAGES } from '@/lib/data/languages';
import { computeSkills } from '@/lib/engine';
import { formatMinutes } from '@/lib/format';

export default function Progress() {
  const { state, loading } = useVocaby();
  const router = useRouter();

  useEffect(() => {
    if (!loading && (!state || !state.profile || !state.profile.onboarded)) router.replace('/');
  }, [loading, state, router]);

  const skills = useMemo(
    () => (state && state.profile ? computeSkills(state, state.profile.language) : []),
    [state]
  );

  const history = useMemo(() => {
    if (!state) return [];
    const days = [];
    const events = state.stats.events || [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
      const count = events.filter((e) => {
        const ed = new Date(e.at);
        return `${ed.getFullYear()}-${ed.getMonth() + 1}-${ed.getDate()}` === key;
      }).length;
      days.push({ key, count, label: d.toLocaleDateString('en', { weekday: 'short' }) });
    }
    const max = Math.max(1, ...days.map((d) => d.count));
    return days.map((d) => ({ ...d, h: Math.round((d.count / max) * 100) }));
  }, [state]);

  if (loading || !state || !state.profile || !state.profile.onboarded) return null;

  const p = state.profile;
  const L = LANGUAGES[p.language];
  const cur = getCurriculum(p.language);
  const doneCount = Object.keys(state.lessons || {}).length;
  const total = lessonCount(p.language);
  const overall = Math.round((doneCount / total) * 100);
  const weak = Object.entries(state.concepts || {})
    .map(([k, c]) => ({ key: k, ratio: c.correct / Math.max(1, c.attempts), attempts: c.attempts }))
    .filter((c) => c.attempts >= 2 && c.ratio < 0.75)
    .sort((a, b) => a.ratio - b.ratio)
    .slice(0, 3);

  return (
    <Layout active="/progress">
      <h1 className="page-title">📊 Progress</h1>
      <p className="page-sub">Your journey in {L.flag} {L.name} — built from real activity, not guesses.</p>

      <div className="grid grid-2 mt24">
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          <Ring value={overall} size={96} stroke={9} tone="gold" />
          <div>
            <b style={{ fontSize: 18 }}>Overall Progress</b>
            <div className="soft mt8">{cur.levels[0]} → {overall}% complete</div>
            <div className="soft small">{doneCount} of {total} lessons</div>
          </div>
        </div>

        <div className="card">
          <b>Skills</b>
          <div className="mt16">
            {skills.map((s) => (
              <div key={s.key} className="skill-row">
                <span className="small soft">{s.label}</span>
                <ProgressBar value={s.value} tone={s.key === 'conversation' ? 'mint' : ''} />
                <b className="small" style={{ textAlign: 'right' }}>{s.value}%</b>
              </div>
            ))}
          </div>
        </div>
      </div>

      {weak.length > 0 && (
        <div className="card mt24" style={{ background: 'var(--gold-soft)', borderColor: '#ffe0ad' }}>
          <b>Areas to strengthen</b>
          <div className="row wrap mt8">
            {weak.map((w) => (
              <span key={w.key} className="pill gold">{w.key} · {Math.round(w.ratio * 100)}%</span>
            ))}
          </div>
          <p className="small soft mt8">Vocaby will weave these into your next lessons and quizzes automatically.</p>
        </div>
      )}

      <SectionTitle>Statistics</SectionTitle>
      <div className="grid grid-4">
        <StatCard emoji="📚" num={doneCount} label="lessons completed" />
        <StatCard emoji="📖" num={Object.keys(state.words || {}).length} label="words learned" />
        <StatCard emoji="💬" num={state.stats.practiceSessions} label="practice sessions" />
        <StatCard emoji="⏱️" num={formatMinutes(state.stats.totalMinutes)} label="total learning time" />
      </div>

      <SectionTitle>Learning History</SectionTitle>
      <div className="card">
        <p className="small soft mb16">Your activity over the last 14 days</p>
        <div className="chart">
          {history.map((d) => (
            <div key={d.key} className="bar" style={{ height: `${Math.max(d.h, d.count ? 6 : 2)}%` }} title={`${d.count} activities`}>
              {d.count > 0 && <span>{d.count}</span>}
            </div>
          ))}
        </div>
        <div className="row between small faint mt32">
          <span>14 days ago</span>
          <span>Today</span>
        </div>
      </div>
    </Layout>
  );
}
