import type { Contact } from '../types';

export type VoiceIntent =
  | { type: 'call'; contactId: string; contactName: string; video: boolean }
  | { type: 'youtube' }
  | { type: 'messages' }
  | { type: 'unknown'; transcript: string };

const CALL_TOKENS = ['call', 'phone', 'dial', 'कॉल', 'फोन', 'फ़ोन'];
const VIDEO_TOKENS = ['video', 'वीडियो', 'व्हिडिओ', 'व्हिडीओ'];
const YOUTUBE_WORDS = ['youtube', 'you tube', 'यूट्यूब', 'युट्युब'];
const MESSAGES_WORDS = ['messages', 'message', 'संदेश', 'मेसेज', 'मॅसेज'];

/** Command and filler words that are not part of a contact name. */
const COMMAND_WORDS = new Set([
  'call',
  'phone',
  'dial',
  'video',
  'please',
  'to',
  'the',
  'कॉल',
  'फोन',
  'फ़ोन',
  'कर',
  'करो',
  'करें',
  'को',
  'कृपया',
  'मुझे',
  'वीडियो',
  'करा',
  'ला',
  'मला',
  'व्हिडिओ',
  'व्हिडीओ',
]);

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a: string, b: string): number {
  const x = Array.from(a);
  const y = Array.from(b);
  const row = new Array<number>(y.length + 1);
  for (let j = 0; j <= y.length; j += 1) row[j] = j;

  for (let i = 1; i <= x.length; i += 1) {
    let previous = row[0]!;
    row[0] = i;
    for (let j = 1; j <= y.length; j += 1) {
      const temp = row[j]!;
      row[j] = Math.min(
        row[j]! + 1,
        row[j - 1]! + 1,
        previous + (x[i - 1] === y[j - 1] ? 0 : 1)
      );
      previous = temp;
    }
  }
  return row[y.length]!;
}

/** 0..1 similarity, tolerant of small recognition mistakes. */
export function nameSimilarity(a: string, b: string): number {
  const x = normalize(a);
  const y = normalize(b);
  if (!x || !y) return 0;
  if (x === y) return 1;
  if (x.includes(y) || y.includes(x)) return 0.9;
  const distance = levenshtein(x, y);
  return 1 - distance / Math.max(x.length, y.length);
}

export function findContactByName(
  query: string,
  contacts: Contact[],
  threshold = 0.55
): Contact | null {
  let best: { contact: Contact; score: number } | null = null;
  for (const contact of contacts) {
    for (const candidate of [contact.spokenName, contact.name]) {
      const score = nameSimilarity(query, candidate);
      if (!best || score > best.score) {
        best = { contact, score };
      }
    }
  }
  return best && best.score >= threshold ? best.contact : null;
}

/** Keyword parser - no LLM, fully offline and deterministic. */
export function parseVoiceIntent(transcript: string, contacts: Contact[]): VoiceIntent {
  const text = normalize(transcript);
  const tokens = text.split(' ').filter(Boolean);

  if (YOUTUBE_WORDS.some((word) => text.includes(word))) {
    return { type: 'youtube' };
  }
  if (MESSAGES_WORDS.some((word) => text.includes(word))) {
    return { type: 'messages' };
  }

  const video = tokens.some((token) => VIDEO_TOKENS.includes(token));
  const wantsCall = tokens.some((token) => CALL_TOKENS.includes(token));

  if (wantsCall || video) {
    const namePart = tokens
      .filter((token) => !COMMAND_WORDS.has(token))
      .join(' ')
      .trim();
    const contact = findContactByName(namePart, contacts);
    if (contact) {
      return { type: 'call', contactId: contact.id, contactName: contact.name, video };
    }
  }

  return { type: 'unknown', transcript };
}
