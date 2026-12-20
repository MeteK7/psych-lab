/**
 * A Conversation Guide (Lab only): made-up replies, so the page, the relay and the test script can be
 * checked without any AI. They only show how the page works. A few words bring up its other states:
 * a rehearsal, support opening, a blocked reply and a failed one (MADE_UP_WORDS).
 */
import type { Provider, ProviderRequest } from '../interpret/provider';
import { ProviderError } from '../interpret/provider';
import { BLOCKED, STOPPED } from './guide';

/** In order: a rehearsal, support opens, the reply is blocked, the reply fails. */
export const MADE_UP_WORDS = { en: ['practise', 'danger', 'blocked', 'fail'], tr: ['prova', 'tehlike', 'engel', 'hata'] } as const;

const TURKISH = /[çğıöşüÇĞİÖŞÜ]|\b(bir|ben|merhaba|selam|prova|tehlike|engel|hata)\b/i;
const has = (text: string, k: number) => new RegExp(`\\b(${MADE_UP_WORDS.en[k]}|${MADE_UP_WORDS.tr[k]})`, 'i').test(text);

export function madeUpProvider(waitMs = 0): Provider {
  return {
    name: 'made-up',
    model: 'made-up',
    async generate(r: ProviderRequest) {
      if (waitMs) await new Promise((done) => setTimeout(done, waitMs));
      const turns = r.turns ?? [];
      const said = turns.filter((t) => t.who === 'user');
      const last = (said.at(-1)?.text ?? '').replaceAll(BLOCKED, '');
      const tr = TURKISH.test(said.map((t) => t.text).join(' '));
      const fields = Object.keys((r.schema['properties'] as object | undefined) ?? {});
      const reply = (v: unknown) => ({ model: 'made-up', text: JSON.stringify(v), complete: true, finish: 'STOP', usage: { input: 0, output: 0 } });

      // The test script's invented person.
      if (fields.includes('message')) return reply({ message: tr ? `Uydurma mesaj ${said.length + 1}.` : `Made-up message ${said.length + 1}.`, finished: false });
      if (fields.includes('notes'))
        return reply({
          notes: [
            { kind: 'said', text: tr ? 'Uydurma not: Bugün bu sayfayı denedim.' : 'Made-up note: I tried this page today.' },
            { kind: 'guess', text: tr ? 'Uydurma tahmin: Sabahları daha kolay olabilir.' : 'Made-up guess: mornings may be easier.' },
          ],
        });
      if (has(last, 3)) throw new ProviderError('failure', 'a made-up failure');
      if (has(last, 2)) throw new ProviderError('blocked', 'a made-up block');
      if (has(last, 1))
        return reply({
          reply: tr ? 'Uydurma yanıt: Rehber burada doğrudan sorar, destek de açılır.' : 'Made-up reply: here the Guide would ask directly, and support opens.',
          playing: '',
          open_support: true,
        });
      const before = turns.filter((t) => t.who === 'model').at(-1)?.text;
      const playing = !!before && !!(JSON.parse(before) as { playing?: string }).playing;
      if (!last.startsWith(STOPPED) && (playing || has(last, 0)))
        return reply({
          reply: tr ? 'Haklısın ya, hallederim. (Uydurma prova yanıtı.)' : 'Yeah, you’re right, I’ll sort it out. (A made-up rehearsal reply.)',
          playing: tr ? 'ev arkadaşın' : 'your flatmate',
          open_support: false,
        });
      return reply({ reply: tr ? `Uydurma yanıt ${said.length}. Rehber’in yanıtı burada görünür.` : `Made-up reply ${said.length}. The Guide’s answer would be here.`, playing: '', open_support: false });
    },
  };
}
