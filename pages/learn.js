import { useEffect } from 'react';
import { useRouter } from 'next/router';
import Layout from '@/components/Layout';
import { useVocaby } from '@/lib/useVocaby';
import { Pill, SectionTitle } from '@/components/ui';
import { getCurriculum, nextLesson } from '@/lib/data/curriculum';
import { LANGUAGES } from '@/lib/data/languages';

export default function Learn() {
  const { state, loading } = useVocaby();
  const router = useRouter();

  useEffect(() => {
    if (!loading && (!state || !state.profile || !state.profile.onboarded)) router.replace('/');
  }, [loading, state, router]);

  if (loading || !state || !state.profile || !state.profile.onboarded) return null;

  const p = state.profile;
  const L = LANGUAGES[p.language];
  const cur = getCurriculum(p.language);
  const done = state.lessons || {};
  const doneCount = Object.keys(done).length;
  const next = nextLesson(p.language, Object.keys(done));
  const currentId = next ? next.id : null;

  return (
    <Layout active="/learn">
      <div className="row between wrap">
        <div>
          <h1 className="page-title">Learn {L.name} {L.flag}</h1>
          <p className="page-sub">A structured path — {cur.levels[0]} · {doneCount} of {cur.lessons.length} lessons done</p>
        </div>
        <div className="row wrap">
          <Pill tone="mint">{doneCount}/{cur.lessons.length} complete</Pill>
          <Pill>{cur.levels[0]}</Pill>
        </div>
      </div>

      {cur.modules.map((mod) => {
        const lessons = cur.lessons.filter((l) => l.module === mod.id);
        const modDone = lessons.filter((l) => done[l.id]).length;
        return (
          <div key={mod.id}>
            <SectionTitle>
              Module {mod.id} — {mod.title}
              <Pill tone="gray">{modDone}/{lessons.length}</Pill>
            </SectionTitle>
            <p className="soft small" style={{ marginTop: -8, marginBottom: 14 }}>{mod.desc}</p>
            <div className="grid" style={{ gap: 10 }}>
              {lessons.map((lesson) => {
                const isDone = Boolean(done[lesson.id]);
                const isCurrent = lesson.id === currentId;
                const num = lesson.id.split('-')[1].replace(/^0/, '');
                return (
                  <div
                    key={lesson.id}
                    className={`card lesson-card hoverable ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''}`}
                    onClick={() => router.push(`/learn/${lesson.id}`)}
                  >
                    <div className="lesson-num">{isDone ? '✓' : num}</div>
                    <div className="lesson-emoji">{lesson.emoji}</div>
                    <div className="grow">
                      <div className="row">
                        <b style={{ fontSize: 15 }}>{lesson.title}</b>
                        {isDone && <Pill tone="mint">Done</Pill>}
                        {isCurrent && <Pill>Next up</Pill>}
                      </div>
                      <p className="soft small mt8">{lesson.desc}</p>
                    </div>
                    <span className="faint">{lesson.review ? '🔄 Review' : '→'}</span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </Layout>
  );
}
