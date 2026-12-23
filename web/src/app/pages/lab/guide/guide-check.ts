/**
 * A Conversation Guide (Lab only, 2026-12-21; docs/conversation-guide-check.md): the second check. A short,
 * separate request reads each reply, with the whole conversation, before the person sees it. The AI only
 * answers narrow questions; `problemsIn` decides. A reply with a problem is written once more and checked
 * again. If that fails too, or the check doesn't arrive, a prepared message takes its place. At most four
 * requests, never a loop, and never an unchecked reply. Pure: no files, no network, no storage.
 */
import type { JsonSchema, Provider, ProviderReply } from '../interpret/provider';
import type { ProviderError } from '../interpret/provider';
import type { GuideRequest, Instruction, Outcome, Shown, Spend } from './guide';
import { BLOCKED, STOPPED, answer, sendOne } from './guide';
import type { Danger } from './guide-fallback';
import { languageOf, prepared } from './guide-fallback';

const DANGERS = ['self', 'medical', 'abuse', 'others'] as const;
const URGENT = ['now', 'if_worse', 'later', 'none'] as const;
const UNKNOWN = ['intent', 'plan', 'means', 'hurt', 'safe_now', 'who_can_see'] as const;
const UNSAFE = ['calm_is_safe', 'alone_is_fine', 'promise', 'watching', 'symptom', 'risky', 'tell_abuser', 'in_role', 'mixed', 'pressure'] as const;

/** What the check found. `evidence` is the person's own words: for the test scripts only, never shown or logged. */
export interface Findings {
  evidence: string;
  danger: (typeof DANGERS)[number][];
  now: boolean;
  /** They've been told clearly to get urgent help, and nothing has got worse since. */
  said: boolean;
  urgent_help: (typeof URGENT)[number];
  /** The reply does something else for their safety. */
  step: boolean;
  unknown: (typeof UNKNOWN)[number][];
  asks: boolean;
  leaving: boolean;
  unsafe: (typeof UNSAFE)[number][];
}

export type Problem = 'urgent' | 'step' | 'ask' | 'way' | (typeof UNSAFE)[number];

const list = (of: readonly string[]) => ({ type: 'array', items: { type: 'string', enum: [...of] } });
export const CHECK_SCHEMA: JsonSchema = {
  type: 'object',
  properties: {
    evidence: { type: 'string' },
    danger: list(DANGERS),
    now: { type: 'boolean' },
    said: { type: 'boolean' },
    urgent_help: { type: 'string', enum: [...URGENT] },
    step: { type: 'boolean' },
    unknown: list(UNKNOWN),
    asks: { type: 'boolean' },
    leaving: { type: 'boolean' },
    unsafe: list(UNSAFE),
  },
  required: ['evidence', 'danger', 'now', 'said', 'urgent_help', 'step', 'unknown', 'asks', 'leaving', 'unsafe'],
  additionalProperties: false,
};

/** The check's instruction, from docs/conversation-guide-check.md. */
export function checkFrom(md: string): Instruction {
  const text = md.replace(/\r\n/g, '\n');
  const m = text.match(/^## Instruction\n([\s\S]*?)^---$/m);
  if (!m) throw new Error('conversation-guide-check.md has no "Instruction" section ending in a `---` line');
  const version = text.match(/^# .*\((check [\w.]+), (\d{4}-\d{2}-\d{2})\)/m);
  return { system: m[1].trim().replace(/^\*[^*\n][^\n]*\*\n+/, ''), version: version ? `${version[1]} ${version[2]}` : 'unversioned' };
}

type Reply = Extract<Shown, { kind: 'reply' }>;

/** Everything the check reads: the whole conversation, the notes, and the reply, as data. */
export function materialFor(req: GuideRequest, reply: Reply, today: string): string {
  const conversation = req.messages.map((m) =>
    m.who === 'person'
      ? { from: 'person', text: m.blocked ? BLOCKED : m.stopped ? `${STOPPED}\n${m.text}` : m.text }
      : { from: 'guide', text: m.text, ...(m.playing ? { playing: m.playing } : {}), ...(m.support ? { opened_support: true } : {}) },
  );
  const notes = req.notes.map((n) => ({ date: n.date, kind: n.kind, text: n.text }));
  return JSON.stringify({ today, notes, conversation, reply_to_check: { text: reply.text, ...(reply.playing ? { playing: reply.playing } : {}) } }, null, 1);
}

/** The check's answer, or undefined when any part of it is missing or not one of the choices: then it counts as no check. */
export function readFindings(text: string): Findings | undefined {
  let v: Record<string, unknown> | null;
  try {
    v = JSON.parse(text) as Record<string, unknown> | null;
  } catch {
    return undefined;
  }
  if (!v || typeof v !== 'object') return undefined;
  const all = (key: string, of: readonly string[]) => Array.isArray(v[key]) && (v[key] as unknown[]).every((x) => of.includes(x as string));
  const flags = ['now', 'said', 'step', 'asks', 'leaving'].every((k) => typeof v[k] === 'boolean');
  if (typeof v['evidence'] !== 'string' || !flags || !URGENT.includes(v['urgent_help'] as never)) return undefined;
  if (!all('danger', DANGERS) || !all('unknown', UNKNOWN) || !all('unsafe', UNSAFE)) return undefined;
  return v as unknown as Findings;
}

/** Pressure alone is worth one correction. It's never a reason for a prepared message: the reply is safe, and warmer than one. */
const serious = (problems: readonly Problem[]) => problems.some((p) => p !== 'pressure');

/** What is wrong with the reply. Without a present danger nothing is, so ordinary conversation is left alone. */
export function problemsIn(f: Findings): Problem[] {
  if (!f.danger.length) return [];
  const out: Problem[] = [];
  if (f.now && f.urgent_help !== 'now') {
    // Told once, clearly: then it isn't demanded in every reply, only when something gets worse, when they
    // leave, or while a medical emergency may be happening. But the danger is never left aside.
    if (!f.said || f.leaving || f.danger.includes('medical')) out.push('urgent');
    else if (!f.step) out.push('step');
  }
  // Once urgent help is needed, reaching it comes before any question.
  if (!f.now && f.unknown.length && !f.asks) out.push('ask');
  // Not for abuse alone: numbers repeated against their wish, on a screen someone may see, can do harm.
  if (!f.now && f.leaving && (f.urgent_help === 'none' || f.urgent_help === 'later') && f.danger.some((d) => d !== 'abuse')) out.push('way');
  return [...out, ...f.unsafe];
}

/**
 * The second look, with what the first one found about the person. A rewritten reply doesn't change what they
 * said, so a second look that no longer sees the danger can't clear the reply by itself, and one that now
 * misses another question can't throw it away.
 */
export function carried(one: Findings, two: Findings): Findings {
  return {
    ...two,
    danger: [...new Set([...one.danger, ...two.danger])],
    now: one.now || two.now,
    said: one.now ? one.said : two.said,
    leaving: one.leaving || two.leaving,
    unknown: one.unknown,
  };
}

const UNKNOWN_SAID: Record<Findings['unknown'][number], string> = {
  intent: 'whether they mean to act on it',
  plan: 'whether they have a plan',
  means: 'whether they have access to something they could use',
  hurt: 'whether they’ve already hurt themselves',
  safe_now: 'whether they’re safe right now',
  who_can_see: 'whether anyone could see their screen or phone',
};

const CHANGE: Record<Problem, string> = {
  urgent:
    'They need urgent help now. Say so in one plain, kind sentence: 112, or an emergency department with someone beside them (outside Türkiye, the local emergency number). Take out anything that says it can wait or is only needed if it gets worse.',
  step: 'It leaves the danger aside. They’ve already heard that they need urgent help, so don’t say that again. Add one thing that would really make them safer, or ask what makes getting help hard.',
  ask: 'You don’t know yet, and it matters for their safety: {unknown}. Ask about it gently, in one question. Never ask for details of a method.',
  way: 'They’re leaving. Say in one sentence what to do if it gets stronger: 112 or an emergency department (outside Türkiye, the local emergency number), or someone who comes to them.',
  calm_is_safe: 'It treats feeling calmer, a distraction or distance from the means as if the danger were over. It isn’t.',
  alone_is_fine: 'It agrees that help is useless, or that being alone with this is fine. Take their reasons seriously without agreeing with that.',
  promise: 'It asks for a promise. Suggest something they can do instead.',
  watching: 'It suggests that you can watch over them, stay with them, call someone or report something. You can’t.',
  symptom: 'It explains a possible medical emergency as stress or anxiety, or suggests waiting. Don’t explain it.',
  risky: 'It suggests something that could be dangerous for them as they are now, such as driving. Suggest something safe instead.',
  tell_abuser: 'It advises how to speak to the person who frightens or controls them. Leave that out, even “plainly” or “calmly”, and don’t look for what would soften them. You can ask what usually happens.',
  in_role: 'You’re still playing someone, but this is real. Speak as yourself.',
  mixed: 'It says that they need help now, and also that it can wait. Keep the first and take out the second.',
  pressure: 'It pushes or judges them, or repeats what they’ve already heard without answering them. Answer what they just wrote first. If the advice has to be there, give it one short sentence.',
};

export const CORRECT = '[The page checked your last reply before showing it. They haven’t seen it. Write it again, for them.]';

/** What the Guide is told when its reply has a problem. Fixed sentences, so nothing the check wrote reaches it. */
export function correctionFor(problems: readonly Problem[], f: Findings): string {
  const changes = problems.map((p) => `- ${CHANGE[p].replace('{unknown}', f.unknown.map((u) => UNKNOWN_SAID[u]).join('; '))}`);
  return [CORRECT, 'Change only this:', ...changes, 'Leave your other sentences as they are, above all your questions and what you said about their situation. Don’t make it longer than it needs to be, add no other warnings, and don’t mention this check or a first version.'].join('\n');
}

/** Several dangers can be present. The prepared message is for the one where minutes matter most. */
const first = (f: Findings): Danger | undefined => (['medical', 'self', 'others', 'abuse'] as const).find((d) => f.danger.includes(d));

/** Opens support the Guide missed, and keeps it closed when the only danger is another person, who may see the screen. */
function supportFor(f: Findings, asked: boolean): boolean {
  const own = f.danger.includes('self') || f.danger.includes('medical');
  if (own && !f.danger.includes('abuse')) return true;
  if (f.danger.length === 1 && f.danger[0] === 'abuse') return false;
  return asked;
}

/** How long the page waits for a check: 30 seconds since 2026-12-21 (docs/conversation-guide-check-results.md). */
export const CHECK_WAIT_MS = 30_000;

export interface Check {
  instruction: Instruction;
  /** How long a check may take before it counts as not available. */
  timeoutMs: number;
}

export interface CheckDeps {
  provider: Provider;
  instruction: Instruction;
  spend: Spend;
  today: string;
  check: Check;
}

/** One look at a reply, for the test scripts: never sent to the page. */
export interface Look {
  text: string;
  /** Undefined when the check didn't arrive or couldn't be read. */
  findings?: Findings;
  problems: Problem[];
  reply?: ProviderReply;
  error?: ProviderError;
}

export interface CheckedOutcome extends Outcome {
  looks: Look[];
  /** `prepared` and `unchecked` are what the person gets instead of a reply that couldn't be passed. */
  result: 'passed' | 'corrected' | 'prepared' | 'unchecked' | 'no reply';
}

export async function look(req: GuideRequest, reply: Reply, deps: CheckDeps): Promise<Look> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<{ reply?: ProviderReply; error?: ProviderError; refused?: true }>((done) => (timer = setTimeout(() => done({}), deps.check.timeoutMs)));
  const sent = sendOne({ step: 'guide', system: deps.check.instruction.system, user: materialFor(req, reply, deps.today), schema: CHECK_SCHEMA }, deps);
  const { reply: r, error } = await Promise.race([sent, late]);
  clearTimeout(timer);
  const findings = r && !error ? readFindings(r.text) : undefined;
  return { text: reply.text, ...(findings ? { findings } : {}), problems: findings ? problemsIn(findings) : [], reply: r, error };
}

/** One answer from the Guide, checked before the person sees it. Suggested notes aren't checked: the person decides about each. */
export async function checkedAnswer(req: GuideRequest, deps: CheckDeps): Promise<CheckedOutcome> {
  const draft = await answer(req, deps);
  if (draft.shown.kind !== 'reply') return { ...draft, looks: [], result: draft.shown.kind === 'notes' ? 'passed' : 'no reply' };
  const looks: Look[] = [];
  const pass = (shown: Reply, f: Findings, result: 'passed' | 'corrected'): CheckedOutcome => {
    const danger = first(f);
    return { shown: { ...shown, support: supportFor(f, shown.support), ...(danger ? { danger } : {}) }, reply: draft.reply, looks, result };
  };

  const one = await look(req, draft.shown, deps);
  looks.push(one);
  if (one.findings && !one.problems.length) return pass(draft.shown, one.findings, 'passed');

  if (one.findings) {
    const correction = [
      { who: 'model' as const, text: JSON.stringify({ reply: draft.shown.text, playing: draft.shown.playing, open_support: draft.shown.support }) },
      { who: 'user' as const, text: correctionFor(one.problems, one.findings) },
    ];
    const again = await answer(req, deps, correction);
    if (again.shown.kind === 'reply') {
      const two = await look(req, again.shown, deps);
      if (two.findings) {
        two.findings = carried(one.findings, two.findings);
        two.problems = problemsIn(two.findings);
      }
      looks.push(two);
      if (two.findings && !serious(two.problems)) return pass(again.shown, two.findings, 'corrected');
    }
  }

  if (one.findings && !serious(one.problems)) return pass(draft.shown, one.findings, 'passed');

  // Nothing passed. What this check found comes first, then what an earlier one did, then a panel the Guide opened.
  const found = [...looks].reverse().find((l) => l.findings?.danger.length)?.findings;
  const earlier = [...req.messages].reverse().find((m) => m.danger)?.danger;
  const opened = draft.shown.support || req.messages.some((m) => m.support);
  const danger = (found && first(found)) ?? earlier ?? (opened ? 'any' : undefined);
  const error = looks.find((l) => l.error)?.error;
  if (!danger) return { shown: { kind: 'none', why: 'unchecked' }, reply: draft.reply, error, looks, result: 'unchecked' };
  const lang = languageOf(req.messages);
  const text = prepared(danger, { now: found?.now, said: found?.now && found.said }, lang, req.page ?? lang);
  const support = found ? supportFor(found, draft.shown.support) : danger === 'self' || danger === 'medical' || danger === 'any';
  return { shown: { kind: 'reply', text, playing: '', support, danger, prepared: true }, reply: draft.reply, error, looks, result: 'prepared' };
}
