import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import Layout from '@/components/Layout';
import { useVocaby } from '@/lib/useVocaby';
import { ProgressBar, StatCard, SectionTitle, Pill, EmptyState } from '@/components/ui';
import { getCurriculum, nextLesson, lessonCount } from '@/lib/data/curriculum';
import { LANGUAGES } from '@/lib/data/languages';
import { weakConcepts, conceptLabel } from '@/lib/engine';
import { greeting } from '@/lib/format';
import { todayKey as storeTodayKey } from '@/lib/store';

export default function Home() {
  const { state, loading } = useVocaby();
  const router = useRouter();

  useEffect(() => {
    if (!loading && (!state || !state.profile || !state.profile.onboarded)) router.replace('/');
  }, [loading, state, router]);

  if (loading || !state || !state.profile || !state.profile.onboarded) return null;

  const p = state.profile;
  const L = LANGUAGES[p.language];
  const cur = getCurriculum(p.language);
  const doneCount = Object.keys(state.lessons || {}).length;
  const total = lessonCount(p.language);
  const progressPct = Math.round((doneCount / total) * 100);
  const next = nextLesson(p.language, Object.keys(state.lessons || {}));
  const today = storeTodayKey();
  const weak = weakConcepts(state, 2);
  const wordsToday = Object.values(state.words || {}).filter(
    (w) => new Date(w.learnedAt).toDateString() === new Date().toDateString()
  ).length;
  const lessonToday = Object.values(state.lessons || {}).some((l) => l.completedAt === today);
  const quizToday = (state.quizResults || []).some((q) => new Date(q.at).toDateString() === new Date().toDateString());
  const practiceToday = Object.values(state.practiceLog || {}).some((l) => new Date(l.lastAt).toDateString() === new Date().toDateString());
  const challengeDone = Boolean(state.stats.challenges[today]);

  const goals = [
    { label: 'Learn 5 new words', done: wordsToday >= 5 },
    { label: "Complete today's lesson", done: lessonToday },
    { label: 'Finish the mini quiz', done: quizToday },
    { label: 'Practice conversation', done: practiceToday },
  ];
  const goalsDone = goals.filter((g) => g.done).length;

  return (
    <Layout active="/home">
      <h1 className="page-title">{greeting(p.name)}</h1>
      <p className="page-sub">
        You&apos;re learning {L.flag} {L.name}
      </p>

      {/* Progress */}
      <div className="card mt24">
        <div className="row between wrap">
          <div>
            <b style={{ fontSize: 16 }}>{cur.levels[0]} — {doneCount > 0 ? 'Learning' : 'Beginner'}</b>
            <div className="soft small">{progressPct}% complete · {doneCount} of {total} lessons</div>
          </div>
          <Pill tone={progressPct >= 100 ? 'mint' : ''}>{progressPct >= 100 ? 'Completed 🎉' : `${progressPct}%`}</Pill>
        </div>
        <div className="mt16">
          <ProgressBar value={progressPct} />
        </div>
      </div>

      {/* Continue learning */}
      <SectionTitle>Continue Learning</SectionTitle>
      {next ? (
        <div className="card hoverable clickable" onClick={() => router.push(`/learn/${next.id}`)}>
          <div className="row between wrap">
            <div className="row">
              <div style={{ fontSize: 34 }}>{next.emoji}</div>
              <div>
                <div className="soft small">Lesson {next.id.split('-')[1].replace(/^0/, '')} — {cur.modules.find((m) => m.id === next.module)?.title}</div>
                <b style={{ fontSize: 17 }}>{next.title}</b>
                <p className="soft small mt8" style={{ maxWidth: 560 }}>{next.desc}</p>
              </div>
            </div>
            <button className="btn">Continue Lesson →</button>
          </div>
        </div>
      ) : (
        <div className="card">
          <EmptyState emoji="🏆" text="Curriculum complete!" sub="You finished this track. Try the daily challenge or practice conversations." />
        </div>
      )}

      <div className="grid grid-2">
        {/* Today's goals */}
        <div>
          <SectionTitle>Today&apos;s Goals</SectionTitle>
          <div className="card">
            {goals.map((g) => (
              <div key={g.label} className="row mb16" style={{ alignItems: 'flex-start' }}>
                <span style={{ fontSize: 17, marginRight: 4 }}>{g.done ? '☑' : '☐'}</span>
                <span className={g.done ? 'soft' : ''} style={{ textDecoration: g.done ? 'line-through' : 'none' }}>
                  {g.label}
                </span>
              </div>
            ))}
            <div className="divider" />
            <div className="row between">
              <span className="small soft">{goalsDone} of {goals.length} done today</span>
              <Link href="/daily" className="small" style={{ color: 'var(--primary-deep)', fontWeight: 700 }}>
                {challengeDone ? 'Daily challenge done 🎉' : 'Take today\u2019s challenge →'}
              </Link>
            </div>
          </div>
        </div>

        {/* Adaptive hint */}
        <div>
          <SectionTitle>Vocaby&apos;s Focus For You</SectionTitle>
          <div className="card">
            {weak.length > 0 ? (
              <>
                <p className="soft small">
                  I noticed <b>{weak.map((w) => conceptLabel(w.key)).join(' and ')}</b> could use a little more practice. Let&apos;s reinforce it before moving on.
                </p>
                <div className="row mt16 wrap">
                  <Link href="/quiz" className="btn sm">Practice weak areas</Link>
                  <Link href="/tutor" className="btn sm ghost">Ask the tutor</Link>
                </div>
              </>
            ) : (
              <>
                <p className="soft small">
                  No weak areas yet — you&apos;re on a great path. Keep your streak alive and the review system will make sure nothing slips.
                </p>
                <div className="row mt16 wrap">
                  <Link href="/learn" className="btn sm">Start a lesson</Link>
                  <Link href="/practice" className="btn sm ghost">Practice speaking</Link>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Stats */}
      <SectionTitle>Your Stats</SectionTitle>
      <div className="grid grid-4">
        <StatCard emoji="🔥" num={state.stats.streak} label="day streak" />
        <StatCard emoji="⭐" num={state.stats.xp} label="XP" />
        <StatCard emoji="📚" num={Object.keys(state.words || {}).length} label="words learned" />
        <StatCard emoji="🎯" num={doneCount} label="lessons completed" />
      </div>
    </Layout>
  );
}
