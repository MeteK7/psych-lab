// A Conversation Guide (Lab only): the relay's HTTP server, apart from its start-up checks (relay.mts).
// It answers only the given origins, keeps nothing and logs no text.
import { createServer } from 'node:http';
import type { Server } from 'node:http';
import type { Provider } from '../../src/app/pages/lab/interpret/provider';
import type { Instruction, Spend } from '../../src/app/pages/lab/guide/guide';
import { readRequest } from '../../src/app/pages/lab/guide/guide';
import type { Check } from '../../src/app/pages/lab/guide/guide-check';
import { checkedAnswer } from '../../src/app/pages/lab/guide/guide-check';

export interface RelayOptions {
  provider: Provider;
  instruction: Instruction;
  /** The second check: every reply passes through it. */
  check: Check;
  spend: Spend;
  /** The most requests it sends before it stops answering. */
  limit: number;
  madeUp: boolean;
  origins: readonly string[];
  today: () => string;
  log: (line: string) => void;
}

/** Far more than any conversation: a guard against a runaway request, not a limit on what a person writes. */
const MAX_BODY = 4_000_000;

export function relayServer(o: RelayOptions): Server {
  let sent = 0;
  let answered = 0;
  // One reply can take up to four requests, and each counts.
  const spend: Spend = {
    before: (r) => {
      if (sent >= o.limit) throw new Error('the relay’s limit was reached');
      const key = o.spend.before(r);
      sent++;
      return key;
    },
    after: o.spend.after,
  };
  return createServer((req, res) => {
    const origin = req.headers.origin ?? '';
    const allowed = o.origins.includes(origin);
    const reply = (status: number, body: unknown) => {
      res.writeHead(status, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
        ...(allowed ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' } : {}),
      });
      res.end(body === undefined ? undefined : JSON.stringify(body));
    };
    const none = (why: string) => ({ kind: 'none', why });
    if (!allowed) return reply(403, none('invalid'));
    if (req.method === 'OPTIONS') return reply(204, undefined);
    if (req.method === 'GET' && req.url === '/health') return reply(200, { ok: true, left: Math.max(0, o.limit - sent), madeUp: o.madeUp });
    if (req.method !== 'POST' || req.url !== '/ask') return reply(404, none('invalid'));

    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (c: Buffer) => {
      size += c.length;
      if (size <= MAX_BODY) chunks.push(c);
    });
    req.on('end', async () => {
      if (size > MAX_BODY) return reply(413, none('invalid'));
      let body: unknown;
      try {
        body = JSON.parse(Buffer.concat(chunks).toString('utf-8'));
      } catch {
        return reply(400, none('invalid'));
      }
      const { req: asked, problem } = readRequest(body);
      if (!asked) {
        o.log(`refused a request: ${problem}`);
        return reply(400, none('invalid'));
      }
      if (sent >= o.limit) return reply(200, none('limit'));
      const t0 = Date.now();
      const out = await checkedAnswer(asked, { provider: o.provider, instruction: o.instruction, check: o.check, spend, today: o.today() });
      // Counts only: no text, no support signal, and not that a message was blocked or a reply corrected, which would say something about it.
      o.log(`answer ${++answered}: ${out.shown.kind !== 'none' ? 'answered' : out.shown.why === 'refused' ? 'refused by the approval’s limits' : 'no reply'} in ${Date.now() - t0} ms`);
      reply(200, out.shown);
    });
  });
}
