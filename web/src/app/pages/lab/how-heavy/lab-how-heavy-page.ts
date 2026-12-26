import type { ElementRef, OnDestroy } from '@angular/core';
import { Component, computed, inject, signal, viewChild } from '@angular/core';

import { AppEnvironment } from '../../../shared/app-environment';
import { HeavySound } from './how-heavy-sound';
import type { HeavyLanguage } from './how-heavy-text';
import { TEXT } from './how-heavy-text';
import { HowHeavyThing } from './how-heavy-thing';
import type { Hold, Thing, ThingId } from './how-heavy-weight';
import { depth, places, SHELF, shelfPath, step, still, strain, thing, THINGS } from './how-heavy-weight';

type Phase = 'door' | 'morning' | 'night' | 'look';
interface Point { x: number; y: number }
interface Kept { id: ThingId; weight: number; onFloor: boolean; up: boolean }

/**
 * Visual Lab, How heavy is it? (2026-12-27; docs/conversation-guide-experiences.md): an ordinary morning
 * whose things weigh what the person says they weigh, then an evening to lay them out differently, and the
 * morning again. The order never changes a weight, and the page says so. It keeps nothing and draws no
 * conclusion. Separate from the Conversation Guide. Development build only.
 */
@Component({
  selector: 'app-lab-how-heavy-page',
  imports: [HowHeavyThing],
  styles: `
    .door { max-width: 40rem; }
    .door p { margin: 0 0 1rem; }
    .door .scene { font-size: 1.2rem; }
    .lang { display: flex; gap: 0.75rem; margin: 0 0 1.25rem; }
    .lang button[aria-pressed='true'] { font-weight: 700; text-decoration: underline; }
    .small { font-size: 0.9rem; color: var(--muted); }
    .begin { font-size: 1.1rem; padding: 0.6rem 1.6rem; margin-bottom: 1.25rem; }

    dialog { width: 100vw; height: 100vh; max-width: none; max-height: none; border: 0; padding: 0; margin: 0; overflow: hidden; background: #0e1420; color: #2b2520; }
    dialog button { background: #fbf4e6; color: #2b2520; border-color: #8b7a66; }
    dialog button:hover:not(:disabled) { border-color: #2b2520; }
    dialog :focus-visible { outline: 3px solid #1f5fa8; outline-offset: 2px; box-shadow: 0 0 0 2px #fff; }
    .room { position: absolute; inset: 0; background: #d8cbb6; }
    .room::after { content: ''; position: absolute; inset: 0; background: #39436b; mix-blend-mode: multiply; opacity: var(--dark); pointer-events: none; }
    .stage { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(100vw, 100vh * 5 / 3); aspect-ratio: 5 / 3; container-type: inline-size; user-select: none; }
    .stage svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; touch-action: none; }
    .curtain, .thing { cursor: grab; outline: none; }
    .holding, .holding .thing, .holding .curtain { cursor: grabbing; }
    .ring { fill: none; stroke: none; }
    .thing:focus-visible .ring, .curtain:focus-visible .ring { stroke: #1f5fa8; stroke-width: 4; }

    .front { position: absolute; inset: 0; z-index: 1; pointer-events: none; }
    .front button, .front textarea { pointer-events: auto; }
    .line { position: absolute; top: 0.9rem; left: 50%; transform: translateX(-50%); width: min(50rem, calc(100vw - 16rem)); margin: 0; text-align: center; text-wrap: balance; font-size: 1.2rem; line-height: 1.35; transition: color 0.6s; }
    .dim .line { color: #f3ead9; }
    .leave { position: absolute; top: 1rem; right: 1rem; }
    .left { position: absolute; left: 1rem; bottom: 1rem; display: flex; gap: 0.6rem; }
    .next { position: absolute; right: 1rem; bottom: 1rem; }
    .weigh { position: absolute; transform: translateX(-50%); display: flex; gap: 0.4rem; white-space: nowrap; }
    .weigh button { padding: 0.3rem 0.7rem; touch-action: none; }
    .tag { position: absolute; transform: translateX(-50%); width: 15.5cqw; }
    .tag textarea { display: block; width: 100%; box-sizing: border-box; field-sizing: content; min-height: 0; resize: none; overflow: hidden; text-align: center; font: inherit; font-size: max(0.8rem, 1.25cqw); line-height: 1.25; padding: 0.25em 0.4em; background: #fffaf0; color: #2b2520; border: 1px solid #8b7a66; border-radius: 3px; }
    .tag textarea::placeholder { color: #4a4038; opacity: 1; }

    .look { position: absolute; inset: 0; z-index: 1; overflow-y: auto; background: #e6dbc8; padding: 1rem 1rem 5rem; box-sizing: border-box; outline: none; }
    .look > p { max-width: 50rem; text-wrap: balance; margin: 0 auto 0.4rem; text-align: center; padding: 0 5rem; box-sizing: border-box; }
    .kept { width: min(58rem, 100%, 118vh); margin: 0.8rem auto 0; }
    .kept h2 { font-size: 1rem; margin: 0; }
    .kept svg { display: block; width: 100%; }
    .kept .written { width: 13rem; margin: 0; text-align: center; overflow-wrap: anywhere; font-size: 0.95rem; white-space: pre-line; }
    .after { position: fixed; bottom: 1rem; left: 50%; transform: translateX(-50%); z-index: 2; }
    .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  `,
  template: `
    <h1 [attr.lang]="lang()">{{ t().title }}</h1>
    @if (env.showsDevelopment()) {
      <div class="door" [attr.lang]="lang()">
        <div class="lang" role="group" [attr.aria-label]="t().language">
          <button type="button" [attr.aria-pressed]="lang() === 'en'" (click)="lang.set('en')" lang="en">English</button>
          <button type="button" [attr.aria-pressed]="lang() === 'tr'" (click)="lang.set('tr')" lang="tr">Türkçe</button>
        </div>
        <p class="scene">{{ t().scene }}</p>
        <p>{{ t().how }}</p>
        <button type="button" class="primary begin" (click)="begin()" data-heavy="begin">{{ t().begin }}</button>
        <p class="small" data-heavy="care">{{ t().care }}</p>
        <p class="small">{{ t().small }}</p>
      </div>

      <dialog #room [attr.lang]="lang()" [attr.aria-label]="t().title" (cancel)="$event.preventDefault(); leave()">
        @if (phase() === 'morning' || phase() === 'night') {
          <div class="room" [class.dim]="now().day < 0.55" [class.holding]="now().cord !== null || now().moving" [style.--dark]="1 - now().day" data-heavy="room">
            <div class="stage" #stage>
              <svg viewBox="0 0 1200 720" (pointermove)="move($event)" (pointerup)="letGo()" (pointercancel)="letGo()">
                <defs>
                  <linearGradient id="hh-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9c6d6" /><stop offset="0.65" stop-color="#f3dcb8" /><stop offset="1" stop-color="#f6c98f" /></linearGradient>
                  <linearGradient id="hh-cloth" x1="0" y1="0" x2="1" y2="0" spreadMethod="repeat"><stop offset="0" stop-color="#7d8f98" /><stop offset="0.45" stop-color="#96a8b0" /><stop offset="1" stop-color="#6c7e88" /></linearGradient>
                </defs>
                <rect x="-900" y="612" width="3000" height="500" fill="#b39a7c" />
                <!-- The window: whether it's day, and the light things are lifted into. -->
                <rect x="138" y="106" width="924" height="232" rx="4" fill="#f4ecde" />
                <rect x="150" y="118" width="900" height="208" fill="url(#hh-sky)" />
                <path d="M150 326V286H232V262L268 242L304 262V290H398V270H470V296H560V254L604 230L648 254V292H752V276H838V298H905V260H980V284H1050V326Z" fill="#8f9aa3" opacity="0.75" />
                <path d="M450 118V326M750 118V326" stroke="#f4ecde" stroke-width="12" />
                <g class="curtain" role="button" [attr.tabindex]="open() ? -1 : 0" [attr.aria-label]="t().curtain" (pointerdown)="takeCurtain($event)" (keydown.enter)="draw()" (keydown.space)="$event.preventDefault(); draw()" data-heavy="curtain">
                  <g [attr.transform]="'translate(130 0) scale(' + (1 - 0.85 * now().open) + ' 1)'">
                    <rect y="98" width="940" height="256" fill="#8496a0" />
                    @for (x of folds; track x) {<rect [attr.x]="x" y="98" width="47" height="256" fill="url(#hh-cloth)" />}
                  </g>
                  <rect class="ring" x="126" y="94" width="948" height="264" rx="6" />
                </g>
                <rect x="110" y="90" width="980" height="10" rx="5" fill="#5d4d40" />

                <!-- The shelf gives way under the weight. -->
                <path d="M78 452V612M1122 452V612" stroke="#7d6149" stroke-width="18" />
                <path [attr.d]="now().shelf" fill="#9c7a58" stroke="#7d6149" stroke-width="2" />

                @for (s of now().things; track s.id) {
                  <g class="thing" role="button" [attr.tabindex]="phase() === 'night' || open() ? 0 : -1" [attr.aria-label]="name(s.id) + (s.onFloor ? ', ' + t().onFloor : '')"
                    [attr.transform]="'translate(' + s.x + ' ' + s.y + ') rotate(' + s.turn + ')'" [attr.data-thing]="s.id"
                    (pointerdown)="take($event, s.id)" (focus)="selected.set(s.id)" (keydown)="key($event, s.id)" (keyup)="keyUp($event)" (blur)="blurred()">
                    <rect x="-72" y="-128" width="144" height="136" fill="transparent" />
                    <g [appHeavyThing]="s.id" [awake]="s.up"></g>
                    <rect class="ring" x="-78" y="-130" width="156" height="142" rx="10" />
                  </g>
                }
                @if (now().cord; as c) {
                  <!-- The pull itself: from your hand to where you took hold. -->
                  <path [attr.d]="'M' + c.from.x + ' ' + c.from.y + 'L' + c.to.x + ' ' + c.to.y" stroke="#2b2520" [attr.stroke-width]="c.width" stroke-linecap="round" />
                  <circle [attr.cx]="c.to.x" [attr.cy]="c.to.y" r="8" fill="#fbf4e6" stroke="#2b2520" stroke-width="3" />
                }
              </svg>

              <div class="front">
                @if (now().own; as s) {
                  <div class="tag" [style.left.%]="s.x / 12" [style.bottom.%]="(720 - s.y + 100) / 7.2">
                    <textarea rows="1" autocomplete="off" spellcheck="false" [placeholder]="t().write" [attr.aria-label]="t().tag" [value]="written()" (input)="written.set($any($event.target).value)" (focus)="phase() === 'morning' && open() && selected.set('own')" (keydown.escape)="$event.preventDefault(); $event.stopPropagation(); $any($event.target).blur()" data-heavy="tag"></textarea>
                  </div>
                }
                @if (weighing(); as s) {
                  <div class="weigh" [style.left.%]="s.toX / 12" [style.top.%]="s.onFloor ? 93.5 : 75" data-heavy="weigh">
                    <button type="button" (pointerdown)="press($event, -1)" (pointerup)="release()" (pointerleave)="release()" (pointercancel)="release()" (click)="$event.detail === 0 && nudge(-0.08)" data-heavy="lighter">{{ t().lighter }}</button>
                    <button type="button" (pointerdown)="press($event, 1)" (pointerup)="release()" (pointerleave)="release()" (pointercancel)="release()" (click)="$event.detail === 0 && nudge(0.08)" data-heavy="heavier">{{ t().heavier }}</button>
                  </div>
                }
              </div>
            </div>

            <div class="front">
              <p class="line" role="status" data-heavy="line">{{ line() }}</p>
              @if (phase() === 'night') { <p class="hidden">{{ t().nightKeys }}</p> }
              <div class="left">
                <button type="button" [attr.aria-pressed]="sound.on()" (click)="sound.toggle()" data-heavy="sound">{{ sound.on() ? t().soundOn : t().soundOff }}</button>
                @if (phase() === 'morning') { <button type="button" [attr.aria-pressed]="light()" (click)="lighten()" data-heavy="light">{{ light() ? t().heavyAgain : t().light }}</button> }
              </div>
              @if (phase() === 'night') {
                <button type="button" class="next" (click)="wake()" data-heavy="sleep">{{ t().sleep }}</button>
              } @else if (open()) {
                <button type="button" class="next" (click)="finish()" data-heavy="done">{{ t().done }}</button>
              }
              <button type="button" class="leave" (click)="leave()" data-heavy="leave">{{ t().leave }}</button>
            </div>
          </div>
        } @else if (phase() === 'look') {
          <div class="look" #look tabindex="-1" data-heavy="look">
            <p>{{ t().lookLine }}</p>
            <p>{{ t().lookWeight }}</p>
            @for (m of pictures(); track $index) {
              <section class="kept" data-heavy="kept">
                <h2>{{ t().morning }} {{ $index + 1 }}</h2>
                <svg [attr.viewBox]="'0 0 1200 ' + m.height" role="img" [attr.aria-label]="m.words">
                  <path [attr.d]="m.shelf" fill="#9c7a58" stroke="#7d6149" stroke-width="2" />
                  @for (s of m.things; track s.id) {
                    <g [attr.transform]="'translate(' + s.x + ' ' + s.y + ')'"><g [appHeavyThing]="s.id" [awake]="s.up"></g></g>
                  }
                </svg>
                @if (written().trim()) { <p class="written" [style.margin-left]="'calc(' + m.ownX / 12 + '% - 6.5rem)'">{{ written() }}</p> }
              </section>
            }
          </div>
          <button type="button" class="after" (click)="evening()" data-heavy="another">{{ t().another }}</button>
          <button type="button" class="leave" style="z-index: 2" (click)="leave()" data-heavy="leave">{{ t().leave }}</button>
        }
      </dialog>
    }
  `,
})
export class LabHowHeavyPage implements OnDestroy {
  protected readonly env = inject(AppEnvironment);
  protected readonly sound = inject(HeavySound);
  protected readonly lang = signal<HeavyLanguage>('en');
  protected readonly t = computed(() => TEXT[this.lang()]);
  protected readonly phase = signal<Phase>('door');
  protected readonly open = signal(false);
  protected readonly light = signal(false);
  protected readonly selected = signal<ThingId | null>(null);
  /** What the person wrote on the box. It stays on this page and is gone when they leave. */
  protected readonly written = signal('');
  protected readonly folds = Array.from({ length: 20 }, (_, i) => i * 47);

  private readonly stuck = signal(false);
  private readonly picked = signal<readonly ThingId[]>([]);
  private readonly mornings = signal<readonly (readonly Kept[])[]>([]);
  private readonly frame = signal(0);
  private readonly room = viewChild<ElementRef<HTMLDialogElement>>('room');
  private readonly stage = viewChild<ElementRef<HTMLElement>>('stage');
  private readonly look = viewChild<ElementRef<HTMLElement>>('look');

  private things: Thing[] = [];
  private hold: (Hold & { grip: Point; hand: Point; start: number; keys: boolean }) | null = null;
  private carrying: ThingId | null = null;
  private pressing = 0;
  private curtain = { open: 0, to: 0, from: null as null | { x: number; open: number; moved: boolean } };
  private day = 0;
  private time = 0;
  private running = 0;
  private readonly calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** What the room looks like at this moment. */
  protected readonly now = computed(() => {
    this.frame();
    const light = this.light();
    const hold = this.hold;
    const things = this.things.map((t) => {
      const weight = light ? 0 : t.weight;
      const tense = hold?.id === t.id ? strain(weight, hold.pull) * weight : 0;
      const shake = this.calm || tense < 0.25 ? 0 : Math.sin(this.time * 52) * 2.4 * tense;
      const sideways = hold?.id === t.id ? Math.max(-14, Math.min(14, (hold.hand.x - hold.grip.x - t.x) * 0.1 * (1 - weight))) : 0;
      return { id: t.id, up: t.up, onFloor: t.onFloor, toX: t.toX, x: t.x + shake + sideways, y: this.base(t) - t.h, turn: sideways * 0.5 };
    });
    const held = hold && things.find((t) => t.id === hold.id);
    const from = held && hold ? { x: held.x + hold.grip.x, y: held.y + hold.grip.y } : null;
    const cord = hold && from && Math.hypot(hold.hand.x - from.x, hold.hand.y - from.y) > 14 ? { from, to: hold.hand, width: 6 - 3.5 * Math.min(1, hold.pull / 380) } : null;
    return { things, cord, own: things.find((t) => t.id === 'own'), shelf: shelfPath(this.things), open: this.curtain.open, day: this.day, moving: this.carrying !== null || this.curtain.from !== null };
  });

  protected readonly weighing = computed(() => {
    const s = this.now().things.find((t) => t.id === this.selected());
    return this.phase() === 'morning' && this.open() && !this.light() && s ? s : null;
  });

  protected readonly line = computed(() => {
    const t = this.t();
    if (this.phase() === 'night') return t.nightLine;
    if (!this.open()) return t.curtainLine;
    if (this.light()) return t.lightLine;
    if (this.stuck()) return t.stuckLine;
    if (this.selected() === 'own' && !this.written().trim()) return t.ownLine;
    if (this.mornings().length) return t.againLine;
    return this.picked().length ? t.freeLine : t.pullLine;
  });

  /** Each morning as a shelf: what was picked up, in that order, then what wasn't. */
  protected readonly pictures = computed(() =>
    this.mornings().map((kept) => {
      const shelf = kept.filter((k) => !k.onFloor);
      const floor = kept.filter((k) => k.onFloor);
      const picked = shelf.filter((k) => k.up).length;
      const gap = picked && picked < shelf.length ? 0.5 : 0;
      const at = shelf.map((_, i) => 600 + (i - (shelf.length - 1 + gap) / 2 + (i < picked ? 0 : gap)) * 185);
      const loads = shelf.map((k, i) => ({ x: at[i], sag: 80 * k.weight }));
      const things = [
        ...shelf.map((k, i) => ({ ...k, x: at[i], y: 135 + depth(loads, at[i]) })),
        ...floor.map((k, i) => ({ ...k, x: places(floor.length)[i], y: 350 })),
      ];
      const words = things.map((k) => `${this.name(k.id)}${k.onFloor ? ` (${this.t().onFloor})` : k.up ? '' : ` (${this.t().left})`}`).join(', ');
      return { things, shelf: shelfPath(loads, 135), height: floor.length ? 365 : 226, words, ownX: things.find((k) => k.id === 'own')!.x };
    }),
  );

  protected name(id: ThingId): string {
    return (id === 'own' && this.written().trim()) || this.t().things[id];
  }

  protected begin(): void {
    this.things = places(THINGS.length).map((x, i) => thing(THINGS[i], x));
    this.day = 0;
    this.room()?.nativeElement.showModal?.();
    document.documentElement.style.overflow = 'hidden';
    this.sound.start();
    this.wake();
  }

  /** A morning begins behind the curtain, whichever one it is. */
  protected wake(): void {
    this.letGo();
    for (const t of this.things) t.up = false;
    this.curtain = { open: 0, to: 0, from: null };
    this.open.set(false);
    this.light.set(false);
    this.stuck.set(false);
    this.selected.set(null);
    this.picked.set([]);
    this.phase.set('morning');
    this.run();
  }

  protected draw(): void {
    if (this.open()) return;
    this.curtain.to = 1;
    this.open.set(true);
    this.sound.curtain();
    this.run();
  }

  protected finish(): void {
    this.letGo();
    const order = [...this.picked(), ...this.things.filter((t) => !t.up).sort((a, b) => a.x - b.x).map((t) => t.id)];
    const byOrder = order.map((id) => this.things.find((t) => t.id === id)!);
    this.mornings.update((all) => [...all, byOrder.map(({ id, weight, onFloor, up }) => ({ id, weight, onFloor, up }))]);
    this.things = byOrder;
    if (this.mornings().length === 1) return this.evening();
    this.phase.set('look');
    setTimeout(() => this.look()?.nativeElement.focus());
  }

  /** The evening: things lie in the order they were picked up, and can be laid out differently. */
  protected evening(): void {
    this.light.set(false);
    this.selected.set(null);
    this.things.forEach((t, i) => Object.assign(t, { up: false, h: 0, v: 0, rest: null, toX: i }));
    this.curtain.to = 0;
    this.phase.set('night');
    this.glide();
    this.run();
  }

  protected lighten(): void {
    this.light.update((on) => !on);
    this.stuck.set(false);
    this.run();
  }

  // By hand
  protected takeCurtain(event: PointerEvent): void {
    if (this.phase() !== 'morning' || this.open()) return;
    this.capture(event);
    this.curtain.from = { x: this.point(event).x, open: this.curtain.open, moved: false };
    this.run();
  }

  protected take(event: PointerEvent, id: ThingId): void {
    if (event.button) return;
    const t = this.things.find((o) => o.id === id)!;
    if (this.phase() === 'morning' && !this.open()) return;
    this.capture(event);
    const p = this.point(event);
    this.selected.set(id);
    if (this.phase() === 'night') this.carrying = id;
    else this.grab(t, { x: p.x - t.x, y: p.y - (this.base(t) - t.h) }, p, false);
    this.run();
  }

  protected move(event: PointerEvent): void {
    const p = this.point(event);
    if (this.curtain.from) {
      const by = this.curtain.from.x - p.x;
      if (Math.abs(by) > 6) this.curtain.from.moved = true;
      this.curtain.to = Math.max(0, Math.min(1, this.curtain.from.open + by / 620));
    } else if (this.hold && !this.hold.keys) {
      this.hold.hand = p;
      this.hold.pull = Math.max(0, this.hold.start - p.y);
    } else if (this.carrying) this.carry(this.carrying, p);
    else return;
    this.run();
  }

  protected letGo(): void {
    const hold = this.hold;
    if (hold) {
      const t = this.things.find((o) => o.id === hold.id)!;
      if (!this.light() && !t.up && t.weight >= 0.75 && strain(t.weight, hold.pull) > 0.3) this.stuck.set(true);
    }
    if (this.curtain.from) {
      const { moved } = this.curtain.from;
      this.curtain.from = null;
      if (!moved || this.curtain.to > 0.3) this.draw();
      else this.curtain.to = 0;
    }
    this.hold = null;
    this.carrying = null;
    if (this.phase() === 'night') this.glide();
    if (this.phase() !== 'door') this.run();
  }

  // By keyboard
  protected key(event: KeyboardEvent, id: ThingId): void {
    const t = this.things.find((o) => o.id === id)!;
    if (!event.key.startsWith('Arrow')) return;
    event.preventDefault();
    if (this.phase() === 'night') {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') t.onFloor = event.key === 'ArrowDown';
      else t.toX += event.key === 'ArrowLeft' ? -200 : 200;
      this.glide(t.toX);
    } else if (event.key === 'ArrowUp' && !event.repeat && this.open()) {
      this.selected.set(id);
      this.grab(t, { x: 0, y: -90 }, { x: t.x, y: this.base(t) - 90 }, true);
    }
    this.run();
  }

  protected keyUp(event: KeyboardEvent): void {
    if (event.key === 'ArrowUp' && this.hold?.keys) this.letGo();
  }

  /** Only a pull by keyboard ends with the focus. A pull by hand has just moved it here. */
  protected blurred(): void {
    if (this.hold?.keys) this.letGo();
  }

  // Lighter and heavier, for as long as you press
  protected press(event: PointerEvent, way: number): void {
    if (event.button) return;
    this.pressing = way;
    this.nudge(way * 0.03);
  }

  protected release(): void {
    this.pressing = 0;
  }

  protected nudge(by: number): void {
    const t = this.things.find((o) => o.id === this.selected());
    if (t) t.weight = Math.max(0, Math.min(1, t.weight + by));
    this.stuck.set(false);
    this.run();
  }

  /** One moment further. Returns whether anything is still moving. */
  tick(dt: number): boolean {
    this.time += dt;
    if (this.pressing) this.nudge(this.pressing * dt * 0.4);
    const hold = this.hold;
    if (hold?.keys) {
      hold.pull = Math.min(400, hold.pull + 260 * dt);
      hold.hand = { x: hold.hand.x, y: hold.start - hold.pull };
    }
    for (const e of step(this.things, hold, dt, this.light())) {
      if (e.what === 'landed') this.sound.landed(e.force);
      else if (this.phase() === 'morning') {
        this.picked.update((ids) => [...ids, e.id]);
        this.hold = null;
        this.sound.awake(e.id);
        // Lifted off the floor after all: it comes down on the shelf.
        const t = this.things.find((o) => o.id === e.id)!;
        if (t.onFloor) {
          t.onFloor = false;
          this.glide();
        }
      }
    }
    this.curtain.open += (this.curtain.to - this.curtain.open) * Math.min(1, dt * (this.curtain.from ? 12 : 4));
    const day = this.phase() === 'night' ? 0.25 : this.curtain.open;
    this.day += (day - this.day) * Math.min(1, dt * 3);
    const weight = this.light() ? 0 : (this.things.find((t) => t.id === (hold?.id ?? this.selected()))?.weight ?? 0);
    this.sound.pulling(this.pressing ? 0.6 : hold ? strain(weight, hold.pull) : 0, weight, this.day, dt);
    this.frame.update((n) => n + 1);
    return !!(this.hold || this.pressing || this.carrying || this.curtain.from) || Math.abs(this.curtain.to - this.curtain.open) > 0.002 || Math.abs(day - this.day) > 0.003 || !still(this.things, this.light());
  }

  protected leave(): void {
    cancelAnimationFrame(this.running);
    this.running = 0;
    this.sound.stop();
    this.hold = null;
    this.carrying = null;
    this.pressing = 0;
    this.phase.set('door');
    this.mornings.set([]);
    this.written.set('');
    this.room()?.nativeElement.close?.();
    document.documentElement.style.overflow = '';
  }

  ngOnDestroy(): void {
    this.leave();
  }

  /** Draws for as long as something moves, and rests when nothing does. */
  private run(): void {
    if (this.running) return;
    let last = performance.now();
    const next = (at: number) => {
      const dt = Math.min(0.033, Math.max(0.001, (at - last) / 1000));
      last = at;
      this.running = this.tick(dt) ? requestAnimationFrame(next) : 0;
    };
    this.running = requestAnimationFrame(next);
  }

  /** What a thing stands on: the shelf where it hangs, the floor, or somewhere on the way. */
  private base(t: Thing): number {
    const shelf = SHELF.y + depth(this.things, t.x);
    return shelf + (SHELF.floor - shelf) * t.down;
  }

  private grab(t: Thing, grip: Point, hand: Point, keys: boolean): void {
    this.stuck.set(false);
    // Taking hold of something that hangs in the air keeps it there.
    const already = t.h > 0 ? t.h : 0;
    t.rest = null;
    this.hold = { id: t.id, pull: already, grip, hand, start: hand.y + already, keys };
  }

  private carry(id: ThingId, p: Point): void {
    const t = this.things.find((o) => o.id === id)!;
    t.x = t.toX = Math.max(130, Math.min(1070, p.x));
    t.onFloor = p.y > 575;
    this.glide(t.x);
  }

  /** Everything finds its place in the order it now stands in. The one being carried stays in the hand. */
  private glide(at?: number): void {
    this.things.sort((a, b) => a.toX - b.toX);
    for (const floor of [false, true]) {
      const row = this.things.filter((t) => t.onFloor === floor);
      places(row.length).forEach((x, i) => { if (at === undefined || row[i].id !== this.carrying) row[i].toX = x; });
    }
  }

  private capture(event: PointerEvent): void {
    this.stage()?.nativeElement.querySelector('svg')?.setPointerCapture?.(event.pointerId);
  }

  private point(event: PointerEvent): Point {
    const box = this.stage()!.nativeElement.getBoundingClientRect();
    return { x: ((event.clientX - box.left) / (box.width || 1200)) * 1200, y: ((event.clientY - box.top) / (box.height || 720)) * 720 };
  }
}
