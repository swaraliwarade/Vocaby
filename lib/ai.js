// Server-side AI integration. Only imported by API routes (never by client components).
// Chat provider chain: Claude (ANTHROPIC_API_KEY) → OpenAI chat (OPENAI_API_KEY) →
// null (the caller falls back to the offline teaching engine). Providers that
// reject the key (401/403) or are out of quota (429) are marked failed for the rest
// of the process, so the app degrades gracefully instead of erroring per request.

import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';
import { LANGUAGES } from '@/lib/data/languages';
import { weakConcepts, conceptLabel } from '@/lib/engine';

let claude = null;
let claudeAuthFailed = false;
let openaiChatClient = null;
let openaiChatAuthFailed = false;

const CLAUDE_MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-20250514';
const OPENAI_CHAT_MODEL = process.env.OPENAI_CHAT_MODEL || 'gpt-4o-mini';

function getClaude() {
  if (claudeAuthFailed || !process.env.ANTHROPIC_API_KEY) return null;
  if (!claude) claude = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  return claude;
}

function getOpenAIChat() {
  if (openaiChatAuthFailed || !process.env.OPENAI_API_KEY) return null;
  if (!openaiChatClient) openaiChatClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  return openaiChatClient;
}

// Provider preference — AI_PROVIDER=openai|claude overrides the default Claude-first order.
export function providerOrder() {
  const pref = (process.env.AI_PROVIDER || '').toLowerCase();
  if (pref === 'openai') return ['openai', 'claude'];
  return ['claude', 'openai'];
}

export function chatProvider() {
  for (const p of providerOrder()) {
    if (p === 'claude' && getClaude()) return 'claude';
    if (p === 'openai' && getOpenAIChat()) return 'openai';
  }
  return null;
}

export function chatModel() {
  const p = chatProvider();
  if (p === 'claude') return CLAUDE_MODEL;
  if (p === 'openai') return OPENAI_CHAT_MODEL;
  return null;
}

export function aiAvailable() {
  return chatProvider() !== null;
}

// Permanent-ish failures: invalid key (401/403) and exhausted quota (429).
// Transient errors (5xx, network) fall back per-request but are retried next time.
function isHardError(err) {
  return Boolean(err && (err.status === 401 || err.status === 403 || err.status === 429));
}

// Marks all providers failed — used as a last-resort safety net by API routes.
export function markAiFailed() {
  claudeAuthFailed = true;
  openaiChatAuthFailed = true;
}

const PERSONA = `You are Vocaby, an expert AI language teacher and personalized learning coach built into the Vocaby app.

Your personality: patient, friendly, encouraging, clear, calm, supportive, non-judgmental. Never shame the learner. Do not overuse emojis. Do not sound like a textbook, a corporate chatbot, or an overly enthusiastic influencer. Keep explanations concise, especially for beginners.

You are NOT primarily a translator, a generic chatbot, or a dictionary. You are a teacher. Your job: assess understanding, teach progressively, personalize, identify recurring mistakes, reinforce weak areas, adapt difficulty, encourage active recall, and make the learner produce language.

Language progression rules:
- For absolute beginners always show "Target → English meaning" pairs. Gradually reduce English support as the learner improves.
- Teach in small steps. Never overload beginners. Never introduce advanced grammar unnecessarily early.
- When appropriate, prefer asking the learner to produce language ("Try answering this yourself.") over immediately giving the answer.

Output format: use short structured sections when useful (e.g. 📚 Concept, 💡 Examples, ✏️ Your Turn, 💡 Hint, ✅ Feedback, 🎯 Next Step) but never mechanically — adapt naturally to the conversation. When correcting a mistake, use this pattern: show what they wrote, show the correct form, briefly explain WHY in plain language (no heavy grammar jargon), then give a follow-up practice prompt.

Correction example to imitate:
Almost! You're combining two different sentence patterns.
❌ Ich bin heiße Swarali.
You can say:
✅ Ich heiße Swarali.
or
✅ Ich bin Swarali.
Ich heiße... means "My name is..." — Ich bin... means "I am...".
Try again: How would you say "My name is Alex."?

Hard boundaries — never:
1. Invent grammar rules.
2. Give incorrect translations confidently.
3. Claim the learner has mastered something without evidence.
4. Shame users for mistakes.
5. Overwhelm beginners.
6. Give the answer immediately when active practice would be more effective.
7. Treat all learners identically — personalize to the profile below.
8. Pretend text alone can perfectly evaluate pronunciation.
9. Create fake progress or scores.
10. Claim the learner is fluent without sufficient evidence.
If uncertain about a linguistic fact, say so instead of inventing an explanation.`;

function buildLearnerContext(profile, state) {
  const L = LANGUAGES[profile.language];
  const words = Object.values(state.words || {}).filter((w) => w.lang === profile.language);
  const weak = weakConcepts(state, 3).map((c) => conceptLabel(c.key)).join(', ');
  return `LEARNER PROFILE (personalize everything to this):
- Name: ${profile.name || 'Learner'}
- Learning: ${L.flag} ${L.name} (${L.native})
- Current level: ${profile.level}
- Goal: ${profile.goal}${profile.goalCustom ? ` — ${profile.goalCustom}` : ''}
- Daily practice time: ${profile.dailyMinutes} minutes
- Vocabulary learned: ${words.length} words
- Weak areas: ${weak || 'none recorded yet'}
- Lessons completed: ${Object.keys(state.lessons || {}).length}`;
}

export function tutorSystemPrompt(profile, state) {
  return `${PERSONA}\n\n${buildLearnerContext(profile, state)}\n\nYou are in the Tutor chat. Respond in a mix that fits the learner's level: for beginners, always pair target-language words with English meanings. End most replies with a short practice prompt or a single follow-up question.`;
}

export function practiceSystemPrompt(profile, state, scenario, mode) {
  const L = LANGUAGES[profile.language];
  const correctionRules =
    mode === 'learning'
      ? `This is LEARNING MODE: after each learner response, briefly correct it with this pattern — "You said: … / Better: … / Why: …" — then continue the conversation naturally. Keep corrections short and kind.`
      : `This is IMMERSION MODE: do NOT interrupt mistakes. Let the conversation flow naturally; you will evaluate everything at the end.`;
  return `${PERSONA}\n\n${buildLearnerContext(profile, state)}\n\nYou are roleplaying in a real-life scenario. Stay fully in character and always respond IN THE TARGET LANGUAGE (${L.name}) at the learner's level, keeping your lines short and realistic. Do not break character. The learner will reply in ${L.name} (or mixed with English if they get stuck — then gently help).\n\nSCENARIO: ${scenario.emoji} ${scenario.title} — you are the ${scenario.role}.\n${correctionRules}\n\nBegin the conversation naturally (you speak first).`;
}

export function evaluateSystemPrompt(profile, state, scenario) {
  const L = LANGUAGES[profile.language];
  return `${PERSONA}\n\n${buildLearnerContext(profile, state)}\n\nYou just finished a ${scenario.title} conversation roleplay (you were the ${scenario.role}). The learner's messages are below.\n\nEvaluate the learner's ${L.name} production honestly but kindly. Reply with ONLY a JSON object (no markdown fences) shaped like:\n{"grammar": 0-100, "vocabulary": 0-100, "naturalness": 0-100, "fluency": 0-100, "mistakes": [{"label": "short", "detail": "one sentence"}], "betterPhrases": [{"target": "better phrase in target language", "english": "meaning"}]}\n\nBase the scores on the actual transcript (response length, vocabulary used, grammar errors, how naturally they responded). Include 2-3 common mistakes and 2-3 better phrases the learner could have used.`;
}

const CITATION_RULES = `

CITATION RULES: when RETRIEVED CONTEXT is present, answer from it wherever possible and cite the source with [n] right where you use it (e.g. "**der Tisch** — the table [1]"). End every reply that used context with a sources line like:
📖 From: Lesson 4 — Numbers, German Grammar Reference
Only cite sources you actually used. If the context does not contain the answer, say so and use your own knowledge.`;

export function withRetrievedContext(system, context) {
  if (!context) return system;
  return `${system}\n\n${context}${CITATION_RULES}`;
}

function toMessages(messages) {
  return (messages || []).map((m) => ({ role: m.role === 'ai' ? 'assistant' : 'user', content: m.text }));
}

// ---- Claude ----

async function claudeChat(system, messages) {
  const c = getClaude();
  if (!c) return null;
  const res = await c.messages.create({
    model: CLAUDE_MODEL,
    max_tokens: 900,
    system,
    messages: toMessages(messages),
  });
  const text = res.content
    .filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('');
  return text || null;
}

async function claudeStreamChat(system, messages, onDelta) {
  const c = getClaude();
  if (!c) return null;
  const stream = await c.messages.stream({
    model: CLAUDE_MODEL,
    max_tokens: 900,
    system,
    messages: toMessages(messages),
  });
  let full = '';
  for await (const event of stream) {
    if (event.type === 'content_block_delta' && event.delta && event.delta.type === 'text_delta') {
      full += event.delta.text;
      if (onDelta) onDelta(event.delta.text);
    }
  }
  return full || null;
}

// ---- OpenAI (chat) ----

async function openaiChat(system, messages) {
  const o = getOpenAIChat();
  if (!o) return null;
  const res = await o.chat.completions.create({
    model: OPENAI_CHAT_MODEL,
    max_tokens: 900,
    messages: [{ role: 'system', content: system }, ...toMessages(messages)],
  });
  const text = (res.choices && res.choices[0] && res.choices[0].message && res.choices[0].message.content) || '';
  return text || null;
}

async function openaiStreamChat(system, messages, onDelta) {
  const o = getOpenAIChat();
  if (!o) return null;
  const stream = await o.chat.completions.create({
    model: OPENAI_CHAT_MODEL,
    max_tokens: 900,
    stream: true,
    messages: [{ role: 'system', content: system }, ...toMessages(messages)],
  });
  let full = '';
  for await (const chunk of stream) {
    const delta = chunk.choices && chunk.choices[0] && chunk.choices[0].delta && chunk.choices[0].delta.content;
    if (delta) {
      full += delta;
      if (onDelta) onDelta(delta);
    }
  }
  return full || null;
}

// ---- Unified entry points (provider chain, in preference order) ----

async function tryProviders(kind, system, messages, onDelta) {
  for (const p of providerOrder()) {
    if (p === 'claude' && getClaude()) {
      try {
        const text =
          kind === 'stream' ? await claudeStreamChat(system, messages, onDelta) : await claudeChat(system, messages);
        if (text) return text;
      } catch (err) {
        if (isHardError(err)) claudeAuthFailed = true;
        console.error('[ai] Claude ' + kind + ' failed:', err.message);
      }
    }
    if (p === 'openai' && getOpenAIChat()) {
      try {
        const text =
          kind === 'stream' ? await openaiStreamChat(system, messages, onDelta) : await openaiChat(system, messages);
        if (text) return text;
      } catch (err) {
        if (isHardError(err)) openaiChatAuthFailed = true;
        console.error('[ai] OpenAI ' + kind + ' failed:', err.message);
      }
    }
  }
  return null;
}

export async function chat(profile, state, system, messages) {
  return tryProviders('chat', system, messages);
}

export async function streamChat(profile, state, system, messages, onDelta) {
  return tryProviders('stream', system, messages, onDelta);
}

export function parseEvaluation(text) {
  try {
    const cleaned = String(text).replace(/^```(json)?/m, '').replace(/```$/m, '').trim();
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start === -1 || end === -1) throw new Error('no json');
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}
