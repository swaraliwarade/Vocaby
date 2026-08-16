// Vocaby teaching engine — runs fully offline (pure JS, works client-side and server-side).
// Powers answer checking, adaptive quizzes, smart review, daily challenges, skills,
// the conversation feedback heuristics and the offline tutor persona.

import { CURRICULUM, getCurriculum, getLesson } from '@/lib/data/curriculum';
import { LANGUAGES, LEVELS } from '@/lib/data/languages';
import { masteryOf } from '@/lib/store';

// --- Text helpers -------------------------------------------------------------

export function normalize(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[.,!?¿¡。、…:;]/g, ' ')
    .replace(/[‘’'`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function fold(s) {
  // strip diacritics/umlaut marks so 'fünf' matches 'funf', 'café' matches 'cafe'
  return normalize(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function levenshtein(a, b) {
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  const dp = Array.from({ length: m + 1 }, (_, i) => [i, ...new Array(n).fill(0)]);
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return dp[m][n];
}

// --- Answer checking -----------------------------------------------------------

// Returns { status: 'correct'|'close'|'incorrect'|'empty', matched?, note? }
export function checkAnswer(userInput, answers) {
  const u = normalize(userInput);
  if (!u) return { status: 'empty' };
  const fu = fold(u);
  for (const a of answers) {
    if (normalize(a) === u) return { status: 'correct', matched: a };
  }
  for (const a of answers) {
    if (fold(a) === fu) return { status: 'correct', matched: a, note: 'Careful with accents and umlauts — good job!' };
  }
  let best = null;
  let bestDist = Infinity;
  for (const a of answers) {
    const na = normalize(a);
    const d = levenshtein(fu, fold(na));
    if (d < bestDist) {
      bestDist = d;
      best = na;
    }
  }
  if (best && bestDist <= 2 && bestDist <= Math.max(1, Math.floor(fu.length / 3))) {
    return { status: 'close', matched: best };
  }
  for (const a of answers) {
    const na = normalize(a);
    if (u.includes(na) || na.includes(u)) {
      return { status: 'correct', matched: a, note: 'Spotted the key phrase — well done!' };
    }
  }
  return { status: 'incorrect', matched: best };
}

// For open/free-production turns: each group is an array of acceptable phrases,
// at least one of which must appear in the answer.
export function checkGroups(userInput, groups) {
  const u = normalize(userInput);
  const fu = fold(u);
  const results = groups.map((group) => ({
    met: group.some((phrase) => fu.includes(fold(phrase))),
    phrase: group[0],
  }));
  const metCount = results.filter((r) => r.met).length;
  const status = metCount === groups.length ? 'correct' : metCount >= groups.length - 1 ? 'close' : 'incorrect';
  return { status, results, metCount, total: groups.length };
}

export function feedbackFor(result, lesson) {
  if (result.status === 'correct') {
    return {
      title: '✅ Correct!',
      detail: result.note || 'Exactly right. Keep that pattern in mind — it will reappear in later lessons.',
      xp: 10,
    };
  }
  if (result.status === 'close') {
    return {
      title: '🟡 Almost!',
      detail: `You were very close. The answer is: "${result.matched}". Watch the spelling and try again in the next exercise.`,
      xp: 5,
    };
  }
  if (result.status === 'empty') {
    return { title: '💡 Try it', detail: 'Give it your best attempt — mistakes are part of learning.', xp: 0 };
  }
  const answer = (lesson.turn.answers || [])[0] || '';
  return {
    title: '❌ Not quite.',
    detail: `Here\u2019s a hint: think of the pattern from this lesson. The answer starts with "${answer.split(' ')[0] || ''}…" — try to build it yourself before revealing.`,
    xp: 0,
    answer,
  };
}

// --- Review scheduling ---------------------------------------------------------

// Words most in need of review: lowest mastery first, then oldest review.
export function pickReviewWords(state, lang, count = 3, exclude = []) {
  const words = Object.values(state.words).filter(
    (w) => w.lang === lang && !exclude.includes(w.target)
  );
  words.sort((a, b) => {
    const ma = masteryOf(a);
    const mb = masteryOf(b);
    if (ma !== mb) return ma - mb;
    return (a.lastReview || 0) - (b.lastReview || 0);
  });
  return words.slice(0, count);
}

export function weakConcepts(state, top = 3) {
  return Object.entries(state.concepts || {})
    .map(([key, c]) => ({ key, ...c, ratio: c.correct / Math.max(1, c.attempts) }))
    .filter((c) => c.attempts >= 2 && c.ratio < 0.75)
    .sort((a, b) => a.ratio - b.ratio)
    .slice(0, top);
}

// --- Quiz generation -----------------------------------------------------------

const QUIZ_TYPES = ['mc', 'mc-reverse', 'type', 'fill', 'article'];

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function generateQuiz(state, lang, opts = {}) {
  const count = opts.count || 8;
  const allWords = Object.values(state.words).filter((w) => w.lang === lang);
  const learned = allWords.filter((w) => masteryOf(w) >= 40);
  const pool = learned.length >= 4 ? learned : allWords;
  if (pool.length < 4) {
    // Not enough learned words yet — quiz the first lessons' vocab.
    const c = getCurriculum(lang);
    const flat = c.lessons.filter((l) => !l.review).slice(0, 3).flatMap((l) => l.vocab);
    const seen = new Set();
    flat.forEach((v) => seen.set(v[0].toLowerCase(), v));
    return Array.from(seen.values()).slice(0, count).map((v) => mcQuestion(lang, { target: v[0], meaning: v[1] }, flat));
  }

  // Priority: weak/old words first so the quiz adapts to what needs review.
  const ordered = shuffle(pool).sort((a, b) => {
    const ma = masteryOf(a);
    const mb = masteryOf(b);
    if (ma !== mb) return ma - mb;
    return (a.lastReview || 0) - (b.lastReview || 0);
  });

  const questions = [];
  const used = new Set();
  const typeSeq = shuffle(QUIZ_TYPES);
  for (let i = 0; i < count && ordered.length; i++) {
    const word = ordered[i % ordered.length];
    if (used.has(word.target)) continue;
    used.add(word.target);
    const type = typeSeq[i % typeSeq.length];
    const q =
      type === 'mc' ? mcQuestion(lang, word, pool) :
      type === 'mc-reverse' ? mcReverseQuestion(lang, word, pool) :
      type === 'type' ? typeQuestion(lang, word) :
      type === 'article' && word.target.startsWith('der ') ? articleQuestion(word, pool) :
      fillQuestion(lang, word, pool);
    if (q) questions.push(q);
  }
  return questions.slice(0, count);
}

function distractors(pool, exclude) {
  return shuffle(pool.filter((w) => w.target !== exclude && w.meaning !== undefined)).slice(0, 3);
}

function mcQuestion(lang, word, pool) {
  const opts = distractors(pool, word.target).map((w) => w.meaning);
  if (opts.length < 3) return null;
  const options = shuffle([word.meaning, ...opts]);
  return {
    type: 'mc',
    prompt: `What does "${word.target}" mean?`,
    options,
    answer: word.meaning,
    concept: 'vocabulary',
    explain: `"${word.target}" means "${word.meaning}" in ${LANGUAGES[lang].name}.`,
  };
}

function mcReverseQuestion(lang, word, pool) {
  const opts = distractors(pool, word.target).map((w) => w.target);
  if (opts.length < 3) return null;
  const options = shuffle([word.target, ...opts]);
  return {
    type: 'mc',
    prompt: `How do you say "${word.meaning}" in ${LANGUAGES[lang].name}?`,
    options,
    answer: word.target,
    concept: 'vocabulary',
    explain: `"${word.meaning}" is "${word.target}" in ${LANGUAGES[lang].name}.`,
  };
}

function typeQuestion(lang, word) {
  return {
    type: 'type',
    prompt: `Type the ${LANGUAGES[lang].name} for: "${word.meaning}"`,
    answers: [word.target, word.pron].filter(Boolean),
    concept: 'vocabulary',
    explain: `"${word.meaning}" is "${word.target}" in ${LANGUAGES[lang].name}.`,
  };
}

function articleQuestion(word, pool) {
  const article = word.target.split(' ')[0];
  const noun = word.target.split(' ').slice(1).join(' ');
  return {
    type: 'mc',
    prompt: `___ ${noun} (${word.meaning})`,
    options: shuffle(['der', 'die', 'das', ...shuffle(pool.map((w) => w.target.split(' ')[0]).filter((a) => ['der', 'die', 'das'].includes(a) && a !== article)).slice(0, 2)]).slice(0, 3),
    answer: article,
    concept: 'articles',
    explain: `"${word.target}" takes the article "${article}". Learn the article together with the noun!`,
  };
}

function fillQuestion(lang, word, pool) {
  // find an example sentence in the curriculum containing this word
  const lessons = getCurriculum(lang).lessons;
  for (const lesson of lessons) {
    for (const [ex, exMeaning] of lesson.examples || []) {
      if (ex.toLowerCase().includes(word.target.toLowerCase()) && ex.length < 40) {
        const blanked = ex.replace(new RegExp(word.target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '___');
        const opts = distractors(pool, word.target).map((w) => w.target);
        const options = shuffle([word.target, ...opts]);
        return {
          type: 'mc',
          prompt: `Complete: "${blanked}"`,
          sub: exMeaning,
          options,
          answer: word.target,
          concept: 'grammar',
          explain: `The full sentence is: "${ex}" — ${exMeaning}.`,
        };
      }
    }
  }
  return null;
}

// Single-word MCQ used by lesson smart review: random direction (target→meaning or meaning→target).
export function wordMC(lang, word, pool) {
  return Math.random() < 0.5
    ? mcQuestion(lang, word, pool)
    : mcReverseQuestion(lang, word, pool);
}

// --- Placement test -------------------------------------------------------------

// A quick adaptive-ish estimate for new learners, before any words are learned.
export function placementQuiz(lang, count = 6) {
  const cur = getCurriculum(lang);
  const lessons = cur.lessons.filter((l) => !l.review).slice(0, 3);
  const flat = lessons.flatMap((l) => l.vocab);
  const seen = new Map();
  flat.forEach((v) => { if (!seen.has(v[0].toLowerCase())) seen.set(v[0].toLowerCase(), { target: v[0], meaning: v[1] }); });
  const pool = Array.from(seen.values());
  const picked = shuffle(pool).slice(0, Math.min(count, pool.length));
  const questions = [];
  picked.forEach((w, i) => {
    const q = i % 2 === 0 ? mcQuestion(lang, w, pool) : mcReverseQuestion(lang, w, pool);
    if (q) questions.push(q);
  });
  return questions;
}

// --- Skills & level ------------------------------------------------------------

export function computeSkills(state, lang) {
  const words = Object.values(state.words).filter((w) => w.lang === lang);
  const concepts = Object.values(state.concepts || {});
  const lessonsDone = Object.values(state.lessons || {});
  const vocab =
    words.length === 0 ? 0 : Math.round(words.reduce((s, w) => s + masteryOf(w), 0) / words.length);
  const grammar =
    concepts.length === 0
      ? 50
      : Math.round((concepts.reduce((s, c) => s + c.correct, 0) / Math.max(1, concepts.reduce((s, c) => s + c.attempts, 0))) * 100);
  const reading =
    lessonsDone.length === 0
      ? 0
      : Math.round(lessonsDone.reduce((s, l) => s + (l.vocabPct || 0), 0) / lessonsDone.length);
  const writing =
    lessonsDone.length === 0
      ? 0
      : Math.round(lessonsDone.reduce((s, l) => s + (l.understandingPct || 0), 0) / lessonsDone.length);
  const practice = state.stats && state.stats.practiceSessions > 0 ? Math.min(95, 40 + state.stats.practiceSessions * 5) : 0;
  return [
    { key: 'vocabulary', label: 'Vocabulary', value: vocab },
    { key: 'grammar', label: 'Grammar', value: grammar },
    { key: 'reading', label: 'Reading', value: reading },
    { key: 'writing', label: 'Writing', value: writing },
    { key: 'conversation', label: 'Conversation', value: practice },
  ];
}

export function estimateLevel(score, total) {
  const r = score / total;
  if (r < 0.3) return 'absolute';
  if (r < 0.5) return 'beginner';
  if (r < 0.7) return 'elementary';
  if (r < 0.85) return 'intermediate';
  return 'advanced';
}

// --- Daily challenge -----------------------------------------------------------

function hashSeed(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

const POLITE = {
  de: ['bitte', 'danke', 'guten tag', 'guten morgen', 'hallo', 'tschüss', 'entschuldigung'],
  fr: ['s il vous plait', 'merci', 'bonjour', 'bonsoir', 'pardon', 'au revoir'],
  es: ['por favor', 'gracias', 'hola', 'buenos días', 'buenas', 'perdón', 'adiós'],
  ja: ['ください', 'おねがいします', 'ありがとう', 'すみません', 'こんにちは'],
};

const QUESTION_WORDS = {
  de: ['wie', 'was', 'wo', 'wer', 'woher', 'warum', 'wann'],
  fr: ['qui', 'quoi', 'où', 'ou', 'comment', 'pourquoi', 'quand'],
  es: ['qué', 'que', 'quién', 'quien', 'dónde', 'donde', 'cómo', 'como', 'por qué', 'por que', 'cuándo', 'cuando'],
  ja: ['ですか', 'か', 'なん', 'どこ'],
};

export function generateDailyChallenge(state, lang) {
  const day = new Date();
  const dayStr = `${day.getFullYear()}-${day.getMonth() + 1}-${day.getDate()}`;
  const seed = hashSeed(`${dayStr}:${lang}`);
  const scenarios = [
    { title: 'Order food or a drink', prompt: 'Order a drink or a snack. Greet the server, say what you want, and ask for the bill politely.' },
    { title: 'Introduce yourself', prompt: 'Introduce yourself: say your name, where you\u2019re from, and ask the other person a question.' },
    { title: 'Ask for directions', prompt: 'Ask where the train station is, understand the answer, and thank the person.' },
    { title: 'Buy something', prompt: 'Ask the price of an item, say you\u2019ll take it, and thank the shop assistant.' },
  ];
  const sc = scenarios[seed % scenarios.length];
  const words = Object.values(state.words).filter((w) => w.lang === lang);
  const learned = shuffle(words).slice(0, 3);
  const vocab = learned.map((w) => w.target);
  const requirements = [
    'Use 3 vocabulary words you\u2019ve learned',
    'Ask 1 question',
    'Use 1 polite expression',
  ];
  const vocabGoal = learned.map((w) => w.target).join(', ') || 'any words from your lessons';
  return {
    id: `${dayStr}-${lang}-${seed % 4}`,
    title: sc.title,
    prompt: `${sc.prompt} (Try to use: ${vocabGoal})`,
    requirements,
    vocab,
    evaluate(text) {
      const u = normalize(text);
      const fu = fold(u);
      if (!u) return { score: 0, xp: 0, feedback: 'Write at least one sentence to complete the challenge.' };
      let met = 0;
      const checks = [];
      const usedWords = learned.filter((w) => fu.includes(fold(w.target))).length;
      const wordReq = learned.length ? usedWords >= Math.min(2, learned.length) : true;
      if (wordReq) met++;
      checks.push({ label: requirements[0], ok: wordReq, detail: wordReq ? '' : `Try to include words like: ${vocabGoal}` });
      const hasQ = QUESTION_WORDS[lang]?.some((q) => fu.includes(q)) || u.includes('?');
      if (hasQ) met++;
      checks.push({ label: requirements[1], ok: hasQ, detail: hasQ ? '' : 'Add a question to your challenge — e.g. "Wie viel kostet das?"' });
      const hasPolite = (POLITE[lang] || []).some((p) => fu.includes(p));
      if (hasPolite) met++;
      checks.push({ label: requirements[2], ok: hasPolite, detail: hasPolite ? '' : 'Add a polite word — bitte, danke, merci, gracias, おねがいします…' });
      const score = met;
      const xp = 20 + met * 15;
      return { score, met, xp, checks, feedback: `You met ${met} of 3 requirements. ${met === 3 ? 'Challenge complete! 🎉' : 'Keep going — every attempt counts.'}` };
    },
  };
}

// --- Conversation feedback (offline heuristics) --------------------------------

export function computeConversationFeedback(events, script) {
  const total = events.length;
  const matched = events.filter((e) => e.matched).length;
  const partial = events.filter((e) => e.partial).length;
  const wordsUsed = events.reduce((s, e) => s + (e.wordCount || 0), 0);
  const avgWords = total ? Math.round(wordsUsed / total) : 0;

  const grammar = total ? Math.min(95, Math.round(45 + (matched / total) * 45)) : 0;
  const vocabulary = total ? Math.min(95, Math.round(50 + (matched + partial * 0.5) / total * 40)) : 0;
  const naturalness = total ? Math.min(95, Math.round(45 + (matched / total) * 35 + Math.min(1, avgWords / 12) * 10)) : 0;
  const fluency = total ? Math.min(95, Math.round(40 + (matched / total) * 30 + Math.min(1, avgWords / 8) * 20)) : 0;

  const missing = (script || [])
    .filter((_, i) => !events[i]?.matched)
    .slice(0, 3)
    .map((step) => ({ target: step[0], english: step[1] }));

  return {
    grammar,
    vocabulary,
    naturalness,
    fluency,
    mistakes: [
      { label: 'Word order', detail: 'Remember: the verb usually comes second in statements.' },
      { label: 'Article usage', detail: 'Learn der/die/das (or le/la, el/la) together with each noun.' },
      { label: 'Verb conjugation', detail: 'The verb changes with the subject: ich lerne, du lernst, er lernt.' },
    ],
    betterPhrases: missing.length ? missing : [{ target: (script && script[0] && script[0][0]) || '', english: (script && script[0] && script[0][1]) || '' }],
  };
}

// --- Offline tutor -------------------------------------------------------------

const deArticles = `German nouns have grammatical genders. For now, don\u2019t worry about finding a perfect rule for every noun — learn the article together with the noun:
**der Tisch** — the table
**die Lampe** — the lamp
**das Buch** — the book

Think of the article as part of the vocabulary.`;

export function offlineTutor(state, message) {
  const lang = (state.profile && state.profile.language) || 'de';
  const L = LANGUAGES[lang];
  const u = normalize(message);
  const fu = fold(u);
  const lower = String(message || '').toLowerCase();

  // The classic mistake from the spec (example 2)
  if (fu.includes('bin heiße') || fu.includes('bin heisse') || fu.includes('ich bin heiß')) {
    return `Almost! You\u2019re combining two different sentence patterns.

❌ Ich bin heiße Swarali.

You can say:
✅ **Ich heiße Swarali.**
or
✅ **Ich bin Swarali.**

**Ich heiße…** means "My name is…" — **Ich bin…** means "I am…".

### Try again
How would you say: "My name is Alex."`;
  }

  // Articles / gender question
  if (/\b(article|gender|der|die|das)\b/.test(lower) && /(why|difference|explain|article|gender|remember|what)/.test(lower)) {
    return `${deArticles}

### Your turn
Now you try:

___ Buch

A) der
B) die
C) das

Take your time. I\u2019ll use your answer to decide what we should practice next.`;
  }

  // Greeting difference
  if (fu.includes('guten morgen') && fu.includes('guten tag')) {
    return `Great question! Both mean "good day", but they\u2019re used at different times:

**Guten Morgen** — good morning (until around 11am)
**Guten Tag** — good day (from late morning into the afternoon)
**Guten Abend** — good evening (from about 6pm)

In casual situations, **Hallo** works at any time of day.

### Quick check
It\u2019s 9am. Which greeting would you use? (Type it in ${L.name}.)`;
  }

  // "How do I say X?" / translation requests → teach, don't just translate
  const translateMatch = lower.match(/(?:how (?:do|can) (?:i|we|you) (?:say|translate)|what(?:'s| is) .* (?:in|to) (?:german|french|spanish|japanese)|translate)[\s:]*["'“]?([^"'”?\n]+)/i);
  if (translateMatch || /how (do|can) i say/.test(lower)) {
    const phrase = translateMatch ? translateMatch[1].trim() : lower.replace(/.*how (do|can) i say/i, '').trim();
    const hit = findTranslation(lang, phrase);
    if (hit) {
      return `Here\u2019s how you say that:

**${hit.target}** — ${hit.meaning}${hit.pron ? ` (${hit.pron})` : ''}${hit.example ? `\n\nExample: **${hit.example[0]}** — ${hit.example[1]}` : ''}

### Your turn
Now try using it: make a short sentence with **${hit.target}** and I\u2019ll check it.`;
    }
    return `I don\u2019t have that phrase in your lessons yet — but let\u2019s build it.

### Your turn
Try saying it with what you know. For example, to introduce yourself you\u2019d say:
**${L.hello}**, ich heiße … / ich bin … / ich komme aus …

What would you like to say first?`;
  }

  // "I know nothing / start from zero"
  if (/know nothing|start from zero|from zero|absolute beginner|where do i start|beginner/.test(lower)) {
    return `Perfect! We\u2019ll start from zero. No previous knowledge is needed.

## 🇩🇪 Lesson 1: Greetings

Let\u2019s learn three words:

**Hallo** — Hello
**Guten Morgen** — Good morning
**Tschüss** — Bye

### Your turn 👇
How would you say: "Hello"

Type your answer in ${L.name}.`;
  }

  // Greeting
  if (/^(hello|hi|hey|hallo|bonjour|hola|こんにちは)\b/.test(lower)) {
    return `Hallo! 👋 Great to see you practicing.

You\u2019re learning **${L.name}** — you\u2019re at ${state.profile ? levelWord(state.profile.level) : 'the start'}.

### Your turn
How would you say: "Good morning" in ${L.name}?

If you\u2019re not sure yet, we can start with Lesson 1 together — just tell me!`;
  }

  // Thanks
  if (/thank|danke|merci|gracias|ありがとう/.test(lower)) {
    return `You\u2019re welcome! That\u2019s what I\u2019m here for.

What would you like to do next — practice a conversation, review your words, or take a quiz?`;
  }

  // Something written in the target language → encourage + light feedback
  if (/[äöüßéèêàçñáíóú]|[\u3040-\u30ff\u4e00-\u9fff]/.test(lower) || isLikelyTarget(lang, lower)) {
    return `Nice — you\u2019re producing ${L.name}! That\u2019s exactly how you build fluency.

Here\u2019s a small check on what I noticed: keep an eye on word order (the verb likes to sit second) and the little words (articles, prepositions).

### Next step
Try to extend it: add a question to what you just wrote, and I\u2019ll give you feedback.`;
  }

  // Default
  return `I\u2019m your tutor for **${L.name}** — I can:
• explain why something works (e.g. "Why is it *der Tisch* but *die Lampe*?")
• help you say something (e.g. "How do I say \u2018I am studying\u2019?")
• practice with you

### Your turn
Tell me something about yourself in ${L.name} — even one word. I\u2019ll build from there.`;
}

function levelWord(level) {
  const l = LEVELS.find((x) => x.id === level);
  return l ? l.label : 'beginner';
}

function isLikelyTarget(lang, text) {
  // crude: message shorter than 120 chars with no English function words → assume target language
  return !/\b(the|is|and|you|i am|how|what|please|hello)\b/i.test(text) && text.length < 120;
}

function findTranslation(lang, phrase) {
  const p = fold(phrase);
  const cur = CURRICULUM[lang] || CURRICULUM.de;
  for (const lesson of cur.lessons) {
    for (const [target, meaning, pron] of lesson.vocab) {
      if (fold(target) === p || fold(meaning) === p) {
        const ex = (lesson.examples || []).find((e) => e[0].toLowerCase().includes(target.toLowerCase()));
        return { target, meaning, pron, example: ex };
      }
    }
    for (const [target, meaning] of lesson.examples || []) {
      if (fold(meaning) === p || fold(target) === p) {
        return { target, meaning, example: null };
      }
    }
  }
  return null;
}

// --- Lesson evaluation ---------------------------------------------------------

export function evaluateLesson(turnResult, reviewResults, challengeResult, lesson) {
  const reviewScores = reviewResults.map((r) => (r.status === 'correct' ? 100 : r.status === 'close' ? 70 : 40));
  const vocabPct = reviewScores.length ? Math.round(reviewScores.reduce((a, b) => a + b, 0) / reviewScores.length) : 60;
  const turnScore = turnResult.status === 'correct' ? 95 : turnResult.status === 'close' ? 75 : 50;
  const grammarPct = Math.round(turnScore * 0.7 + (reviewScores.length ? vocabPct : 60) * 0.3);
  const understandingPct = Math.round((grammarPct + vocabPct + (challengeResult && challengeResult.score != null ? challengeResult.score * 20 : 60)) / 3);
  const xp = 20 + (turnResult.status === 'correct' ? 10 : turnResult.status === 'close' ? 5 : 0) + Math.round(vocabPct / 10);
  return { vocabPct, grammarPct, understandingPct, xp };
}

export function conceptLabel(key) {
  const map = {
    greetings: 'Greetings', introductions: 'Introductions', numbers: 'Numbers', age: 'Age',
    countries: 'Countries', questions: 'Questions', family: 'Family', food: 'Food', drinks: 'Drinks',
    'daily-routine': 'Daily routine', time: 'Time', shopping: 'Shopping', directions: 'Directions',
    pronouns: 'Pronouns', verbs: 'Verbs', articles: 'Articles', 'word-order': 'Word order',
    negation: 'Negation', 'everyday-words': 'Everyday words', hiragana: 'Hiragana', katakana: 'Katakana',
    'basic-phrases': 'Basic phrases', 'review-1': 'Review 1', 'review-2': 'Review 2', 'review-3': 'Review 3',
    vocabulary: 'Vocabulary', grammar: 'Grammar',
  };
  return map[key] || key;
}
