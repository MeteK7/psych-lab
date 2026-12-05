// Paid requests, held to what was approved (2026-12-01). After Run B was run twice (54 requests for an
// approval of 27), a request file alone isn't a limit: an approval is. Every paid request names the
// approval it is spent under, and every request is written to one ledger before it is sent and again
// when it is answered, whichever tool sends it and however many times a tool is started. A request
// that would take an approval past its requests or its spending is refused before it is sent.
//
// Two files, kept with the project (docs/paid-requests/), so the limits hold across runs, sessions and
// machines:
// - approvals.json: what the project owner approved, in their words, with its limits. A person adds
//   an entry when they approve; a tool only reads it.
// - ledger.jsonl: every request, appended, never rewritten. A request is counted when it is reserved
//   (before it is sent), at its estimate, until its answer says what it cost.
//
// Pure: the callers read and append the files (ledger-files.ts).

export interface Approval {
  /** Lower-case words joined by hyphens. Named in a request file or a run's options. */
  id: string;
  /** When it was given (YYYY-MM-DD). */
  date: string;
  approvedBy: string;
  /** What it covers, in a line. */
  purpose: string;
  /** The project owner's words, quoted. */
  words: string;
  /** The models it allows. */
  models: readonly string[];
  /** The most requests it allows, in all, across every run. */
  maxRequests: number;
  /** The most it may spend, in USD, in all, across every run. */
  ceilingUsd: number;
  /** Open: requests may be spent under it. Closed: none may. */
  status: 'open' | 'closed';
  /** The last day (YYYY-MM-DD, UTC) it may be spent on: its prices hold until then. None: no end date. */
  until?: string;
  /** Prices it was approved on, per million tokens (text) or per image, as checked on the pricing page. */
  prices?: Readonly<Record<string, { inPerM?: number; outPerM?: number; perImage?: number; checked: string }>>;
  note?: string;
}

export interface LedgerLine {
  approval: string;
  at: string;
  /** The tool that sent it, and the run (request file or round) it belonged to. */
  tool: string;
  run: string;
  model: string;
  /** reserve: written before the request is sent. settle: its answer, with what it cost. fail: it failed. */
  event: 'reserve' | 'settle' | 'fail';
  /** The request's own key within the ledger: `${run}#${n}` with a start time, unique. */
  key: string;
  estimateUsd?: number;
  costUsd?: number;
  note?: string;
  /** Written afterwards from a tool's own log, for a request made before the ledger existed. */
  backfilled?: boolean;
}

/** The ledger's lines, read leniently: a line that isn't JSON is reported, not silently skipped. */
export function parseLedger(text: string): { lines: LedgerLine[]; problems: string[] } {
  const lines: LedgerLine[] = [];
  const problems: string[] = [];
  text.split('\n').forEach((l, k) => {
    if (!l.trim()) return;
    try {
      lines.push(JSON.parse(l) as LedgerLine);
    } catch {
      problems.push(`ledger line ${k + 1} isn't JSON`);
    }
  });
  return { lines, problems };
}

/**
 * What an approval has used: every reserved request, each at its settled cost, or at its estimate when
 * it has none (a failed or unanswered request may still have been billed).
 */
export function usageOf(approval: string, lines: readonly LedgerLine[]): { requests: number; spentUsd: number } {
  const mine = lines.filter((l) => l.approval === approval);
  const settled = new Map(mine.filter((l) => l.event === 'settle').map((l) => [l.key, l.costUsd ?? l.estimateUsd ?? 0]));
  const reserved = mine.filter((l) => l.event === 'reserve');
  const spent = reserved.reduce((s, l) => s + (settled.get(l.key) ?? l.estimateUsd ?? 0), 0);
  return { requests: reserved.length, spentUsd: Math.round(spent * 1e5) / 1e5 };
}

/** Why a request may not be sent under an approval, or undefined when it may. */
export function refusal(approvals: readonly Approval[], approvalId: string | undefined, model: string, estimateUsd: number, lines: readonly LedgerLine[], today = new Date().toISOString().slice(0, 10)): string | undefined {
  if (!approvalId) return 'no approval is named: a paid request is sent only under an approval the project owner gave (docs/paid-requests/approvals.json)';
  const a = approvals.find((x) => x.id === approvalId);
  if (!a) return `there is no approval '${approvalId}' in docs/paid-requests/approvals.json`;
  if (a.status !== 'open') return `the approval '${a.id}' is closed`;
  if (a.until && today > a.until) return `the approval '${a.id}' ran to ${a.until}: its prices may no longer hold`;
  if (!a.models.includes(model)) return `the approval '${a.id}' doesn't cover the model '${model}' (it covers ${a.models.join(', ')})`;
  if (!(estimateUsd >= 0)) return 'the request has no cost estimate';
  const used = usageOf(a.id, lines);
  if (used.requests + 1 > a.maxRequests) return `the approval '${a.id}' allows ${a.maxRequests} request(s) in all, and ${used.requests} have been sent under it`;
  if (used.spentUsd + estimateUsd > a.ceilingUsd) return `the approval '${a.id}' allows $${a.ceilingUsd} in all; $${used.spentUsd} is spent and this request is estimated at $${estimateUsd}`;
  return undefined;
}

export class BudgetRefused extends Error {
  override readonly name = 'BudgetRefused';
}

/**
 * One run's spending under an approval. `before` refuses (throws) or reserves the request in the
 * ledger, and returns its key; `after` settles it with what its answer says it cost, or marks it
 * failed. The ledger is read again before every request, so two runs at once, or one after another,
 * share the same limits.
 */
export class Budget {
  private n = 0;
  private readonly started = new Date().toISOString();
  // Written out (no parameter properties), so Node can run it with its types stripped.
  private readonly approvals: () => readonly Approval[];
  private readonly ledger: () => readonly LedgerLine[];
  private readonly append: (line: LedgerLine) => void;
  readonly approval: string | undefined;
  readonly tool: string;
  readonly run: string;
  constructor(approvals: () => readonly Approval[], ledger: () => readonly LedgerLine[], append: (line: LedgerLine) => void, approval: string | undefined, tool: string, run: string) {
    this.approvals = approvals;
    this.ledger = ledger;
    this.append = append;
    this.approval = approval;
    this.tool = tool;
    this.run = run;
  }

  before(model: string, estimateUsd: number): string {
    const why = refusal(this.approvals(), this.approval, model, estimateUsd, this.ledger());
    if (why) throw new BudgetRefused(`not sent: ${why}`);
    const key = `${this.run}#${++this.n}@${this.started}`;
    this.append({ approval: this.approval!, at: new Date().toISOString(), tool: this.tool, run: this.run, model, event: 'reserve', key, estimateUsd });
    return key;
  }

  after(key: string, model: string, costUsd: number | undefined, failed = false, note?: string): void {
    this.append({ approval: this.approval!, at: new Date().toISOString(), tool: this.tool, run: this.run, model, event: failed ? 'fail' : 'settle', key, ...(costUsd !== undefined ? { costUsd } : {}), ...(note ? { note } : {}) });
  }
}

/** A text model's cost from its reply's token counts, at the approval's prices; undefined without them. */
export function textCost(a: Approval | undefined, model: string, usage: Readonly<Record<string, number>> | undefined): number | undefined {
  const p = a?.prices?.[model];
  if (!p || p.inPerM === undefined || p.outPerM === undefined || !usage) return undefined;
  const input = usage['input'] ?? 0;
  // Output and thinking are billed at the output price; the reply's total, when larger, is the dearer reading.
  const out = Math.max((usage['output'] ?? 0) + (usage['thinking'] ?? 0), (usage['total'] ?? 0) - input);
  return Math.round(((input * p.inPerM + out * p.outPerM) / 1e6) * 1e5) / 1e5;
}
