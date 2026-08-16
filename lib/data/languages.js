// Language metadata. Vocaby currently ships German only; the data model is
// keyed by language code so additional languages can be added later.

export const LANGUAGES = {
  de: {
    code: 'de',
    name: 'German',
    flag: '🇩🇪',
    script: 'Latin',
    levels: ['A1', 'A2', 'B1', 'B2'],
    color: '#7C6CF0',
    hello: 'Hallo',
    native: 'Deutsch',
  },
};

export const LEVELS = [
  { id: 'absolute', label: 'Absolute Beginner', emoji: '🌱', blurb: "I don't know anything yet." },
  { id: 'beginner', label: 'Beginner', emoji: '🟢', blurb: 'I know a few words and phrases.' },
  { id: 'elementary', label: 'Elementary', emoji: '🟡', blurb: 'I can form basic sentences.' },
  { id: 'intermediate', label: 'Intermediate', emoji: '🔵', blurb: 'I can have simple conversations.' },
  { id: 'advanced', label: 'Advanced', emoji: '⚡', blurb: 'I want to improve fluency.' },
];

export const GOALS = [
  { id: 'education', label: 'Education', emoji: '🎓' },
  { id: 'travel', label: 'Travel', emoji: '✈️' },
  { id: 'career', label: 'Career', emoji: '💼' },
  { id: 'conversation', label: 'Conversation', emoji: '🗣️' },
  { id: 'exam', label: 'Exam preparation', emoji: '📝' },
  { id: 'living', label: 'Living abroad', emoji: '🌎' },
  { id: 'interest', label: 'Personal interest', emoji: '❤️' },
];

export const COMMITMENTS = [5, 10, 15, 30, 60];

export function levelLabel(levelId) {
  const l = LEVELS.find((x) => x.id === levelId);
  return l ? l.label : 'Absolute Beginner';
}

export function goalLabel(goalId, custom) {
  if (goalId === 'custom' && custom) return custom;
  const g = GOALS.find((x) => x.id === goalId);
  return g ? g.label : goalId;
}
