import { Component, DestroyRef, ElementRef, ViewEncapsulation, effect, inject, input } from '@angular/core';

import type { Area, CaptionStyle, Measure, Placed } from './guide-caption-styles';
import { Composer } from './guide-caption-styles';
import type { TimedWords } from './guide-caption-words';
import { wordsIn } from './guide-caption-words';
import type { Saying } from './guide-voice';

/** The preview's space: the words keep these proportions in a smaller or larger one. */
const DRAWN = { width: 900, height: 330 };
const FONT = "'Sitka Display', 'Sitka Heading', Georgia, serif";
/** A word begins to appear just before it's heard. */
const EARLY = 0.06;
/** Air between the words and what is above them, in pixels. */
const ABOVE = 14;
/** How long the last words stay, in seconds. */
const STAY = 2.2;

/** A phrase, or a sentence for plain captions: when it comes and goes, in seconds, and what is on the page of it. */
interface Turn {
  readonly from: number;
  /** When its last word has been heard. */
  readonly heard: number;
  until: number;
  readonly style: Exclude<CaptionStyle, 'off'>;
  readonly text?: string;
  readonly phrase?: TimedWords['phrases'][number];
  box?: HTMLElement;
  words?: { el: HTMLElement; from: number; to: number; key: boolean; phase: 0 | 1 | 2 | 3 }[];
}

/**
 * A Conversation Guide (Lab only, 2026-12-30; docs/conversation-guide-captions.md): the Guide's words, while they're heard.
 * Only for a reply that is being read aloud. Safety messages, replies that weren't heard and the person's own words
 * are ordinary text on the page (lab-guide-page.ts). Screen readers get the conversation itself instead.
 */
@Component({
  selector: 'app-guide-captions',
  encapsulation: ViewEncapsulation.None,
  host: { 'aria-hidden': 'true' },
  styles: `
    app-guide-captions { position: absolute; inset: 0; pointer-events: none; font-family: ${FONT}; color: #ecf8f3; }
    app-guide-captions .turn { position: absolute; left: 0; top: 0; transform-origin: 0 0; transition: opacity 0.6s ease; }
    app-guide-captions .turn.away { opacity: 0; }
    /* One subtitle takes the other's place, so they're never both there. */
    app-guide-captions .turn.away:has(.plain) { transition: none; }
    app-guide-captions .sway { animation: caption-sway 11s ease-in-out infinite alternate; }
    @keyframes caption-sway { from { transform: translate(-5px, 3px); } to { transform: translate(5px, -4px); } }
    app-guide-captions .w { position: absolute; white-space: nowrap; line-height: 1; opacity: 0; color: #b4d8cb; transform: var(--from, translateY(10px)); transition: opacity var(--slow, 0.7s) ease, transform 1.1s cubic-bezier(0.2, 0.7, 0.2, 1); }
    app-guide-captions .w1 { color: #d6ede4; }
    app-guide-captions .w2 { color: #f4fffa; text-shadow: 0 0 26px #8ff0cc66, 0 0 70px #5fe0b540; }
    app-guide-captions .w i { position: absolute; font-style: normal; opacity: 0; transform: var(--letter-from, none); transition: opacity 0.5s ease, transform 0.9s cubic-bezier(0.2, 0.7, 0.2, 1); transition-delay: calc(var(--n) * var(--step, 0.05s)); }
    app-guide-captions .w.on { opacity: var(--full, 1); transform: none; }
    app-guide-captions .w.on i, app-guide-captions .w.rise i { opacity: 1; transform: none; }
    app-guide-captions .w.soft { opacity: var(--soft, 0.5); transition: opacity 1.8s ease; }
    app-guide-captions .w.off { opacity: 0; transform: var(--to, translateY(-14px)); transition: opacity 0.65s ease, transform 1.2s ease-in; }
    app-guide-captions .w.off i { opacity: 0; transform: var(--letter-to, none); transition: opacity 0.55s ease, transform 1.1s ease-in; transition-delay: calc(var(--n) * 0.025s); }
    app-guide-captions .w.rise { transition: none; animation: caption-rise var(--life) linear both; }
    @keyframes caption-rise { 0% { opacity: 0; transform: translateY(0) scale(0.72); } 14%, 58% { opacity: var(--full, 1); } 100% { opacity: 0; transform: translateY(var(--up)) scale(1.06); } }
    app-guide-captions .plain { margin: 0; width: max-content; font: 400 1.5rem/1.45 var(--guide-serif); text-align: center; text-wrap: balance; text-shadow: 0 1px 10px #06221f, 0 0 3px #06221f; }
    @media (prefers-reduced-motion: reduce) {
      app-guide-captions .sway { animation: none; }
      app-guide-captions .w, app-guide-captions .w i { transform: none !important; transition-delay: 0s !important; }
    }
  `,
  template: ``,
})
export class GuideCaptions {
  /** What is being heard, or null. */
  readonly saying = input.required<Saying | null>();
  readonly look = input.required<CaptionStyle>();
  /** The free space above the wave, and the wave's own. */
  readonly stage = input.required<HTMLElement>();
  readonly slot = input.required<HTMLElement>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly measure = measureWith(FONT);
  private composer = new Composer(this.measure);
  private turns: Turn[] = [];
  private heard: { saying: Saying; words: TimedWords } | null = null;
  private style?: CaptionStyle;
  private next = 0;

  constructor() {
    effect(() => {
      const [saying, look] = [this.saying(), this.look()];
      if (look !== this.style) this.restyle(look, saying);
      else if (saying) this.begin(saying);
      else this.end();
    });
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.next));
  }

  /** The next sound. What is still on the page from the last one makes room. */
  private begin(saying: Saying): void {
    if (this.heard?.saying === saying) return;
    this.heard = { saying, words: wordsIn(saying.text, saying.lang, saying.wav) };
    const now = performance.now() / 1000;
    for (const t of this.turns) t.until = Math.min(t.until, now);
    this.write(now);
  }

  /** Nothing is heard any more. Words that were stopped halfway leave at once, and words that were heard take their time. */
  private end(): void {
    this.heard = null;
    const now = performance.now() / 1000;
    if (this.turns.some((t) => t.heard > now + 0.3)) this.clear();
  }

  /** The same sound goes on in the other style, from the phrase that is being said. */
  private restyle(look: CaptionStyle, saying: Saying | null): void {
    this.clear();
    this.style = look;
    this.composer = new Composer(this.measure);
    if (saying && this.heard?.saying !== saying) this.begin(saying);
    else if (saying) this.write(performance.now() / 1000);
  }

  private clear(): void {
    for (const { box } of this.turns) {
      box?.classList.add('away');
      setTimeout(() => box?.remove(), 700);
    }
    this.turns = [];
  }

  private write(now: number): void {
    if (!this.heard || !this.style || this.style === 'off') return;
    const { saying, words } = this.heard;
    const start = saying.started / 1000;
    // Breath is nothing but movement, so without movement its words hang still.
    const still = this.style === 'breath' && globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const style = this.room().scale < 0.5 ? 'plain' : still ? 'lanterns' : this.style;
    const turns: Turn[] =
      style === 'plain'
        ? words.sentences.map((s) => ({ style, text: s.text, from: start + s.from - EARLY, heard: start + s.to, until: start + s.to + STAY }))
        : words.phrases.map((phrase) => {
            const last = phrase.at(-1)!;
            return { style, phrase, from: start + phrase[0].from - EARLY, heard: start + last.from + last.length, until: start + last.from + last.length + STAY };
          });
    turns.forEach((t, i) => {
      const after = turns[i + 1];
      if (after) t.until = style === 'plain' ? after.from : Math.min(t.until, Math.max(after.from - 0.4, t.heard - 0.1));
    });
    this.turns.push(...turns.filter((t) => t.until > now));
    if (!this.next && this.turns.length) this.next = requestAnimationFrame(this.frame);
  }

  private readonly frame = (): void => {
    const now = performance.now() / 1000;
    for (const t of this.turns) {
      if (!t.box && now >= t.from - 0.05) this.enter(t, now);
      for (const w of t.words ?? []) this.step(t, w, now);
      if (t.box && !t.words && now > t.until) t.box.classList.add('away');
    }
    this.turns = this.turns.filter((t) => {
      if (now < t.until + (t.style === 'breath' ? 7 : 2.4)) return true;
      t.box?.remove();
      return false;
    });
    this.next = this.turns.length ? requestAnimationFrame(this.frame) : 0;
  };

  private step(t: Turn, w: NonNullable<Turn['words']>[number], now: number): void {
    if (w.phase === 0 && now >= w.from) {
      w.phase = 1;
      w.el.classList.add(t.style === 'breath' ? 'rise' : 'on');
    }
    if (t.style === 'breath') return;
    if (w.phase === 1 && !w.key && now > w.to + 0.9) {
      w.phase = 2;
      w.el.classList.add('soft');
    }
    if ((w.phase === 1 || w.phase === 2) && now >= t.until + (w.key ? 0.12 : 0)) {
      w.phase = 3;
      w.el.classList.remove('on', 'soft');
      w.el.classList.add('off');
    }
  }

  private enter(t: Turn, now: number): void {
    const { area, scale, left, top } = this.room();
    const box = (t.box = document.createElement('div'));
    box.className = 'turn';
    if (t.style === 'plain') {
      const p = document.createElement('p');
      p.className = 'plain';
      p.textContent = t.text!;
      p.style.maxWidth = `${Math.min(area.width * scale, 720)}px`;
      box.append(p);
      this.host.append(box);
      box.style.transform = `translate(${left + (area.width * scale - p.offsetWidth) / 2}px, ${top + (area.y + area.height) * scale - p.offsetHeight}px)`;
      return;
    }
    box.style.transform = `translate(${left}px, ${top}px) scale(${scale})`;
    const sway = document.createElement('div');
    sway.className = 'sway';
    box.append(sway);
    const start = this.heard ? this.heard.saying.started / 1000 : now;
    t.words = this.composer.place(t.style, t.phrase!, area, start).map((placed) => {
      const el = drawn(placed);
      sway.append(el);
      return { el, from: start + placed.word.from - EARLY, to: start + placed.word.from + placed.word.length, key: placed.word.weight === 2, phase: 0 };
    });
    this.host.append(box);
    // So that a word that is due already still comes gently.
    void box.offsetWidth;
  }

  /** The free space in the preview's proportions, and how it's scaled onto the page. */
  private room(): { area: Area; scale: number; left: number; top: number } {
    const [host, stage, slot] = [this.host, this.stage(), this.slot()].map((e) => e.getBoundingClientRect());
    // With nothing written under it, the space goes on to just above the wave.
    const under = slot.top - stage.bottom < 24 ? slot.height * 0.16 : -8;
    const [width, height] = [stage.width - 32, stage.height - ABOVE + under];
    const scale = Math.max(0.05, Math.min(1.35, width / DRAWN.width, height / DRAWN.height));
    const wave = (slot.top + slot.height / 2 - stage.top - ABOVE) / scale;
    return { area: { x: 0, y: 0, width: width / scale, height: height / scale, wave }, scale, left: stage.left - host.left + 16, top: stage.top - host.top + ABOVE };
  }
}

function drawn(p: Placed): HTMLElement {
  const el = document.createElement('span');
  el.className = `w w${p.word.weight}`;
  el.style.cssText = `left:${p.x}px;top:${p.y}px;width:${p.width}px;height:${p.height}px;font-size:${p.size}px`;
  for (const [name, v] of Object.entries(p.look)) el.style.setProperty(`--${name}`, String(v));
  if (!p.letters) el.textContent = p.text;
  else {
    el.style.setProperty('--step', `${Math.min(0.08, Math.max(0.02, (p.word.length * 0.6) / p.letters.length))}s`);
    p.letters.forEach((l, n) => {
      const i = document.createElement('i');
      i.textContent = l.text;
      i.style.left = `${l.x}px`;
      i.style.top = `${p.upright ? l.line - p.size * lineOf() : 0}px`;
      i.style.setProperty('--n', String(n));
      el.append(i);
    });
  }
  return el;
}

/** Where the letters stand in a line one letter high, from its top. It depends on the font this computer has. */
let line = 0;
function lineOf(): number {
  if (line) return line;
  const el = document.createElement('span');
  el.style.cssText = `position:absolute;visibility:hidden;font:400 100px/1 ${FONT}`;
  el.innerHTML = 'x<b style="display:inline-block;width:1px;height:0"></b>';
  document.body.append(el);
  line = (el.lastElementChild!.getBoundingClientRect().bottom - el.getBoundingClientRect().top) / 100 || 0.8;
  el.remove();
  return line;
}

function measureWith(font: string): Measure {
  let pen: CanvasRenderingContext2D | null | undefined;
  return (text, size) => {
    pen ??= document.createElement('canvas').getContext('2d');
    if (!pen) return { width: text.length * size * 0.5, up: size * 0.7, down: 0 };
    pen.font = `400 ${size}px ${font}`;
    const m = pen.measureText(text);
    return { width: m.width, up: m.actualBoundingBoxAscent, down: m.actualBoundingBoxDescent };
  };
}
