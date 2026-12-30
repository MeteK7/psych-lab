import type { CaptionWord } from './guide-caption-words';

/** The five ways to compose spoken words, conventional subtitles, and none. */
export const CAPTION_STYLES = ['lanterns', 'crossing', 'breath', 'nearAndFar', 'oneWord', 'plain', 'off'] as const;
export type CaptionStyle = (typeof CAPTION_STYLES)[number];
export type ArtStyle = Exclude<CaptionStyle, 'plain' | 'off'>;

/** How wide a text is at this size, and how far it reaches above and below its line. */
export type Measure = (text: string, size: number) => { width: number; up: number; down: number };

/** The space for the words: above the wave, whose middle is at `wave`. */
export interface Area {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly wave: number;
}

/** One word on the page, by its left top. */
export interface Placed {
  readonly word: CaptionWord;
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly size: number;
  readonly upright: boolean;
  /** Each letter's place in the word, its line for upright ones. Only when letters come one by one. */
  readonly letters?: readonly { readonly text: string; readonly x: number; readonly line: number }[];
  /** How it comes and goes, for the style sheet (guide-captions.ts). */
  readonly look: Readonly<Record<string, string | number>>;
}

const letters = (text: string) => [...text].length;
const bare = (text: string) => text.replace(/\?/g, '');

/**
 * A Conversation Guide (Lab only): places the words of each phrase, in one of five styles. Letters always stand
 * upright, on a line or under one another. Pure: guide-captions.ts draws what this gives.
 */
export class Composer {
  private count = 0;
  /** Breath: where the last word rose, and the words that may still be in the way. */
  private x: number | null = null;
  private rising: { from: number; life: number; left: number; right: number; y: number; up: number; height: number }[] = [];

  constructor(private readonly measure: Measure) {}

  /** `start`: when the sound of this phrase began, since each sound counts its words from 0. */
  place(style: ArtStyle, phrase: readonly CaptionWord[], area: Area, start = 0): Placed[] {
    const n = this.count++;
    const placed = this[style](phrase, area, n, start);
    return style === 'breath' ? placed : within(placed, area);
  }

  private wide(text: string, size: number): number {
    return this.measure(text, size).width;
  }

  /** Letters under one another, with the same air between them whatever their shape. */
  private stack(text: string, size: number) {
    let [y, width] = [0, 0];
    const all = [...text].map((c) => {
      const m = this.measure(c, size);
      const line = y + m.up;
      y = line + Math.max(0, m.down) + size * 0.17;
      width = Math.max(width, m.width);
      return { text: c, line, width: m.width };
    });
    return { width, height: y - size * 0.17, letters: all.map((l) => ({ text: l.text, line: l.line, x: (width - l.width) / 2 })) };
  }

  /** The size at which an upright word is no taller than this. */
  private fitted(text: string, size: number, height: number): number {
    const tall = this.stack(bare(text), size).height;
    return tall > height ? (size * height) / tall : size;
  }

  private box(word: CaptionWord, size: number, upright: boolean): { width: number; height: number } {
    return upright ? this.stack(bare(word.text), size) : { width: this.wide(word.text, size), height: size * 0.95 };
  }

  private put(word: CaptionWord, x: number, y: number, size: number, upright: boolean, look: Placed['look'] = {}): Placed {
    const text = upright ? bare(word.text) : word.text;
    const s = upright ? this.stack(text, size) : undefined;
    const all = [...text];
    const single = s?.letters ?? (word.weight === 2 ? all.map((c, k) => ({ text: c, line: 0, x: this.wide(all.slice(0, k).join(''), size) })) : undefined);
    return { word, text, x, y, size, upright, look, letters: single, ...(s ? { width: s.width, height: s.height } : { width: this.wide(text, size), height: size * 0.95 }) };
  }

  /** The words that matter hang down side by side, and the small ones rest between them. */
  protected lanterns(phrase: readonly CaptionWord[], area: Area, n: number): Placed[] {
    const [top, height] = [area.y + 20, area.height - 20];
    const hang = [0, 54, 16, 78, 34];
    const large = phrase.length < 5 ? 1.12 : 1;
    const items = phrase.map((word) => {
      const upright = word.weight > 0 && letters(bare(word.text)) > 2;
      const size = upright ? this.fitted(word.text, (word.weight === 2 ? 60 : 36) * large, height * (word.weight === 2 ? 1 : 0.72)) : word.weight ? 38 : 26;
      return { word, upright, size, ...this.box(word, size, upright) };
    });
    const gap = (i: number) => (items[i - 1].upright && items[i].upright ? 64 : 30);
    const taken = items.reduce((w, q, i) => w + q.width + (i ? gap(i) : 0), 0);
    const air = Math.min(1.9, 1 + Math.max(0, area.width - taken) / 620);
    const total = items.reduce((w, q, i) => w + q.width + (i ? gap(i) * air : 0), 0);
    let x = area.x + area.width / 2 - total / 2 + (n % 2 ? 46 : -46);
    let c = n;
    return items.map((q, i) => {
      if (i) x += gap(i) * air;
      const free = Math.max(0, height - q.height);
      const y = top + Math.min(free, q.upright ? hang[c++ % 5] : 70 + ((i * 61 + n * 37) % 90));
      const placed = this.put(q.word, x, y, q.size, q.upright, q.upright ? { from: 'none', to: 'none', 'letter-from': 'translateY(-12px)', 'letter-to': 'translateY(46px)', soft: 0.55 } : { to: 'translateY(26px)' });
      x += q.width;
      return placed;
    });
  }

  /** One word is the spine, and the rest of the phrase is built around it. */
  protected crossing(phrase: readonly CaptionWord[], area: Area, n: number): Placed[] {
    const at = phrase.findIndex((w) => w.weight === 2);
    const [key, before, after] = [phrase[at], phrase.slice(0, at), phrase.slice(at + 1)];
    const long = letters(bare(key.text));
    const middle = area.x + area.width / 2;
    const placed: Placed[] = [];
    if (long > 2 && long <= 11 && !(n % 3 === 2 && long > 4)) {
      const rows = (words: readonly CaptionWord[]) => {
        const all: { word: CaptionWord; size: number; width: number }[][] = [];
        let width = Infinity;
        for (const word of words) {
          const size = word.weight ? 40 : 28;
          const w = this.wide(word.text, size);
          if (width + w > 340 || all.at(-1)!.length > 2) (all.push([]), (width = 0));
          all.at(-1)!.push({ word, size, width: w });
          width += w + 11;
        }
        return all;
      };
      const size = this.fitted(key.text, 82, area.height);
      const box = this.box(key, size, true);
      const side = (before.length && after.length ? 0 : before.length ? 90 : -90) + (n % 2 ? 60 : -60);
      const [x, y] = [middle + side - box.width / 2, area.y + (area.height - box.height) / 2];
      const line = Math.min(50, box.height * 0.3);
      rows(before).forEach((row, i, all) => {
        let right = x - 34 - (all.length - 1 - i) * 26;
        for (const q of [...row].reverse()) {
          right -= q.width;
          placed.push(this.put(q.word, right, y + box.height * 0.1 + i * line + (36 - q.size) * 0.72, q.size, false, { from: 'translateX(26px)', to: 'translateX(-40px)' }));
          right -= 11;
        }
      });
      placed.push(this.put(key, x, y, size, true, { from: 'none', to: 'none', 'letter-from': 'translateY(-8px) scale(.9)', 'letter-to': 'scale(1.12)' }));
      rows(after).forEach((row, i, all) => {
        let left = x + box.width + 34 + i * 26;
        for (const q of row) {
          placed.push(this.put(q.word, left, y + box.height * 0.92 - (all.length - i) * line + (36 - q.size) * 0.72, q.size, false, { from: 'translateX(-26px)', to: 'translateX(40px)' }));
          left += q.width + 11;
        }
      });
      return placed;
    }
    const size = Math.min(104, (area.width * 0.7) / this.wide(key.text, 1), area.height * 0.4);
    const width = this.wide(key.text, size);
    const [x, y] = [middle - width / 2 + (n % 2 ? -70 : 70), area.y + area.height * 0.62 - size * 0.5];
    const small = (w: CaptionWord) => (w.weight ? 34 : 25);
    // The longest word before it stands on the big one; the rest lies along it.
    const standing = [...before].filter((w) => w.weight && letters(bare(w.text)) > 2).sort((p, q) => q.text.length - p.text.length)[0];
    let left = x + 4;
    for (const word of before) {
      if (word === standing) {
        const s = this.fitted(word.text, 38, Math.max(40, y - area.y + 4));
        const box = this.box(word, s, true);
        placed.push(this.put(word, left + 8, y - box.height - 2, s, true, { from: 'none', to: 'none', 'letter-from': 'translateY(10px)', 'letter-to': 'translateY(-14px)' }));
        left += box.width + 28;
      } else {
        const s = small(word);
        placed.push(this.put(word, left, y - s * 0.95 - 8, s, false, { from: 'translateX(-22px)', to: 'translateX(-34px)' }));
        left += this.wide(word.text, s) + 12;
      }
    }
    placed.push(this.put(key, x, y, size, false, { from: 'none', to: 'none', 'letter-from': 'translateX(-10px)', 'letter-to': 'translateX(18px)' }));
    left = x + width - after.reduce((w, o) => w + this.wide(o.text, small(o)) + 12, -12);
    for (const word of after) {
      placed.push(this.put(word, left, y + size * 1.06, small(word), false, { from: 'translateX(22px)', to: 'translateX(34px)' }));
      left += this.wide(word.text, small(word)) + 12;
    }
    return placed;
  }

  /** Words leave the wave, rise, and dissolve like breath in cold air. */
  protected breath(phrase: readonly CaptionWord[], area: Area, n: number, start: number): Placed[] {
    const up = area.wave - area.y - 20;
    this.rising = this.rising.filter((q) => start + phrase[0].from - q.from < 8);
    return phrase.map((word) => {
      const long = letters(bare(word.text));
      const upright = word.weight === 2 && long > 2 && long < 11;
      const wanted = [26, 38, 54][word.weight];
      const size = upright ? this.fitted(word.text, wanted, up * 0.66) : Math.min(wanted, (area.width * 0.7) / this.wide(word.text, 1));
      const { width, height } = this.box(word, size, upright);
      const [first, last] = [area.x + 20, Math.max(area.x + 20, area.x + area.width - width - 20)];
      const y = area.wave - 30 - (upright ? height * 0.75 : 0);
      const life = word.weight === 2 ? 5.6 : 4.4;
      // The words that will be at the same height as this one at some moment while both can be seen, and for how long.
      const meets = this.rising
        .map((q) => {
          let long = 0;
          for (let age = 0.2; age < life * 0.9; age += 0.2) {
            const old = age + start + word.from - q.from;
            if (old > q.life * 0.9) break;
            const [a, b] = [y + ((area.y - y) * age) / life, q.y + (q.up * old) / q.life];
            if (a < b + q.height + 8 && a + height + 8 > b) long++;
          }
          return { q, long };
        })
        .filter((m) => m.long);
      const crowded = (x: number) => meets.reduce((sum, { q, long }) => sum + (x < q.right + 18 && x + width > q.left - 18 ? long : 0), 0);
      let x = this.x ?? area.x + area.width * 0.14;
      if (x + width > area.x + area.width * 0.88) x = area.x + area.width * (0.1 + 0.05 * (n % 3));
      x = Math.min(x, last);
      let least = crowded(x);
      for (let tries = 0, at = x; least > 0 && tries < 90; tries++) {
        at = at + 22 > last ? first : at + 22;
        const here = crowded(at);
        if (here < least) [x, least] = [at, here];
      }
      this.rising.push({ from: start + word.from, life, left: x, right: x + width, y, up: area.y - y, height });
      this.x = x + width + (upright ? 46 : 28);
      return this.put(word, x, y, size, upright, { up: `${area.y - y}px`, life: `${life}s`, full: [0.6, 0.82, 1][word.weight] });
    });
  }

  /** The word that matters fills the distance, and the others float close by. */
  protected nearAndFar(phrase: readonly CaptionWord[], area: Area, n: number): Placed[] {
    const at = phrase.findIndex((w) => w.weight === 2);
    const key = phrase[at];
    const size = Math.min(188, (area.width * 0.8) / this.wide(key.text, 1), area.height * 0.56);
    const width = this.wide(key.text, size);
    const [x, y] = [area.x + area.width / 2 - width / 2, area.y + area.height * 0.56 - size * 0.5];
    const near = (words: readonly CaptionWord[], edge: number, above: boolean) => {
      const items = words.map((word) => {
        const s = word.weight ? 37 : 25;
        return { word, size: s, width: this.wide(word.text, s) };
      });
      const total = items.reduce((w, q) => w + q.width + 44, -44);
      let left = above ? Math.max(area.x, Math.min(x + 10, area.x + area.width - total)) : Math.min(area.x + area.width, x + width - 10) - total;
      return items.map((q, i) => {
        const lift = [0, 13, 5, 17][(i + n) % 4];
        const placed = this.put(q.word, left, above ? edge - q.size * 0.95 - lift : edge + lift, q.size, false, {
          from: 'translateY(8px) scale(.8)',
          to: `translate(${above ? -50 : 50}px, ${above ? -22 : 22}px) scale(1.35)`,
          soft: 0.62,
        });
        left += q.width + 44;
        return placed;
      });
    };
    return [...near(phrase.slice(0, at), y - 2, true), this.put(key, x, y, size, false, { from: 'scale(.9)', to: 'scale(1.16)', full: 0.9, slow: '1.4s' }), ...near(phrase.slice(at + 1), y + size * 1.02, false)];
  }

  /** Only the word that matters is written. The rest is heard. */
  protected oneWord(phrase: readonly CaptionWord[], area: Area, n: number): Placed[] {
    const key = phrase.find((w) => w.weight === 2)!;
    const long = letters(bare(key.text));
    const upright = n % 2 === 1 && long > 2 && long < 10;
    const size = upright ? this.fitted(key.text, 76, area.height) : Math.min(118, (area.width * 0.7) / this.wide(key.text, 1), area.height * 0.7);
    const { width, height } = this.box(key, size, upright);
    const aside = [0, -0.17, 0.14, 0.2, -0.12][n % 5] * area.width;
    return [this.put(key, area.x + area.width / 2 - width / 2 + aside, area.y + (area.height - height) / 2, size, upright, { from: 'none', to: 'none', 'letter-from': `translateY(${upright ? -10 : 12}px)`, 'letter-to': 'translateY(-22px)' })];
  }
}

/** Moves a phrase into the space, and makes it smaller if it's too large for it. */
function within(placed: Placed[], area: Area): Placed[] {
  const [left, top] = [Math.min(...placed.map((p) => p.x)), Math.min(...placed.map((p) => p.y))];
  const [width, height] = [Math.max(...placed.map((p) => p.x + p.width)) - left, Math.max(...placed.map((p) => p.y + p.height)) - top];
  const k = Math.min(1, area.width / width, area.height / height);
  const x = Math.max(area.x, Math.min(left + (width * (1 - k)) / 2, area.x + area.width - width * k));
  const y = Math.max(area.y, Math.min(top + (height * (1 - k)) / 2, area.y + area.height - height * k));
  return placed.map((p) => ({
    ...p,
    x: x + (p.x - left) * k,
    y: y + (p.y - top) * k,
    width: p.width * k,
    height: p.height * k,
    size: p.size * k,
    letters: p.letters?.map((l) => ({ text: l.text, x: l.x * k, line: l.line * k })),
  }));
}
