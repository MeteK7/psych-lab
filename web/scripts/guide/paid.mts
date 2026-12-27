// A Conversation Guide (Lab only): what the relay and the test script both check before they may send a
// paid request, and how each request is spent under its approval (docs/paid-requests/).
import { projectBudget, readApprovals } from '../../tools/paid/ledger-files';
import { textCost } from '../../tools/paid/ledger';
import type { Provider } from '../../src/app/pages/lab/interpret/provider';
import { ProviderError } from '../../src/app/pages/lab/interpret/provider';
import type { Spend } from '../../src/app/pages/lab/guide/guide';
import { THINKING } from '../../src/app/pages/lab/interpret/providers/gemini';
import { makeProvider } from '../interpret/providers/gemini.mts';

export const option = (name: string): string | undefined => {
  const k = process.argv.indexOf(`--${name}`);
  return k > 0 ? process.argv[k + 1] : undefined;
};
export const flag = (name: string): boolean => process.argv.includes(`--${name}`);
export function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

export interface Source {
  provider: Provider;
  spend: Spend;
  secrets: string[];
  model: string;
  approval: string;
}

/** The provider and its spending, or an exit before anything is sent. */
export function paid(tool: string, run: string, timeoutMs: number): Source {
  const model = option('model') ?? fail('--model is required, for example --model gemini-3.8-flash. Nothing was sent.');
  const id = option('approval') ?? fail('--approval names the approval the requests are spent under (docs/paid-requests/approvals.json). Nothing was sent.');
  const approval = readApprovals().find((a) => a.id === id) ?? fail(`There is no approval '${id}' in docs/paid-requests/approvals.json. Nothing was sent.`);
  const p = approval.prices?.[model];
  if (approval.status !== 'open' || !approval.models.includes(model) || p?.inPerM === undefined || p.outPerM === undefined)
    return fail(`The approval '${id}' is closed, doesn't cover ${model}, or has no checked price for it. Nothing was sent.`);
  const [inPerM, outPerM] = [p.inPerM, p.outPerM];
  if (!flag('logging-off-confirmed')) fail('Check in AI Studio that logging is off for this project (docs/cs3-voice/gemini-terms.md), then start again with --logging-off-confirmed. Nothing was sent.');
  const thinking = THINKING.find((t) => t === option('thinking'));
  if (option('thinking') && !thinking) fail(`--thinking is ${THINKING.join(', ')}. Nothing was sent.`);
  let made: ReturnType<typeof makeProvider>;
  try {
    made = makeProvider(model, process.env, timeoutMs, thinking);
  } catch (e) {
    return fail(e instanceof ProviderError ? `${e.kind}: ${e.message}` : 'The provider could not be set up. Nothing was sent.');
  }
  const budget = projectBudget(id, tool, run);
  return {
    ...made,
    model,
    approval: id,
    spend: {
      // Estimated before each request: about 3 characters a token, and up to 6,000 tokens of reply and thinking.
      before: (r) => {
        const chars = r.system.length + r.user.length + (r.turns ?? []).reduce((n, t) => n + t.text.length, 0);
        return budget.before(model, Math.round((((chars / 3) * inPerM + 6000 * outPerM) / 1e6) * 1e5) / 1e5);
      },
      after: (key, r) => budget.after(key, model, r ? textCost(approval, model, r.usage) : undefined, !r),
    },
  };
}
