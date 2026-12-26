import { Component, input, output } from '@angular/core';

import type { Seat } from './same-minute-sound';
import { SEATS } from './same-minute-sound';
import type { TableText } from './same-minute-text';

/**
 * The table by candlelight, seen from your chair. It shows where the voices are. While you listen it
 * stays the same whoever speaks, so it never points to a voice. Afterwards the people can be chosen.
 */
@Component({
  selector: 'app-same-minute-table',
  styles: `
    svg { display: block; width: 100%; height: 100%; }
    .flame { transform-box: fill-box; transform-origin: 50% 100%; animation: flicker 3.1s ease-in-out infinite; }
    @keyframes flicker { 0%, 100% { transform: scale(1, 1); } 30% { transform: scale(0.94, 1.06); } 55% { transform: scale(1.04, 0.95); } 80% { transform: scale(0.97, 1.03); } }
    .rain { animation: fall 1.4s linear infinite; }
    @keyframes fall { to { transform: translateY(80px); } }
    .lit { opacity: 0; transition: opacity 0.4s; }
    .person { outline: none; }
    .person[role] { cursor: pointer; }
    .person[role]:hover .lit { opacity: 0.45; }
    .person[aria-pressed='true'] .lit { opacity: 1; }
    .ring { fill: none; stroke: none; }
    .person:focus-visible .ring { stroke: #ffd9a0; stroke-width: 3; }
  `,
  template: `
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax meet" [attr.aria-hidden]="choosing() ? null : true">
      <defs>
        <radialGradient id="sm-glow"><stop offset="0" stop-color="#ffb45e" stop-opacity="0.5" /><stop offset="0.35" stop-color="#d9772b" stop-opacity="0.17" /><stop offset="1" stop-color="#d9772b" stop-opacity="0" /></radialGradient>
        <radialGradient id="sm-cloth" cx="0.5" cy="0.1" r="0.6"><stop offset="0" stop-color="#8a5a35" /><stop offset="0.45" stop-color="#3f281b" /><stop offset="1" stop-color="#120c09" /></radialGradient>
        <linearGradient id="sm-dim" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#4a2f20" /><stop offset="0.6" stop-color="#2a1c16" /><stop offset="1" stop-color="#1b1412" /></linearGradient>
        <linearGradient id="sm-lit" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#c98a55" /><stop offset="0.6" stop-color="#99633c" /><stop offset="1" stop-color="#5f3f2b" /></linearGradient>
        <linearGradient id="sm-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2735" /><stop offset="1" stop-color="#121a24" /></linearGradient>
        <clipPath id="sm-pane"><rect x="600" y="70" width="400" height="330" rx="4" /></clipPath>
        <filter id="sm-soft"><feGaussianBlur stdDeviation="2.5" /></filter>
      </defs>

      <!-- The window with the rain you hear. -->
      <g filter="url(#sm-soft)">
        <rect x="600" y="70" width="400" height="330" rx="4" fill="url(#sm-night)" />
        <g clip-path="url(#sm-pane)"><g class="rain" stroke="#5d7690" stroke-width="2" opacity="0.5">@for (d of drops; track $index) {<line [attr.x1]="d[0]" [attr.y1]="d[1]" [attr.x2]="d[0] - 3" [attr.y2]="d[1] + 22" />}</g></g>
        <path d="M800 70V400M600 235H1000" stroke="#0f0b0a" stroke-width="12" />
      </g>

      @for (p of people; track p.id) {
        <g class="person" [attr.transform]="p.at" [attr.role]="choosing() ? 'button' : null" [attr.tabindex]="choosing() ? 0 : null"
          [attr.aria-pressed]="choosing() ? near() === p.id : null" [attr.aria-label]="choosing() ? t().seats[p.id] : null"
          (click)="choose(p.id)" (keydown.enter)="choose(p.id)" (keydown.space)="$event.preventDefault(); choose(p.id)" [attr.data-seat]="p.id">
          <rect x="-150" y="-170" width="300" height="460" fill="transparent" />
          <g filter="url(#sm-soft)"><path [attr.d]="p.shape" fill="url(#sm-dim)" /><path class="lit" [attr.d]="p.shape" fill="url(#sm-lit)" /></g>
          <rect class="ring" x="-140" y="-160" width="280" height="330" rx="16" />
        </g>
      }

      <ellipse cx="800" cy="900" rx="1050" ry="300" fill="url(#sm-cloth)" />
      <!-- A plate and a glass for each of them, and yours in front. -->
      @for (s of settings; track $index) {
        <g [attr.transform]="s"><ellipse rx="62" ry="17" fill="#c9a582" opacity="0.5" /><ellipse rx="40" ry="10" fill="#6e4a33" opacity="0.6" /><path d="M78 -44h22l-3 44h-16z" fill="#ffdcae" opacity="0.22" /></g>
      }
      <!-- The cake you brought. -->
      <g transform="translate(985 712)"><ellipse cy="26" rx="92" ry="20" fill="#b89472" opacity="0.6" /><path d="M-70 -14v32a70 16 0 0 0 140 0v-32z" fill="#7a4622" /><ellipse cy="-14" rx="70" ry="16" fill="#b8763c" /><path d="M0 -14L70 -16L46 -3Z" fill="#4e2c17" /></g>
      <g transform="translate(800 700)"><rect x="-13" y="-70" width="26" height="78" rx="4" fill="#e6c9a0" opacity="0.85" /><path class="flame" d="M0 -118c11 18 13 26 13 33a13 13 0 0 1-26 0c0-7 2-15 13-33z" fill="#ffe2a6" /></g>
      <ellipse cx="800" cy="620" rx="760" ry="480" fill="url(#sm-glow)" pointer-events="none" />
    </svg>
  `,
})
export class SameMinuteTable {
  readonly t = input.required<TableText>();
  readonly choosing = input(false);
  readonly near = input<Seat | null>(null);
  readonly chosen = output<Seat>();

  protected readonly drops = Array.from({ length: 60 }, (_, i) => [605 + ((i * 137) % 392), ((i * 211) % 480) - 60]);
  /** Farther from you, smaller and higher. The two at the ends sit nearest. */
  protected readonly people = SEATS.map(({ id }, i) => ({
    id,
    at: ['translate(170 500) scale(1.3)', 'translate(475 455) scale(1.02)', 'translate(800 430) scale(0.88)', 'translate(1125 455) scale(1.02)', 'translate(1430 500) scale(1.3)'][i],
    shape: SHAPES[i],
  }));
  protected readonly settings = ['translate(270 795) scale(1.15)', 'translate(500 700)', 'translate(690 655) scale(0.8)', 'translate(1150 690)', 'translate(1330 795) scale(1.15)', 'translate(770 850) scale(1.7)'];

  protected choose(seat: Seat): void {
    if (this.choosing()) this.chosen.emit(seat);
  }
}

const BODY = 'M-26 20C-26 48-34 56-64 66C-112 82-128 120-132 290H132C128 120 112 82 64 66C34 56 26 48 26 20Z';
/** Five people: long hair, short hair, hair up, short hair and broad, chin-length hair. */
const SHAPES = [
  `${BODY}M0 -112C-50 -112-62 -72-60 -30C-58 20-70 50-62 82C-40 92 40 92 62 82C70 50 58 20 60 -30C62 -72 50 -112 0 -112Z`,
  `${BODY}M0 -104C-42 -106-52 -72-50 -38C-48 6-26 34 0 34C26 34 48 6 50 -38C52 -72 42 -106 0 -104Z`,
  `${BODY}M0 -138C-20 -138-28 -122-22 -106C-46 -98-52 -68-49 -38C-46 6-26 34 0 34C26 34 46 6 49 -38C52 -68 46 -98 22 -106C28 -122 20 -138 0 -138Z`,
  'M-30 20C-30 46-40 54-76 64C-126 80-144 124-146 290H146C144 124 126 80 76 64C40 54 30 46 30 20ZM0 -100C-46 -102-54 -70-52 -34C-50 10-28 38 0 38C28 38 50 10 52 -34C54 -70 46 -102 0 -100Z',
  `${BODY}M0 -110C-52 -110-66 -70-64 -28C-63 0-66 20-60 34C-30 46 30 46 60 34C66 20 63 0 64 -28C66 -70 52 -110 0 -110Z`,
];
