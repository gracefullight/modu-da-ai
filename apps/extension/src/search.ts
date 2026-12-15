// Local conversation search: every word must match (AND), spacing differences are tolerated,
// and rooms are ranked by where the words were found (title > question > answer).
import type { Room } from "@/session";

const WEIGHT = { title: 4, prompt: 2, answer: 1 } as const;
type Field = keyof typeof WEIGHT;

interface Entry {
  field: Field;
  /** Original text, for the snippet. */
  text: string;
  /** Normalized text and the same text without whitespace. */
  norm: string;
  tight: string;
}
export interface Doc {
  room: Room;
  entries: Entry[];
}
export interface Part {
  text: string;
  hit: boolean;
}
export interface Hit {
  room: Room;
  score: number;
  /** Where the words were found when the title alone does not explain the match. */
  snippet?: { field: Exclude<Field, "title">; parts: Part[] };
}

export function normalize(text: string) {
  return text.normalize("NFKC").toLowerCase();
}
const strip = (text: string) => text.replace(/\s+/g, "");

export function terms(query: string) {
  return [...new Set(normalize(query).split(/\s+/).filter(Boolean))];
}

function entry(field: Field, text: string): Entry {
  const norm = normalize(text);
  return { field, text, norm, tight: strip(norm) };
}

/** Build once per change of the room list, not on every keystroke. */
export function index(rooms: Room[]): Doc[] {
  return rooms.map((room) => ({
    room,
    entries: [
      entry("title", room.title),
      ...room.turns.flatMap((t) => [
        entry("prompt", t.prompt),
        ...Object.values(t.results)
          .map((r) => r?.answer)
          .filter((a): a is string => !!a)
          .map((a) => entry("answer", a)),
      ]),
    ],
  }));
}

/** Text around the best match, with every search word marked. */
function snippet(e: Entry, words: string[], phrase: string, width = 16): Hit["snippet"] {
  // Normalization keeps lengths for Korean and Latin text, so positions map back to the original.
  if (e.field === "title" || e.norm.length !== e.text.length) return;
  const anchor = [phrase, ...[...words].sort((a, b) => b.length - a.length)].find(
    (w) => w && e.norm.includes(w),
  );
  if (!anchor) return;
  const at = e.norm.indexOf(anchor);
  const start = Math.max(0, at - width);
  const end = Math.min(e.text.length, at + anchor.length + width * 3);
  const marks = new Array<boolean>(end - start).fill(false);
  const window = e.norm.slice(start, end);
  for (const w of words)
    for (let i = window.indexOf(w); i >= 0; i = window.indexOf(w, i + 1))
      marks.fill(true, i, i + w.length);
  const parts: Part[] = [];
  for (let i = 0; i < marks.length; i++) {
    const ch = e.text[start + i].replace(/\s/, " ");
    const last = parts.at(-1);
    if (last && last.hit === marks[i]) last.text += ch;
    else parts.push({ text: ch, hit: marks[i] });
  }
  if (start > 0) parts.unshift({ text: "…", hit: false });
  if (end < e.text.length) parts.push({ text: "…", hit: false });
  return { field: e.field, parts };
}

export function search(docs: Doc[], query: string): Hit[] {
  const words = terms(query);
  const byRecent = (a: Hit, b: Hit) =>
    Number(!!b.room.pin) - Number(!!a.room.pin) || b.room.updated - a.room.updated;
  if (!words.length) return docs.map((d) => ({ room: d.room, score: 0 })).sort(byRecent);
  const phrase = strip(normalize(query));
  const hits: Hit[] = [];
  for (const d of docs) {
    let score = 0;
    let titled = 0;
    const found = words.every((w) => {
      const tight = strip(w);
      let best = 0;
      for (const e of d.entries) {
        const exact = e.norm.includes(w);
        if (!exact && !e.tight.includes(tight)) continue;
        // Spacing-insensitive matches count a little less than exact ones.
        best = Math.max(best, WEIGHT[e.field] * (exact ? 1 : 0.8));
      }
      if (best >= WEIGHT.title * 0.8) titled++;
      score += best;
      return best > 0;
    });
    if (!found) continue;
    // The whole query as one phrase (ignoring spaces) ranks higher.
    if (words.length > 1 && d.entries.some((e) => e.tight.includes(phrase))) score += 2;
    if (d.entries[0].norm.startsWith(words[0])) score += 1;
    // Preview the question or answer holding the most words, unless the title covers them all.
    let snip: Hit["snippet"];
    if (titled < words.length) {
      const spaced = words.join(" ");
      const rank = (e: Entry) =>
        words.filter((w) => e.norm.includes(w)).length * 10 + WEIGHT[e.field];
      const best = d.entries
        .filter((e) => e.field !== "title")
        .reduce<Entry | undefined>((a, e) => (!a || rank(e) > rank(a) ? e : a), undefined);
      if (best && rank(best) >= 10) snip = snippet(best, words, spaced);
    }
    hits.push({ room: d.room, score, snippet: snip });
  }
  return hits.sort((a, b) => b.score - a.score || byRecent(a, b));
}
