import type { Message } from './guide';

/** One way an answer went in a practice: the person's answer and what followed, until the next try or the end of the practice. */
export interface Try {
  /** The place of the answer in the conversation. */
  start: number;
  messages: Message[];
}

/** A line the other person said in a practice, and every answer the person has tried to it. */
export interface Moment {
  line: number;
  role: string;
  text: string;
  tries: Try[];
}

/**
 * A Conversation Guide (Lab only, 2026-12-26; docs/conversation-guide-next-step.md): the moments in a
 * practice that the person can go back to, read from the conversation itself. Nothing is stored for it,
 * and nothing is judged.
 */
export function momentsIn(all: readonly Message[]): Moment[] {
  const moments: Moment[] = [];
  all.forEach((m, i) => {
    if (m.who !== 'person') return;
    // Without a mark, it's an answer only when it comes right after a line said in the practice.
    const line = m.again ?? (m.stopped ? -1 : i - 1);
    const said = all[line];
    if (said?.who !== 'guide' || !said.playing) return;
    const rest = all.slice(i + 1);
    const end = rest.findIndex((x) => x.again !== undefined || x.stopped || (x.who === 'guide' && !x.playing));
    const one: Try = { start: i, messages: [m, ...(end < 0 ? rest : rest.slice(0, end))] };
    const known = moments.find((x) => x.line === line);
    if (known) known.tries.push(one);
    else moments.push({ line, role: said.playing, text: said.text, tries: [one] });
  });
  return moments;
}

/**
 * Going back isn't offered once there was a sign of danger, or a message the service blocked, which may
 * have been about one: a practice then stays closed (docs/conversation-guide-behaviour.md, "Rehearsal").
 */
export const mayGoBack = (all: readonly Message[]): boolean => noDanger(all) && momentsIn(all).length > 0;

/** No sign of danger, and nothing blocked that may have been one. Exercises aren't offered otherwise either. */
export const noDanger = (all: readonly Message[]): boolean => !all.some((m) => m.support || m.danger || m.blocked);
