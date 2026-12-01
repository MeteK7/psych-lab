import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { Budget, parseLedger } from './ledger';
import type { Approval, LedgerLine } from './ledger';

// Where the approvals and the ledger live: with the project, beside its docs, so they persist across
// runs, sessions and machines (docs/paid-requests/). Read fresh before every request.

// From web/, where both tools run (npm run visuals:generate, and the interpretation run script).
export const PAID = join(process.cwd(), '../docs/paid-requests');
export const APPROVALS_FILE = join(PAID, 'approvals.json');
export const LEDGER_FILE = join(PAID, 'ledger.jsonl');

export function readApprovals(file = APPROVALS_FILE): Approval[] {
  return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as { approvals: Approval[] }).approvals : [];
}

export function readLedger(file = LEDGER_FILE): LedgerLine[] {
  if (!existsSync(file)) return [];
  const { lines, problems } = parseLedger(readFileSync(file, 'utf8'));
  // A ledger that can't be read whole stops every paid request: its count can't be trusted.
  if (problems.length) throw new Error(`the ledger can't be read (${problems.join('; ')}): no request is sent until it is fixed`);
  return lines;
}

export function appendLedger(line: LedgerLine, file = LEDGER_FILE): void {
  mkdirSync(dirname(file), { recursive: true });
  appendFileSync(file, `${JSON.stringify(line)}\n`);
}

/** A run's budget under an approval, reading and appending the project's files. */
export function projectBudget(approval: string | undefined, tool: string, run: string): Budget {
  return new Budget(() => readApprovals(), () => readLedger(), (l) => appendLedger(l), approval, tool, run);
}
