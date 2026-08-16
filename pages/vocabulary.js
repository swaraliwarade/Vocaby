import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import Layout from '@/components/Layout';
import { useVocaby } from '@/lib/useVocaby';
import { ProgressBar, Pill, EmptyState } from '@/components/ui';
import { getCurriculum } from '@/lib/data/curriculum';
import { masteryOf, wordStatus } from '@/lib/store';

export default function Vocabulary() {
  const { state, loading } = useVocaby();
  const router = useRouter();
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!loading && (!state || !state.profile || !state.profile.onboarded)) router.replace('/');
  }, [loading, state, router]);

  const words = useMemo(() => {
    if (!state || !state.profile) return [];
    return Object.values(state.words)
      .filter((w) => w.lang === state.profile.language)
      .sort((a, b) => masteryOf(b) - masteryOf(a) || (a.learnedAt || 0) - (b.learnedAt || 0));
  }, [state]);

  const examplesByWord = useMemo(() => {
    if (!state || !state.profile) return {};
    const cur = getCurriculum(state.profile.language);
    const map = {};
    for (const lesson of cur.lessons) {
      for (const [target] of lesson.vocab) {
        if (!map[target.toLowerCase()]) {
          const ex = (lesson.examples || []).find((e) => e[0].toLowerCase().includes(target.toLowerCase()));
          if (ex) map[target.toLowerCase()] = ex;
        }
      }
    }
    return map;
  }, [state]);

  if (loading || !state || !state.profile || !state.profile.onboarded) return null;

  const lang = state.profile.language;

  const filtered = words.filter((w) => {
    if (filter !== 'all' && wordStatus(w) !== filter) return false;
    if (query && !(w.target + ' ' + w.meaning).toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  const counts = {
    all: words.length,
    Learning: words.filter((w) => wordStatus(w) === 'Learning').length,
    Familiar: words.filter((w) => wordStatus(w) === 'Familiar').length,
    Mastered: words.filter((w) => wordStatus(w) === 'Mastered').length,
  };

  return (
    <Layout active="/vocabulary">
      <div className="row between wrap">
        <div>
          <h1 className="page-title">🧠 Vocabulary</h1>
          <p className="page-sub">Every word you&apos;ve learned — with spaced review built in.</p>
        </div>
        <Link href="/quiz" className="btn sm">Review weak words →</Link>
      </div>

      <div className="row wrap mt16">
        {['all', 'Learning', 'Familiar', 'Mastered'].map((f) => (
          <button
            key={f}
            className={`btn sm ${filter === f ? '' : 'ghost'}`}
            onClick={() => setFilter(f)}
            style={{ marginRight: 8 }}
          >
            {f} {counts[f] > 0 && <span className="faint">({counts[f]})</span>}
          </button>
        ))}
        <input
          className="input"
          style={{ maxWidth: 240 }}
          placeholder="Search words…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <div className="card mt24">
          <EmptyState
            emoji="📚"
            text={words.length === 0 ? 'No words yet' : 'Nothing matches'}
            sub={words.length === 0 ? 'Complete a lesson to start building your vocabulary.' : 'Try a different filter.'}
          />
          {words.length === 0 && (
            <div className="row center">
              <Link href="/learn" className="btn">Go to Learn →</Link>
            </div>
          )}
        </div>
      ) : (
        <div className="grid vocab-grid mt24">
          {filtered.map((w) => {
            const m = masteryOf(w);
            const ex = examplesByWord[w.target.toLowerCase()];
            return (
              <div key={`${w.lang}:${w.target}`} className="card hoverable">
                <div className="row between">
                  <div className="vocab-word">{w.target}</div>
                  <Pill tone={wordStatus(w) === 'Mastered' ? 'mint' : wordStatus(w) === 'Familiar' ? 'blue' : 'gold'}>
                    {wordStatus(w)}
                  </Pill>
                </div>
                {w.pron && <div className="vocab-pron">{w.pron}</div>}
                <div className="vocab-meaning small mt8">{w.meaning}</div>
                {ex && (
                  <div className="vocab-example">
                    <b>{ex[0]}</b>
                    <span className="en">{ex[1]}</span>
                  </div>
                )}
                <div className="row between small faint mt16">
                  <span>Mastery</span>
                  <b style={{ color: 'var(--ink)' }}>{m}%</b>
                </div>
                <div className="mt8">
                  <ProgressBar value={m} tone={m >= 90 ? 'mint' : m >= 50 ? '' : 'gold'} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Layout>
  );
}
