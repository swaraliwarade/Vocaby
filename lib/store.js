// Vocaby client-side state: persisted to localStorage.
// Everything about the learner lives here: profile, XP, streak, words, weak areas, lessons, logs.

const STORAGE_KEY = 'vocaby:state:v1';

export function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function yesterdayKey() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function defaultState() {
  return {
    version: 1,
    profile: null, // { name, language, level, goal, goalCustom, dailyMinutes, onboarded, createdAt }
    settings: { aiMode: 'auto', reducedEmoji: false, dailyGoalEnabled: true },
    stats: {
      xp: 0,
      streak: 0,
      lastActiveDay: null,
      totalMinutes: 0,
      practiceSessions: 0,
      quizzesTaken: 0,
      challenges: {}, // { [date]: { xp, title } }
      events: [], // { type, at } — used for the history chart
    },
    words: {}, // key `${lang}:${target.toLowerCase()}` -> word record
    concepts: {}, // concept key -> { attempts, correct, lastAt }
    lessons: {}, // lessonId -> { completedAt, vocabPct, grammarPct, understandingPct, xp }
    quizResults: [], // { at, score, total, skillBreakdown }
    tutorLog: [], // { role: 'user'|'ai', text, at }
    practiceLog: {}, // scenarioId -> { sessions, lastAt }
  };
}

let cached = null;

export function loadState() {
  if (typeof window === 'undefined') return defaultState();
  if (cached) return cached;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    cached = { ...defaultState(), ...parsed, stats: { ...defaultState().stats, ...(parsed.stats || {}) } };
    return cached;
  } catch {
    return defaultState();
  }
}

export function saveState(state) {
  cached = state;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage full / private mode — ignore */
    }
  }
  return state;
}

export function resetState() {
  cached = null;
  if (typeof window !== 'undefined') window.localStorage.removeItem(STORAGE_KEY);
  return defaultState();
}

// --- Pure update helpers ----------------------------------------------------

function pushEvent(state, type) {
  const events = (state.stats.events || []).slice(-59);
  events.push({ type, at: Date.now() });
  state.stats.events = events;
}

// Streak logic: any activity today keeps/bumps the streak, activity after a gap resets it.
export function recordActivity(state, type = 'activity', xp = 0) {
  const today = todayKey();
  const yesterday = yesterdayKey();
  if (state.stats.lastActiveDay !== today) {
    if (state.stats.lastActiveDay === yesterday) {
      state.stats.streak += 1;
    } else {
      state.stats.streak = 1;
    }
    state.stats.lastActiveDay = today;
  }
  state.stats.xp += xp;
  pushEvent(state, type);
  return saveState(state);
}

export function addXP(state, amount) {
  state.stats.xp += amount;
  return saveState(state);
}

export function wordKey(lang, target) {
  return `${lang}:${String(target).toLowerCase().trim()}`;
}

export function masteryOf(w) {
  if (!w || !w.attempts) return 0;
  return Math.min(100, Math.round((100 * w.correct) / w.attempts));
}

export function wordStatus(w) {
  const m = masteryOf(w);
  if (m >= 90) return 'Mastered';
  if (m >= 50) return 'Familiar';
  return 'Learning';
}

export function upsertWord(state, lang, item, opts = {}) {
  // item: { target, meaning, pron?, grammar? } ; opts: { correct? }
  const key = wordKey(lang, item.target);
  const existing = state.words[key];
  const correct = opts.correct !== undefined ? opts.correct : true;
  const word = existing || {
    target: item.target,
    meaning: item.meaning,
    pron: item.pron || '',
    grammar: item.grammar || '',
    lang,
    learnedAt: Date.now(),
    attempts: 0,
    correct: 0,
    reviews: 0,
    lastReview: 0,
  };
  word.attempts += 1;
  if (correct) word.correct += 1;
  word.reviews += 1;
  word.lastReview = Date.now();
  state.words[key] = word;
  return word;
}

export function reviewWord(state, key, correct) {
  const w = state.words[key];
  if (!w) return null;
  w.attempts += 1;
  if (correct) w.correct += 1;
  w.reviews += 1;
  w.lastReview = Date.now();
  return w;
}

export function recordConcept(state, concept, correct) {
  if (!concept) return;
  const c = state.concepts[concept] || { attempts: 0, correct: 0, lastAt: 0 };
  c.attempts += 1;
  if (correct) c.correct += 1;
  c.lastAt = Date.now();
  state.concepts[concept] = c;
}

export function completeLesson(state, lesson, results) {
  const today = todayKey();
  state.lessons[lesson.id] = {
    completedAt: today,
    vocabPct: results.vocabPct,
    grammarPct: results.grammarPct,
    understandingPct: results.understandingPct,
    xp: results.xp,
  };
  state.stats.totalMinutes = (state.stats.totalMinutes || 0) + 4; // ~4 min per lesson
  recordActivity(state, 'lesson', results.xp);
  return saveState(state);
}

export function logPracticeSession(state, scenarioId, minutes) {
  const log = state.practiceLog[scenarioId] || { sessions: 0, lastAt: 0 };
  log.sessions += 1;
  log.lastAt = Date.now();
  state.practiceLog[scenarioId] = log;
  state.stats.practiceSessions += 1;
  state.stats.totalMinutes += minutes;
  recordActivity(state, 'practice', 20);
  return saveState(state);
}

export function saveQuiz(state, result) {
  state.quizResults.push({ ...result, at: Date.now() });
  state.stats.quizzesTaken += 1;
  if (!state.stats.bestQuiz || result.score / result.total > state.stats.bestQuiz.score / state.stats.bestQuiz.total) {
    state.stats.bestQuiz = result;
  }
  recordActivity(state, 'quiz', Math.round(result.score * 8));
  return saveState(state);
}

export function completeChallenge(state, date, xp, title) {
  state.stats.challenges[date] = { xp, title };
  recordActivity(state, 'challenge', xp);
  return saveState(state);
}

export function setProfile(state, profile) {
  state.profile = { ...profile, onboarded: true, createdAt: profile.createdAt || Date.now() };
  return saveState(state);
}

export function appendTutor(state, role, text) {
  state.tutorLog = (state.tutorLog || []).concat([{ role, text, at: Date.now() }]).slice(-200);
  return saveState(state);
}

export function clearTutor(state) {
  state.tutorLog = [];
  return saveState(state);
}
