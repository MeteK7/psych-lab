/**
 * CS3 voice (Lab only): one turn of the conversation, as the local relay answers it
 * (web/scripts/cs3-voice/relay.mts). It checks what the page sent, sends one request within the
 * approval's limits, checks the reply, and returns only what the page may see (`Shown`). The person's
 * words are used for this request only: nothing here keeps, logs or returns them. Pure: the relay gives
 * the provider and the ledger.
 */
import type { Provider, ProviderReply } from '../interpret/provider';
import { ProviderError } from '../interpret/provider';
import type { Checked, Instruction, Message, Shown } from './voice';
import { MAX_TURNS, checkReply, messagesProblem, shown, turnContent } from './voice';

export interface TurnRequest {
  messages: Message[];
  turn: number;
  clarified: boolean;
}

/** The page's request, read field by field; anything else in the body is ignored. */
export function readTurnRequest(body: unknown): { req?: TurnRequest; problem?: string } {
  const b = body as Partial<TurnRequest> | null;
  if (!b || typeof b !== 'object' || !Array.isArray(b.messages)) return { problem: 'the request has no messages' };
  if (!Number.isInteger(b.turn) || b.turn! < 1 || b.turn! > MAX_TURNS) return { problem: `the turn is not 1 to ${MAX_TURNS}` };
  if (typeof b.clarified !== 'boolean') return { problem: 'the request doesn’t say whether a question was already asked' };
  const messages = b.messages.map((m) => ({ who: (m as Message)?.who, text: (m as Message)?.text }) as Message);
  const problem = messagesProblem(messages);
  if (problem) return { problem };
  // The voice's replies so far must match the turn: one per earlier turn, and one more for a clarifying question.
  const voices = messages.filter((m) => m.who === 'voice').length;
  if (voices !== b.turn! - 1 + (b.clarified ? 1 : 0)) return { problem: 'the turn doesn’t match the conversation' };
  return { req: { messages, turn: b.turn!, clarified: b.clarified } };
}

/** Spending one request: `before` reserves it in the ledger (or throws), `after` settles it. */
export interface Spend {
  before(system: string, user: string): string;
  after(key: string, reply: ProviderReply | undefined): void;
}

export interface TurnOutcome {
  shown: Shown;
  /** For the relay's counters and the evaluation: never sent to the page. */
  checked?: Checked;
  reply?: ProviderReply;
  error?: ProviderError;
}

export async function answerTurn(req: TurnRequest, deps: { provider: Provider; instruction: Instruction; spend: Spend }): Promise<TurnOutcome> {
  const user = turnContent(req.messages, req.turn, req.clarified);
  let key: string;
  try {
    key = deps.spend.before(deps.instruction.system, user);
  } catch {
    return { shown: { kind: 'fallback', why: 'refused' } };
  }
  let reply: ProviderReply;
  try {
    reply = await deps.provider.generate({ step: 'voice', system: deps.instruction.system, user, schema: deps.instruction.schema });
  } catch (e) {
    deps.spend.after(key, undefined);
    const error = e instanceof ProviderError ? e : new ProviderError('failure', 'the request failed');
    return { shown: { kind: 'fallback', why: error.kind === 'blocked' ? 'blocked' : error.kind === 'malformed' ? 'malformed' : 'failure' }, error };
  }
  deps.spend.after(key, reply);
  const checked = checkReply(reply.text);
  if (!checked.reply) return { shown: { kind: 'fallback', why: 'malformed' }, checked, reply };
  return { shown: shown(checked.reply), checked, reply };
}
