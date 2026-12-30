import type { PageLanguage } from './guide-text';
import { piecesOf } from './guide-voice';

/** A word as it's drawn, when it's heard (in seconds from the start of the sound), and how much it matters. */
export interface CaptionWord {
  /** Without the punctuation around it, except a question mark. */
  readonly text: string;
  readonly from: number;
  readonly length: number;
  /** 0: small, such as "the". 1: ordinary. 2: the one word of its phrase that stands out. */
  readonly weight: 0 | 1 | 2;
}

/** The words of one sound, phrase by phrase for the artistic styles, and sentence by sentence for plain captions. */
export interface TimedWords {
  readonly phrases: readonly (readonly CaptionWord[])[];
  readonly sentences: readonly { readonly text: string; readonly from: number; readonly to: number }[];
}

const SMALL: Record<PageLanguage, ReadonlySet<string>> = {
  en: new Set(
    `a an the i you he she it we they me him her us them my your his its our their this that these those and but or so if because then than when while as of in on at to for from with about into by is are was were be been am do does did don't doesn't didn't have has had can could would will should may might just really very there here what who how why where which not no i'm i'd i'll i've it's you're you'd you've that's let's say ask think something`.split(' '),
  ),
  tr: new Set('bir ve veya ya ama fakat çünkü ki ile de da mi mı mu mü bu şu o ben sen biz siz onlar bana sana ona beni seni onu için gibi kadar daha en çok peki ne nasıl neden hangi var yok değil her şey hem ise diye sonra önce belki sadece bile'.split(' ')),
};
/** A phrase that is too long is best divided before one of these. */
const JOINS = new Set('and but or so because if when while that which who what why how where than to for with from about in on at ve veya ama fakat çünkü yoksa eğer'.split(' '));
const LONGEST = { words: 6, letters: 36 };

const plain = (word: string) => word.replace(/’/g, "'").replace(/[^\p{L}\p{N}']/gu, '');
const keyOf = (word: string, lang: PageLanguage) => plain(word).toLocaleLowerCase(lang);
const shouted = (word: string) => plain(word).length > 2 && /\p{Lu}/u.test(word) && !/\p{Ll}/u.test(word);
const drawn = (word: string) => word.replace(/^[^\p{L}\p{N}]+/u, '').replace(/[^\p{L}\p{N}?]+$/u, '').replace(/[^\p{L}\p{N}]+\?$/u, '?');

/** About how long a word takes to say. */
function lengthOf(word: string): number {
  const p = plain(word);
  const syllables = p.match(/[aeıioöuüyâîû]+/giu)?.length ?? 0;
  const digits = p.match(/\p{N}/gu)?.length ?? 0;
  return Math.max(1, syllables + digits * 2) + 0.14 * p.length + (/[,.…!?;:]["”’)]*$/.test(word) ? 0.35 : 0);
}

/** How loud a 16-bit recording is, every 10 ms. */
function loudness(wav: DataView): Float32Array {
  const step = Math.floor(wav.getUint32(24, true) / 100);
  const loud = new Float32Array(Math.floor((wav.byteLength - 44) / 2 / step));
  for (let k = 0; k < loud.length; k++) {
    let sum = 0;
    for (let i = 0; i < step; i++) sum += (wav.getInt16(44 + (k * step + i) * 2, true) / 32_768) ** 2;
    loud[k] = Math.sqrt(sum / step);
  }
  return loud;
}

/** The stretches in which the voice is heard, joined over gaps under 90 ms, and never more of them than there are words. */
function stretches(loud: Float32Array, words: number): [number, number][] {
  const gate = Math.max(0.012, 0.05 * ([...loud].sort((a, b) => a - b)[Math.floor(loud.length * 0.95)] ?? 0));
  const found: [number, number][] = [];
  loud.forEach((v, k) => {
    if (v <= gate) return;
    const last = found.at(-1);
    if (last && k - last[1] < 9) last[1] = k + 1;
    else found.push([k, k + 1]);
  });
  const runs = found.filter(([a, b]) => b - a > 5);
  while (runs.length > words) {
    let at = 1;
    for (let k = 2; k < runs.length; k++) if (runs[k][0] - runs[k - 1][1] < runs[at][0] - runs[at - 1][1]) at = k;
    runs[at - 1][1] = runs[at][1];
    runs.splice(at, 1);
  }
  return runs.length ? runs : [[0, Math.max(1, loud.length)]];
}

/**
 * When each word is heard. The voice doesn't say, so the known words are spread over the sound by their syllables, and
 * its pauses are matched to the places where a pause is likely. An estimate: a word can be a little early or late.
 */
function timesOf(words: readonly string[], runs: readonly [number, number][]): [number, number][] {
  const sums = [0];
  for (const w of words) sums.push(sums.at(-1)! + lengthOf(w));
  const rate = runs.reduce((n, [a, b]) => n + b - a, 0) / sums.at(-1)!;
  // The cheapest way to say the first `b` words in the first `r` stretches, and where the last of those stretches begins.
  const best: Map<number, { cost: number; from: number }>[] = [new Map([[0, { cost: 0, from: 0 }]])];
  runs.forEach(([start, end], r) => {
    const here = new Map<number, { cost: number; from: number }>();
    for (const [a, { cost }] of best[r])
      for (let b = a + 1; b <= words.length; b++) {
        const off = ((sums[b] - sums[a]) * rate - (end - start)) / (8 + 0.25 * (end - start));
        const total = cost + off * off + (b < words.length && !/[,.…!?;:]["”’)]*$/.test(words[b - 1]) ? 2.5 : 0);
        if (total < (here.get(b)?.cost ?? Infinity)) here.set(b, { cost: total, from: a });
      }
    best.push(here);
  });
  const times: [number, number][] = [];
  for (let r = runs.length, b = words.length; r > 0; r--) {
    const a = best[r].get(b)!.from;
    const [start, end] = runs[r - 1];
    for (let i = a; i < b; i++) times[i] = [sums[i], sums[i + 1]].map((s) => start + ((s - sums[a]) / (sums[b] - sums[a])) * (end - start)) as [number, number];
    b = a;
  }
  return times;
}

/** Where the phrases of one sentence begin and end: at its commas, and nowhere longer than can be taken in at a glance. */
function phrasesOf(words: readonly string[], lang: PageLanguage): [number, number][] {
  const letters = (a: number, b: number) => words.slice(a, b).join(' ').length;
  const long = (a: number, b: number) => b - a > LONGEST.words || (b - a > 1 && letters(a, b) > LONGEST.letters);
  const parts: [number, number][] = [];
  let from = 0;
  words.forEach((w, i) => {
    if (i < words.length - 1 && !/[,;:…–—]["”’)]*$/.test(w)) return;
    const last = parts.at(-1);
    // One or two words alone would pass too quickly.
    if (last && (i + 1 - from < 3 || last[1] - last[0] < 3) && !long(last[0], i + 1)) last[1] = i + 1;
    else parts.push([from, i + 1]);
    from = i + 1;
  });
  const divide = ([a, b]: [number, number]): [number, number][] => {
    if (!long(a, b)) return [[a, b]];
    let [at, least] = [a + 1, Infinity];
    for (let k = a + 1; k < b; k++) {
      const uneven = Math.abs(letters(a, k) - letters(k, b)) / 6;
      const cost = uneven - (JOINS.has(keyOf(words[k], lang)) ? 2 : 0) + (SMALL[lang].has(keyOf(words[k - 1], lang)) ? 2 : 0);
      if (cost < least) [at, least] = [k, cost];
    }
    return [...divide([a, at]), ...divide([at, b])];
  };
  return parts.flatMap(divide);
}

/**
 * A Conversation Guide (Lab only): the words of one sound, timed for the captions (guide-captions.ts). The word that
 * stands out in a phrase is chosen by a plain rule: not a small word, longer, louder, later in the phrase, or written
 * in capitals. It knows nothing about what the words mean. Pure, and nothing is sent anywhere.
 */
export function wordsIn(text: string, lang: PageLanguage, wav: DataView): TimedWords {
  const spoken = piecesOf(text)
    .filter((p) => p.n >= 0)
    .map((p) => ({ text: p.text.trim(), words: p.text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)) }));
  const all = spoken.flatMap((s) => s.words);
  if (!all.length) return { phrases: [], sentences: [] };
  const loud = loudness(wav);
  const times = timesOf(all, stretches(loud, all.length));
  const phrases: CaptionWord[][] = [];
  const sentences: { text: string; from: number; to: number }[] = [];
  let start = 0;
  for (const s of spoken) {
    for (const [a, b] of phrasesOf(s.words, lang)) {
      const scores = s.words.slice(a, b).map((w, i) => {
        const [from, to] = times[start + a + i];
        const peak = Math.max(1e-6, ...loud.subarray(Math.floor(from), Math.max(Math.floor(from) + 1, Math.floor(to))));
        const small = SMALL[lang].has(keyOf(w, lang)) && !shouted(w);
        return { small, score: (small ? 0 : 1.5) + (0.5 * Math.min(plain(w).length, 9)) / 9 + 0.03 * (20 * Math.log10(peak) + 20) + (i + 1) / (b - a) + (shouted(w) ? 1 : 0) };
      });
      const top = scores.reduce((k, x, i) => (x.score > scores[k].score ? i : k), 0);
      phrases.push(
        s.words.slice(a, b).map((w, i) => {
          const [from, to] = times[start + a + i];
          return { text: drawn(w), from: from / 100, length: (to - from) / 100, weight: i === top ? 2 : scores[i].small ? 0 : 1 };
        }),
      );
    }
    sentences.push({ text: s.text, from: times[start][0] / 100, to: times[start + s.words.length - 1][1] / 100 });
    start += s.words.length;
  }
  return { phrases, sentences };
}
