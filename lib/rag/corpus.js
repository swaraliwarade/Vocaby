// Corpus for retrieval: the German curriculum serialized into documents,
// a long grammar reference (long enough to split into multiple chunks with overlap),
// and the conversation scenario scripts.

import { CURRICULUM } from '@/lib/data/curriculum';
import { SCENARIOS } from '@/lib/data/scenarios';
import { textbookSections } from '@/lib/rag/textbook';

// A standalone German grammar reference. Written so it spans several 500-token
// chunks — this is what exercises the 50-token overlap in practice.
export const GRAMMAR_REFERENCE = `German Grammar Reference — A1 Foundations

ARTICLES AND GENDER. Every German noun has one of three grammatical genders: masculine, feminine, or neuter. The definite article is der for masculine, die for feminine, and das for neuter. The indefinite article is ein for masculine and neuter nouns and eine for feminine nouns. There is no single rule that predicts gender for every noun, so the most reliable strategy for a beginner is to memorize the article together with the noun itself: der Tisch (the table), die Lampe (the lamp), das Buch (the book). Some patterns do help: nouns ending in -ung, -heit, -keit, and -schaft are almost always feminine; nouns ending in -chen and -lein are always neuter; and nouns referring to male people or animals are usually masculine. When you learn a new noun, always learn its article at the same time, because the article also changes in the accusative and dative cases later on. Plural nouns always use die in the nominative, regardless of gender.

PRONOUNS. The German personal pronouns are ich (I), du (you, informal singular), er (he), sie (she), es (it), wir (we), ihr (you, informal plural), sie (they), and Sie (you, formal — always capitalised). The formal Sie is used with strangers, older people, and in professional settings, and it takes the same verb form as sie (they). Du is used with friends, family, and people your own age. When you are unsure which to use, start with Sie — it is always polite, and the other person will usually invite you to use du if they prefer. Pronouns replace nouns that have already been mentioned so you do not have to repeat them. The verb always agrees with the subject pronoun: ich lerne, du lernst, er lernt, wir lernen, ihr lernt, sie lernen.

VERBS AND CONJUGATION. German verbs change their endings depending on the subject. The regular pattern is: ich lerne (I learn), du lernst (you learn), er/sie/es lernt (he/she/it learns), wir lernen (we learn), ihr lernt (you all learn), sie/Sie lernen (they/you learn). The verb stem is the infinitive minus -en (lernen → lern-). The two most important irregular verbs are sein (to be) and haben (to have). Sein: ich bin, du bist, er/sie ist, wir sind, ihr seid, sie sind. Haben: ich habe, du hast, er/sie hat, wir haben, ihr habt, sie haben. Sein is used for identity, origin, and descriptions (Ich bin Student, Ich bin aus Indien). Haben is used for possession (Ich habe einen Bruder) and for age expressions with nouns. Ich bin 20 Jahre alt uses sein, while Tengo is a Spanish pattern — in German you say literally "I am 20 years old".

WORD ORDER. In a statement, the conjugated verb is always the second idea — not necessarily the second word. This is the famous German verb-second rule. In Ich lerne Deutsch, the verb lerne is second. If you move a time expression to the front, the verb stays in second position and the subject moves after it: Jetzt lerne ich Deutsch (Now I learn German), Heute habe ich keine Zeit (Today I have no time). In yes/no questions the verb comes first: Kommst du? (Are you coming?), Hast du Zeit? (Do you have time?). In questions with a question word, the question word comes first and the verb stays second: Woher kommst du? (Where do you come from?). The verb-second rule is one of the most important patterns in German, and violating it is the most common beginner mistake.

NEGATION. There are two ways to say "no" or "not" in German: nicht and kein. Nicht negates verbs, adjectives, and adverbs: Ich lerne nicht (I do not learn), Das ist nicht richtig (That is not right). Kein (keine for feminine nouns) negates nouns — it means "no" or "not a": Ich spreche kein Deutsch (I do not speak German), Ich habe keine Zeit (I have no time). The choice depends on what you are negating: if you are negating a noun that would normally use ein or eine, use kein; if you are negating anything else, use nicht. Kein declines like ein: kein, keine, keinen, and so on, but with a negative meaning.

QUESTIONS. Question words start German questions: wer (who), was (what), wo (where), wie (how), woher (from where), warum (why), wann (when). The verb follows directly in second position: Wo wohnst du? (Where do you live?), Wie heißt du? (What is your name?), Warum lernst du Deutsch? (Why are you learning German?). Yes/no questions invert the verb and subject: Du kommst becomes Kommst du?. The word "yes" is ja and "no" is nein. Yes/no questions are the simplest way to start a conversation when you are not sure of the answer.

DAILY ROUTINE VERBS. Common everyday verbs include aufstehen (to get up), frühstücken (to have breakfast), arbeiten (to work), lernen (to learn), schlafen (to sleep), gehen (to go), kommen (to come), kaufen (to buy), trinken (to drink), essen (to eat), sagen (to say), and machen (to do, to make). Time expressions often come at the start or end of the sentence: Ich stehe um 7 Uhr auf (I get up at 7 o'clock), Ich arbeite jeden Tag (I work every day). In a statement the verb stays in second position no matter where the time expression goes.

NUMBERS, AGE, AND TIME. The numbers one to ten are eins, zwei, drei, vier, fünf, sechs, sieben, acht, neun, zehn. Age: Wie alt bist du? (How old are you?) and Ich bin 20 Jahre alt (I am 20 years old). Time: Wie spät ist es? (What time is it?) and Es ist 3 Uhr (It is 3 o'clock). The words die Uhr (clock, o'clock), die Stunde (hour), die Minute (minute), and die Zeit (time) are the core vocabulary. Common time adverbs are jetzt (now), heute (today), and spät (late).`;

// Serialize one lesson into retrievable text.
export function lessonDocument(lesson) {
  const lines = [];
  lines.push(`Lesson ${lesson.id} — ${lesson.title}`);
  lines.push(lesson.desc);
  if (lesson.note) lines.push(`Explanation: ${lesson.note}`);
  if (lesson.vocab.length) {
    lines.push('Vocabulary:');
    lesson.vocab.forEach(([target, meaning, pron]) => {
      lines.push(`- ${target} — ${meaning}${pron ? ` (${pron})` : ''}`);
    });
  }
  if (lesson.examples.length) {
    lines.push('Examples:');
    lesson.examples.forEach(([target, meaning]) => lines.push(`- ${target} — ${meaning}`));
  }
  if (lesson.turn) lines.push(`Practice task: ${lesson.turn.prompt}`);
  if (lesson.grammar) lines.push(`Concept: ${lesson.grammar}`);
  return lines.join('\n');
}

export function scenarioDocument(scenario) {
  const lines = [];
  lines.push(`Scenario: ${scenario.title} — talking to the ${scenario.role}`);
  lines.push(scenario.desc);
  const script = scenario.scripts.de || [];
  lines.push('Script:');
  script.forEach(([ai, en]) => lines.push(`- ${ai} — ${en}`));
  return lines.join('\n');
}

// All documents in the index, with metadata used for citations.
export function buildDocuments() {
  const docs = [];
  const de = CURRICULUM.de;
  de.lessons.forEach((lesson) => {
    docs.push({
      id: `lesson:${lesson.id}`,
      meta: { type: 'lesson', lessonId: lesson.id, title: `Lesson ${lesson.id.split('-')[1]} — ${lesson.title}`, module: lesson.module },
      text: lessonDocument(lesson),
    });
  });
  docs.push({
    id: 'grammar-reference',
    meta: { type: 'reference', title: 'German Grammar Reference' },
    text: GRAMMAR_REFERENCE,
  });
  SCENARIOS.forEach((scenario) => {
    docs.push({
      id: `scenario:${scenario.id}`,
      meta: { type: 'scenario', title: `Scenario: ${scenario.title}` },
      text: scenarioDocument(scenario),
    });
  });
  // The German Wikibook — a built-in textbook, always searched alongside lessons.
  docs.push(...textbookSections());
  return docs;
}
