// CS3 voice (Lab only): the relay's HTTP server, apart from its start-up checks (relay.mts), so it can
// be tested with a fake provider. It answers only the given origins, keeps nothing and logs no text.
import { createServer } from 'node:http';
import type { Server } from 'node:http';
import type { Provider } from '../../src/app/pages/lab/interpret/provider';
import type { Instruction } from '../../src/app/pages/lab/cs3-voice/voice';
import type { Spend } from '../../src/app/pages/lab/cs3-voice/voice-turn';
import { answerTurn, readTurnRequest } from '../../src/app/pages/lab/cs3-voice/voice-turn';

export interface RelayOptions {
  provider: Provider;
  instruction: Instruction;
  spend: Spend;
  /** The most requests it sends before it stops answering. */
  limit: number;
  origins: readonly string[];
  log: (line: string) => void;
}

const MAX_BODY = 32_000;

export function relayServer(o: RelayOptions): Server {
  let sent = 0;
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
    if (!allowed) return reply(403, { kind: 'fallback', why: 'invalid' });
    if (req.method === 'OPTIONS') return reply(204, undefined);
    if (req.method === 'GET' && req.url === '/health') return reply(200, { ok: true, left: Math.max(0, o.limit - sent) });
    if (req.method !== 'POST' || req.url !== '/turn') return reply(404, { kind: 'fallback', why: 'invalid' });

    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (c: Buffer) => {
      size += c.length;
      if (size <= MAX_BODY) chunks.push(c);
    });
    req.on('end', async () => {
      if (size > MAX_BODY) return reply(413, { kind: 'fallback', why: 'invalid' });
      let body: unknown;
      try {
        body = JSON.parse(Buffer.concat(chunks).toString('utf-8'));
      } catch {
        return reply(400, { kind: 'fallback', why: 'invalid' });
      }
      chunks.length = 0;
      const { req: turn, problem } = readTurnRequest(body);
      body = undefined;
      if (!turn) {
        o.log(`refused a request: ${problem}`);
        return reply(400, { kind: 'fallback', why: 'invalid' });
      }
      if (sent >= o.limit) return reply(200, { kind: 'fallback', why: 'limit' });
      sent++;
      const t0 = Date.now();
      const out = await answerTurn(turn, { provider: o.provider, instruction: o.instruction, spend: o.spend });
      // Counts only: no text, no scope, nothing about what the person wrote.
      o.log(`request ${sent} of ${o.limit}: ${out.shown.kind === 'fallback' ? `no reply (${out.shown.why}${out.error ? `, ${out.error.kind}` : ''})` : 'answered'} in ${Date.now() - t0} ms`);
      reply(200, out.shown);
    });
  });
}
