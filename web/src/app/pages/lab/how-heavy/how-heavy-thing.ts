import { Component, input } from '@angular/core';

import type { ThingId } from './how-heavy-weight';

/**
 * One thing from the morning, standing on y = 0. Before it's picked up it's quiet. Once it is, it does
 * what it's for: the phone lights up, the kettle steams, the letter and the box open, the laces are tied.
 */
@Component({
  selector: '[appHeavyThing]',
  host: { '[class.awake]': 'awake()' },
  styles: `
    .on, .off { transition: opacity 0.7s; }
    .on { opacity: 0; }
    :host(.awake) .on { opacity: 1; }
    :host(.awake) .off { opacity: 0; }
    .steam { animation: steam 2.6s ease-in-out infinite; }
    .steam + .steam { animation-delay: -1.3s; }
    @keyframes steam { 0% { transform: translateY(10px); opacity: 0; } 40% { opacity: 0.75; } 100% { transform: translateY(-20px); opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .steam { animation: none; opacity: 0.6; } }
  `,
  template: `
    @switch (kind()) {
      @case ('phone') {
        <svg:rect x="-31" y="-118" width="62" height="118" rx="10" fill="#22262d" />
        <svg:rect x="-26" y="-111" width="52" height="104" rx="6" fill="#343b46" />
        <svg:path d="M-26 -52L26 -98V-105a6 6 0 0 0 -6 -6H-20a6 6 0 0 0 -6 6Z" fill="#47505d" class="off" />
        <svg:g class="on">
          <svg:rect x="-26" y="-111" width="52" height="104" rx="6" fill="#dfeaf0" />
          <svg:rect x="-20" y="-98" width="32" height="15" rx="6" fill="#8fb1c4" /><svg:rect x="-20" y="-78" width="24" height="15" rx="6" fill="#8fb1c4" />
          <svg:rect x="-8" y="-58" width="28" height="15" rx="6" fill="#5f8f76" /><svg:rect x="-20" y="-38" width="36" height="15" rx="6" fill="#8fb1c4" />
        </svg:g>
      }
      @case ('kettle') {
        <svg:path d="M-36 -66C-44 -112 44 -112 36 -66" fill="none" stroke="#3a2c26" stroke-width="8" stroke-linecap="round" />
        <svg:path d="M40 -44C58 -46 56 -70 70 -76L78 -69C68 -60 70 -30 42 -20Z" fill="#a34a34" />
        <svg:path d="M-34 -70H34C48 -56 54 -30 46 -8Q44 0 34 0H-34Q-44 0 -46 -8C-54 -30 -48 -56 -34 -70Z" fill="#bd5a40" />
        <svg:path d="M-34 -70H-14C-30 -52 -36 -24 -26 0H-34Q-44 0 -46 -8C-54 -30 -48 -56 -34 -70Z" fill="#d17a5d" />
        <svg:path d="M-30 -70Q0 -86 30 -70Z" fill="#a34a34" /><svg:circle cy="-82" r="6" fill="#3a2c26" />
        <svg:g class="on" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round">
          <svg:path class="steam" d="M78 -88C70 -98 88 -106 80 -118" /><svg:path class="steam" d="M90 -84C84 -94 100 -100 94 -112" />
        </svg:g>
      }
      @case ('letter') {
        <svg:g class="on"><svg:path d="M-46 -40V-108H46V-40Z" fill="#fffaf0" /><svg:path d="M-32 -94H32M-32 -82H32M-32 -70H8" stroke="#8c8577" stroke-width="4" stroke-linecap="round" /><svg:path d="M-58 -72L0 -106L58 -72Z" fill="#cdbb99" opacity="0.55" /></svg:g>
        <svg:path d="M-58 -72H58V-3Q58 0 55 0H-55Q-58 0 -58 -3Z" fill="#e9dcc0" />
        <svg:path d="M-58 -1L-8 -38M58 -1L8 -38" stroke="#bfae8c" stroke-width="3" />
        <svg:path class="off" d="M-58 -72H58L4 -30Q0 -27 -4 -30Z" fill="#d9c8a4" stroke="#bfae8c" stroke-width="2" />
        <svg:path class="on" d="M-58 -72L-4 -30Q0 -27 4 -30L58 -72" fill="none" stroke="#bfae8c" stroke-width="3" />
      }
      @case ('shoes') {
        @for (x of [-14, 14]; track x) {
          <svg:g [attr.transform]="'translate(' + x + ' ' + (x < 0 ? -7 : 0) + ')'" [attr.opacity]="x < 0 ? 0.85 : 1">
            <svg:path d="M-46 -10V-52Q-46 -60 -38 -58Q-26 -52 -12 -58L-4 -61C6 -40 22 -32 40 -28Q54 -24 54 -10Z" fill="#3f6470" />
            <svg:path d="M-46 -10V-52Q-46 -60 -38 -58L-32 -56V-10Z" fill="#335260" />
            <svg:path d="M-49 -13H55Q58 0 48 0H-42Q-51 0 -49 -13Z" fill="#f0e9db" />
            <svg:path d="M-3 -44L12 -52M7 -35L20 -44M18 -30L29 -38" stroke="#f0e9db" stroke-width="4" stroke-linecap="round" />
            <svg:path class="off" d="M-2 -46C-12 -34 -22 -26 -16 -14M-2 -46C4 -30 0 -20 6 -12" fill="none" stroke="#f0e9db" stroke-width="3" stroke-linecap="round" />
            <svg:path class="on" d="M-2 -47C-22 -62 -20 -38 -2 -47C-4 -70 16 -64 -2 -47" fill="none" stroke="#f0e9db" stroke-width="3.5" />
          </svg:g>
        }
      }
      @case ('own') {
        <svg:g class="on"><svg:path d="M-52 -78H52L40 -96H-40Z" fill="#5c4128" /><svg:path d="M-40 -96H40L52 -78H-52Z" fill="#ffd98f" opacity="0.8" /><svg:path d="M-52 -78L-84 -98L-70 -108L-40 -96ZM52 -78L84 -98L70 -108L40 -96Z" fill="#c99b67" /></svg:g>
        <svg:path class="off" d="M-52 -78L-42 -92H42L52 -78Z" fill="#cfa573" />
        <svg:rect x="-52" y="-78" width="104" height="78" rx="2" fill="#b78a57" />
        <svg:path d="M-52 -78H-30V0H-50Q-52 0 -52 -2Z" fill="#a67a4a" />
        <svg:path class="off" d="M-9 -92H9V-58H-9Z" fill="#e4cf9f" />
      }
    }
  `,
})
export class HowHeavyThing {
  readonly kind = input.required<ThingId>({ alias: 'appHeavyThing' });
  readonly awake = input(false);
}
