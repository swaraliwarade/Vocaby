// Structured German curriculum (A1). Each lesson:
//   id, module, title, desc, note (Understand), vocab [[target, meaning, pron?]],
//   examples [[target, meaning]], turn { prompt, kind, answers[] | requireGroups[][] },
//   grammar (concept key for adaptive tracking), emoji
// Review lessons: review: true — the turn is a free-production challenge.

const deModule1 = 'Getting Started';
const deModule2 = 'Everyday Life';
const deModule3 = 'Grammar Foundations';

export const CURRICULUM = {
  de: {
    levels: ['A1'],
    modules: [
      { id: 1, title: deModule1, desc: 'Greet people, introduce yourself and ask basic questions.' },
      { id: 2, title: deModule2, desc: 'Handle everyday situations: family, food, time, shopping.' },
      { id: 3, title: deModule3, desc: 'Grammar foundations: pronouns, verbs, articles and word order.' },
    ],
    lessons: [
      {
        id: 'de-01', module: 1, emoji: '👋', title: 'Greetings',
        desc: 'Learn to say hello and goodbye in German.',
        note: 'Guten Morgen = good morning (until about 11am). Guten Tag = good day (during the day). Guten Abend = good evening. Hallo works at any time.',
        vocab: [['Hallo', 'Hello'], ['Guten Morgen', 'Good morning'], ['Guten Tag', 'Good day'], ['Guten Abend', 'Good evening'], ['Tschüss', 'Bye']],
        examples: [['Hallo!', 'Hello!'], ['Guten Morgen!', 'Good morning!'], ['Guten Abend!', 'Good evening!'], ['Tschüss!', 'Bye!']],
        turn: { prompt: 'How do you say: "Hello"', kind: 'answer', answers: ['hallo'] },
        grammar: 'greetings',
      },
      {
        id: 'de-02', module: 1, emoji: '🙋', title: 'Introducing Yourself',
        desc: 'Learn how to introduce yourself, ask someone\u2019s name, and say where you\u2019re from.',
        note: 'Ich heiße … means "My name is …". Ich komme aus … means "I come from …". There is no "am" — in German you say "I am called …", not "I am being called".',
        vocab: [['Ich heiße …', 'My name is …'], ['Ich komme aus …', 'I come from …'], ['Ich wohne in …', 'I live in …'], ['Wie heißt du?', 'What\u2019s your name?'], ['Und du?', 'And you?']],
        examples: [['Ich heiße Anna.', 'My name is Anna.'], ['Ich komme aus Indien.', 'I come from India.'], ['Ich wohne in Berlin.', 'I live in Berlin.'], ['Wie heißt du?', 'What\u2019s your name?']],
        turn: { prompt: 'How would you say: "My name is Alex."', kind: 'answer', answers: ['ich heiße alex', 'ich heisse alex', 'ich bin alex', 'mein name ist alex'] },
        grammar: 'introductions',
      },
      {
        id: 'de-03', module: 1, emoji: '🪪', title: 'Names',
        desc: 'Talk about names — first names and last names.',
        note: 'Mein Name ist … is a slightly more formal way to say your name than Ich heiße …. Both are correct.',
        vocab: [['der Name', 'the name'], ['der Vorname', 'the first name'], ['der Nachname', 'the last name'], ['Mein Name ist …', 'My name is …'], ['Wie ist dein Name?', 'What is your name?']],
        examples: [['Mein Name ist Maria.', 'My name is Maria.'], ['Wie ist dein Name?', 'What is your name?'], ['Mein Vorname ist Anna.', 'My first name is Anna.']],
        turn: { prompt: 'How do you say: "My name is Maria."', kind: 'answer', answers: ['mein name ist maria', 'ich heiße maria', 'ich heisse maria', 'ich bin maria'] },
        grammar: 'introductions',
      },
      {
        id: 'de-04', module: 1, emoji: '🔢', title: 'Numbers',
        desc: 'Learn the numbers from 1 to 10.',
        note: 'Numbers are everywhere: age, prices, phone numbers. Note the umlauts: fünf (five), zwei (two).',
        vocab: [['eins', 'one'], ['zwei', 'two'], ['drei', 'three'], ['vier', 'four'], ['fünf', 'five'], ['sechs', 'six'], ['sieben', 'seven'], ['acht', 'eight'], ['neun', 'nine'], ['zehn', 'ten']],
        examples: [['eins, zwei, drei', 'one, two, three'], ['Ich habe zwei Brüder.', 'I have two brothers.'], ['Das kostet fünf Euro.', 'That costs five euros.']],
        turn: { prompt: 'How do you say: "five"', kind: 'answer', answers: ['fünf', 'funf', 'fuenf'] },
        grammar: 'numbers',
      },
      {
        id: 'de-05', module: 1, emoji: '🎂', title: 'Age',
        desc: 'Tell people how old you are and ask their age.',
        note: 'Ich bin 20 Jahre alt. = I am 20 years old. The word "alt" means "old", but you still use it for your own age.',
        vocab: [['Wie alt bist du?', 'How old are you?'], ['Ich bin … Jahre alt.', 'I am … years old.'], ['das Jahr', 'the year'], ['alt', 'old'], ['jung', 'young']],
        examples: [['Wie alt bist du?', 'How old are you?'], ['Ich bin 20 Jahre alt.', 'I am 20 years old.'], ['Ich bin 25.', 'I am 25.'], ['Meine Schwester ist jung.', 'My sister is young.']],
        turn: { prompt: 'How do you say: "I am 20 years old."', kind: 'answer', answers: ['ich bin 20 jahre alt', 'ich bin 20', 'ich bin zwanzig jahre alt', 'ich bin zwanzig'] },
        grammar: 'age',
      },
      {
        id: 'de-06', module: 1, emoji: '🌍', title: 'Countries & Nationalities',
        desc: 'Say where you are from and talk about countries.',
        note: 'Ich komme aus + country (no article): Ich komme aus Japan. Nationality adjectives: indisch, deutsch, französisch, japanisch, spanisch.',
        vocab: [['Indien', 'India'], ['Deutschland', 'Germany'], ['Frankreich', 'France'], ['Japan', 'Japan'], ['Spanien', 'Spain'], ['aus', 'from']],
        examples: [['Ich komme aus Japan.', 'I come from Japan.'], ['Ich komme aus Deutschland.', 'I come from Germany.'], ['Sie kommt aus Frankreich.', 'She comes from France.'], ['Ich bin indisch.', 'I am Indian.']],
        turn: { prompt: 'How do you say: "I come from India."', kind: 'answer', answers: ['ich komme aus indien'] },
        grammar: 'countries',
      },
      {
        id: 'de-07', module: 1, emoji: '❓', title: 'Basic Questions',
        desc: 'The German question words — who, what, where, how and why.',
        note: 'Question words start the question, and the verb comes second: Woher kommst du? = Where do you come from?',
        vocab: [['wer', 'who'], ['was', 'what'], ['wo', 'where'], ['wie', 'how'], ['woher', 'from where'], ['warum', 'why']],
        examples: [['Wer bist du?', 'Who are you?'], ['Was ist das?', 'What is that?'], ['Wo wohnst du?', 'Where do you live?'], ['Wie heißt du?', 'What is your name?'], ['Warum lernst du Deutsch?', 'Why are you learning German?']],
        turn: { prompt: 'How do you ask: "Where do you come from?"', kind: 'answer', answers: ['woher kommst du', 'wo kommst du her'] },
        grammar: 'questions',
      },
      {
        id: 'de-08', module: 1, emoji: '🔄', title: 'Review: Module 1', review: true,
        desc: 'Put everything together — introduce yourself and ask questions.',
        note: 'Use Ich heiße, Ich komme aus, Wie heißt du and at least one question word.',
        vocab: [],
        examples: [],
        turn: {
          prompt: 'Mini challenge — introduce yourself in German using at least three sentences. (Include your name and where you come from.)',
          kind: 'open',
          requireGroups: [['ich heiße', 'ich heisse', 'ich bin', 'mein name'], ['ich komme aus', 'ich wohne in', 'wohne in'], ['wie heißt du', 'wie heisst du', 'und du', 'wer', 'was', 'wo', 'wie', 'woher']],
        },
        grammar: 'review-1',
      },

      {
        id: 'de-09', module: 2, emoji: '👨‍👩‍👧', title: 'Family',
        desc: 'Talk about your family members.',
        note: 'German nouns have gender: der for masculine, die for feminine, das for neuter. Learn the article together with the noun: die Mutter, der Vater.',
        vocab: [['die Familie', 'the family'], ['die Mutter', 'the mother'], ['der Vater', 'the father'], ['die Schwester', 'the sister'], ['der Bruder', 'the brother'], ['die Eltern', 'the parents']],
        examples: [['Das ist meine Familie.', 'This is my family.'], ['Meine Mutter heißt Sofia.', 'My mother is called Sofia.'], ['Ich habe einen Bruder.', 'I have a brother.']],
        turn: { prompt: 'How do you say: "the mother"', kind: 'answer', answers: ['die mutter'] },
        grammar: 'family',
      },
      {
        id: 'de-10', module: 2, emoji: '🥖', title: 'Food',
        desc: 'Common foods and how to order what you want to eat.',
        note: 'das is used for neuter nouns: das Brot, das Wasser, der Käse is masculine, die Suppe is feminine.',
        vocab: [['das Brot', 'the bread'], ['der Käse', 'the cheese'], ['die Suppe', 'the soup'], ['das Wasser', 'the water'], ['der Apfel', 'the apple'], ['das Essen', 'the food']],
        examples: [['Ich esse Brot.', 'I eat bread.'], ['Das Wasser, bitte.', 'The water, please.'], ['Ich möchte Suppe.', 'I would like soup.']],
        turn: { prompt: 'How do you say: "the bread"', kind: 'answer', answers: ['das brot'] },
        grammar: 'food',
      },
      {
        id: 'de-11', module: 2, emoji: '☕', title: 'Drinks',
        desc: 'Order drinks and say what you like to drink.',
        note: 'trinken = to drink. Ich trinke Kaffee. = I drink coffee. Note the articles: der Kaffee, der Tee, die Milch, das Bier.',
        vocab: [['der Kaffee', 'the coffee'], ['der Tee', 'the tea'], ['der Saft', 'the juice'], ['die Milch', 'the milk'], ['das Bier', 'the beer'], ['trinken', 'to drink']],
        examples: [['Ich trinke Kaffee.', 'I drink coffee.'], ['Ich trinke Tee mit Milch.', 'I drink tea with milk.'], ['Möchtest du Saft?', 'Would you like juice?']],
        turn: { prompt: 'How do you say: "I drink tea."', kind: 'answer', answers: ['ich trinke tee'] },
        grammar: 'drinks',
      },
      {
        id: 'de-12', module: 2, emoji: '⏰', title: 'Daily Routine',
        desc: 'Describe your daily activities.',
        note: 'In a statement, the conjugated verb sits in second position: Ich lerne Deutsch. = I learn German.',
        vocab: [['aufstehen', 'to get up'], ['frühstücken', 'to have breakfast'], ['arbeiten', 'to work'], ['lernen', 'to learn'], ['schlafen', 'to sleep'], ['der Tag', 'the day']],
        examples: [['Ich stehe um 7 Uhr auf.', 'I get up at 7 o\u2019clock.'], ['Ich arbeite jeden Tag.', 'I work every day.'], ['Ich lerne Deutsch.', 'I learn German.'], ['Ich schlafe früh.', 'I sleep early.']],
        turn: { prompt: 'How do you say: "I learn German."', kind: 'answer', answers: ['ich lerne deutsch'] },
        grammar: 'daily-routine',
      },
      {
        id: 'de-13', module: 2, emoji: '🕐', title: 'Time',
        desc: 'Ask and tell the time.',
        note: 'Wie spät ist es? = What time is it? The answer: Es ist 3 Uhr. = It is 3 o\u2019clock.',
        vocab: [['die Uhr', 'the clock / o\u2019clock'], ['die Stunde', 'the hour'], ['die Minute', 'the minute'], ['die Zeit', 'the time'], ['jetzt', 'now'], ['spät', 'late']],
        examples: [['Wie spät ist es?', 'What time is it?'], ['Es ist 3 Uhr.', 'It is 3 o\u2019clock.'], ['Ich habe keine Zeit.', 'I have no time.'], ['Es ist spät.', 'It is late.']],
        turn: { prompt: 'How do you ask: "What time is it?"', kind: 'answer', answers: ['wie spät ist es', 'wie spaet ist es'] },
        grammar: 'time',
      },
      {
        id: 'de-14', module: 2, emoji: '🛍️', title: 'Shopping',
        desc: 'Ask for prices and buy things in shops.',
        note: 'Wie viel kostet das? = How much does that cost? kosten = to cost. Der Euro = the euro.',
        vocab: [['kaufen', 'to buy'], ['das Geschäft', 'the shop'], ['der Markt', 'the market'], ['kosten', 'to cost'], ['der Euro', 'the euro'], ['Wie viel kostet das?', 'How much does that cost?']],
        examples: [['Wie viel kostet das?', 'How much does that cost?'], ['Das kostet fünf Euro.', 'That costs five euros.'], ['Ich kaufe einen Apfel.', 'I buy an apple.']],
        turn: { prompt: 'How do you ask: "How much does that cost?"', kind: 'answer', answers: ['wie viel kostet das', 'wieviel kostet das'] },
        grammar: 'shopping',
      },
      {
        id: 'de-15', module: 2, emoji: '🧭', title: 'Directions',
        desc: 'Ask where places are and understand simple directions.',
        note: 'Wo ist …? = Where is …? Straight ahead, left, right: geradeaus, links, rechts.',
        vocab: [['links', 'left'], ['rechts', 'right'], ['geradeaus', 'straight ahead'], ['die Straße', 'the street'], ['der Bahnhof', 'the train station'], ['Wo ist …?', 'Where is …?']],
        examples: [['Wo ist der Bahnhof?', 'Where is the train station?'], ['Gehen Sie geradeaus.', 'Go straight ahead.'], ['Der Markt ist links.', 'The market is on the left.']],
        turn: { prompt: 'How do you ask: "Where is the train station?"', kind: 'answer', answers: ['wo ist der bahnhof'] },
        grammar: 'directions',
      },
      {
        id: 'de-16', module: 2, emoji: '🔄', title: 'Review: Module 2', review: true,
        desc: 'Use your everyday vocabulary in a short description.',
        note: 'Combine family, food, routine and time words. Watch your word order.',
        vocab: [],
        examples: [],
        turn: {
          prompt: 'Mini challenge — describe your daily routine in German using at least three sentences.',
          kind: 'open',
          requireGroups: [['ich'], ['stehe auf', 'frühstücke', 'trinke', 'esse', 'lerne', 'arbeite', 'schlafe', 'kaufe', 'gehe']],
        },
        grammar: 'review-2',
      },

      {
        id: 'de-17', module: 3, emoji: '🧑‍🤝‍🧑', title: 'Pronouns',
        desc: 'The German personal pronouns.',
        note: 'du = you (informal, for friends and family). Sie = you (formal, always capitalised). ich = I, er = he, sie = she, wir = we, ihr = you all, sie = they.',
        vocab: [['ich', 'I'], ['du', 'you (informal)'], ['er', 'he'], ['sie', 'she / they'], ['wir', 'we'], ['ihr', 'you (plural)']],
        examples: [['Ich lerne Deutsch.', 'I learn German.'], ['Du bist freundlich.', 'You are friendly.'], ['Wir kommen aus Indien.', 'We come from India.']],
        turn: { prompt: 'How do you say: "we"', kind: 'answer', answers: ['wir'] },
        grammar: 'pronouns',
      },
      {
        id: 'de-18', module: 3, emoji: '⚡', title: 'Basic Verbs',
        desc: 'The most important verbs: sein, haben and friends.',
        note: 'sein = to be: ich bin, du bist, er/sie ist. haben = to have: ich habe, du hast, er/sie hat.',
        vocab: [['sein', 'to be'], ['haben', 'to have'], ['gehen', 'to go'], ['kommen', 'to come'], ['machen', 'to do / make'], ['sagen', 'to say']],
        examples: [['Ich bin Student.', 'I am a student.'], ['Ich habe einen Bruder.', 'I have a brother.'], ['Wir gehen nach Hause.', 'We go home.'], ['Was machst du?', 'What are you doing?']],
        turn: { prompt: 'How do you say: "I am"', kind: 'answer', answers: ['ich bin'] },
        grammar: 'verbs',
      },
      {
        id: 'de-19', module: 3, emoji: '🏷️', title: 'Articles',
        desc: 'Der, die, das — German noun genders.',
        note: 'Every German noun has a gender. There is no perfect rule for every noun, so learn the article together with the noun: der Tisch, die Lampe, das Buch. ein = a (masculine/neuter), eine = a (feminine).',
        vocab: [['der Tisch', 'the table'], ['die Lampe', 'the lamp'], ['das Buch', 'the book'], ['der', 'the (masculine)'], ['die', 'the (feminine / plural)'], ['das', 'the (neuter)']],
        examples: [['Der Tisch ist groß.', 'The table is big.'], ['Die Lampe ist schön.', 'The lamp is beautiful.'], ['Das Buch ist neu.', 'The book is new.']],
        turn: { prompt: 'Which article goes with "Buch" (the book)?', kind: 'answer', answers: ['das'] },
        grammar: 'articles',
      },
      {
        id: 'de-20', module: 3, emoji: '🧱', title: 'Word Order',
        desc: 'The verb-second rule in German sentences.',
        note: 'In a statement, the verb is always the second idea. You can move a time phrase to the front, but the verb stays second: Jetzt lerne ich Deutsch. = Now I learn German.',
        vocab: [['Ich lerne Deutsch.', 'I learn German.'], ['Jetzt lerne ich Deutsch.', 'Now I learn German.'], ['Ich habe heute keine Zeit.', 'I have no time today.'], ['heute', 'today'], ['jetzt', 'now']],
        examples: [['Ich lerne Deutsch.', 'I learn German.'], ['Jetzt lerne ich Deutsch.', 'Now I learn German.'], ['Heute habe ich keine Zeit.', 'Today I have no time.']],
        turn: { prompt: 'Arrange these words into a correct sentence: "Deutsch / lerne / Ich"', kind: 'answer', answers: ['ich lerne deutsch'] },
        grammar: 'word-order',
      },
      {
        id: 'de-21', module: 3, emoji: '🚫', title: 'Negation',
        desc: 'Say "not" and "no" in German.',
        note: 'nicht = not (negates verbs, adjectives and adverbs). kein/keine = no (negates nouns): Ich spreche kein Deutsch. = I don\u2019t speak German.',
        vocab: [['nicht', 'not'], ['kein', 'no / not a (masc./neut.)'], ['keine', 'no / not a (fem.)'], ['sprechen', 'to speak'], ['richtig', 'right / correct'], ['Ich spreche kein Deutsch.', 'I don\u2019t speak German.']],
        examples: [['Ich spreche kein Deutsch.', 'I don\u2019t speak German.'], ['Das ist nicht richtig.', 'That is not right.'], ['Ich habe keine Zeit.', 'I have no time.']],
        turn: { prompt: 'How do you say: "I don\u2019t speak German."', kind: 'answer', answers: ['ich spreche kein deutsch'] },
        grammar: 'negation',
      },
      {
        id: 'de-22', module: 3, emoji: '❔', title: 'Questions',
        desc: 'Build yes/no questions in German.',
        note: 'For yes/no questions, the verb comes first: Du kommst. (You come.) → Kommst du? (Are you coming?)',
        vocab: [['Kommst du?', 'Are you coming?'], ['Ist das gut?', 'Is that good?'], ['Hast du Zeit?', 'Do you have time?'], ['ja', 'yes'], ['nein', 'no']],
        examples: [['Kommst du?', 'Are you coming?'], ['Ist das gut?', 'Is that good?'], ['Hast du Zeit?', 'Do you have time?'], ['Ja, ich habe Zeit.', 'Yes, I have time.']],
        turn: { prompt: 'Turn this into a question: "Du kommst." (You come.)', kind: 'answer', answers: ['kommst du'] },
        grammar: 'questions',
      },
      {
        id: 'de-23', module: 3, emoji: '🔄', title: 'Review: Module 3', review: true,
        desc: 'Show what you\u2019ve learned about German grammar.',
        note: 'Try to use at least one article, one negation and one question.',
        vocab: [],
        examples: [],
        turn: {
          prompt: 'Mini challenge — write two German sentences: one statement about yourself and one question. (Bonus: use kein/nicht in one of them.)',
          kind: 'open',
          requireGroups: [['ich', 'du', 'wir', 'er', 'sie', 'ihr'], ['?'], ['nicht', 'kein', 'keine']],
        },
        grammar: 'review-3',
      },
    ],
  },
};

export function getCurriculum(lang) {
  return CURRICULUM[lang] || CURRICULUM.de;
}

export function getLesson(lang, lessonId) {
  const c = getCurriculum(lang);
  return c.lessons.find((l) => l.id === lessonId) || null;
}

export function nextLesson(lang, completedIds) {
  const c = getCurriculum(lang);
  const done = new Set(completedIds);
  return c.lessons.find((l) => !done.has(l.id)) || null;
}

export function lessonCount(lang) {
  return getCurriculum(lang).lessons.length;
}

// Vocabulary known from a completed lesson (used by quiz/review generators).
export function lessonVocab(lang, lessonId) {
  const l = getLesson(lang, lessonId);
  return l ? l.vocab : [];
}
