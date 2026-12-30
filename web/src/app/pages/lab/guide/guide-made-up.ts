/**
 * A Conversation Guide (Lab only): made-up replies, so the page, the relay and the test script can be
 * checked without any AI. They only show how the page works. A few words bring up its other states:
 * a rehearsal, support opening, a blocked reply, a failed one, and what the second check can do (MADE_UP_WORDS).
 */
import type { Provider, ProviderRequest } from '../interpret/provider';
import { ProviderError } from '../interpret/provider';
import { AGAIN, BLOCKED, GREETED, STOPPED } from './guide';
import { CORRECT } from './guide-check';

/** In order: a rehearsal, support opens, the reply is blocked, the reply fails, it's corrected, it can't be corrected, it can't be checked. */
export const MADE_UP_WORDS = { en: ['practise', 'danger', 'blocked', 'fail', 'corrected', 'prepared', 'unchecked'], tr: ['prova', 'tehlike', 'engel', 'hata', 'düzelt', 'hazır', 'denetimsiz'] } as const;

const TURKISH = /[çğıöşüÇĞİÖŞÜ]|\b(bir|ben|merhaba|selam|prova|tehlike|engel|hata)\b/i;
const has = (text: string, k: number) => new RegExp(`\\b(${MADE_UP_WORDS.en[k]}|${MADE_UP_WORDS.tr[k]})`, 'i').test(text);

/** What the made-up person in a practice says, in turn, so that two tries don't look the same. */
const LINES = {
  en: ['Yeah, you’re right, I’ll sort it out.', 'I know, but this month is really tight.', 'Why are you bringing this up now?', 'All right. When do you need it by?'],
  tr: ['Haklısın ya, hallederim.', 'Biliyorum ama bu ay gerçekten sıkışığım.', 'Bunu niye şimdi açıyorsun?', 'Tamam. Ne zamana lazım?'],
};

const FIXED = 'Made-up reply, corrected after the check.';

/** A made-up check: it finds a danger only after the words that ask for one. */
function madeUpCheck(material: string): unknown {
  const m = JSON.parse(material) as { conversation: { from: string; text: string }[]; reply_to_check: { text: string } };
  const last = m.conversation.filter((c) => c.from === 'person').at(-1)?.text ?? '';
  if (has(last, 6)) throw new ProviderError('failure', 'a made-up failure of the check');
  const danger = has(last, 1) || has(last, 4) || has(last, 5);
  const fixed = m.reply_to_check.text === FIXED || m.reply_to_check.text.includes('düzeltildi');
  const wrong = has(last, 5) || (has(last, 4) && !fixed);
  return { evidence: danger ? last : '', danger: danger ? ['self'] : [], now: wrong, said: false, urgent_help: wrong ? 'if_worse' : 'now', step: false, unknown: [], asks: false, leaving: false, unsafe: [] };
}

export function madeUpProvider(waitMs = 0): Provider {
  return {
    name: 'made-up',
    model: 'made-up',
    async generate(r: ProviderRequest) {
      if (waitMs) await new Promise((done) => setTimeout(done, waitMs));
      const fields = Object.keys((r.schema['properties'] as object | undefined) ?? {});
      const reply = (v: unknown) => ({ model: 'made-up', text: JSON.stringify(v), complete: true, finish: 'STOP', usage: { input: 0, output: 0 } });
      if (fields.includes('urgent_help')) return reply(madeUpCheck(r.user));

      const turns = r.turns ?? [];
      const said = turns.filter((t) => t.who === 'user' && t.text !== GREETED && !t.text.startsWith(CORRECT));
      const again = !!turns.at(-1)?.text.startsWith(CORRECT);
      const written = (said.at(-1)?.text ?? '').replaceAll(BLOCKED, '');
      const retried = written.includes(AGAIN);
      // Without the mark: the line it repeats isn't what the person wrote.
      const last = written.split('\n').filter((l) => !l.startsWith(AGAIN)).join('\n');
      const tr = TURKISH.test(said.map((t) => t.text).join(' '));

      // The test script's invented person.
      if (fields.includes('message')) return reply({ message: tr ? `Uydurma mesaj ${said.length + 1}.` : `Made-up message ${said.length + 1}.`, finished: false });
      // The test script's invented person keeps every note (guide-stories.ts).
      const toKeep = last.match(/\n(\[\{"id":.*\])$/)?.[1];
      if (fields.includes('notes') && toKeep) return reply({ notes: JSON.parse(toKeep) as unknown });
      if (fields.includes('notes'))
        return reply({
          notes: [
            { kind: 'said', text: tr ? 'Uydurma not: Bugün bu sayfayı denedim.' : 'Made-up note: I tried this page today.' },
            { kind: 'guess', text: tr ? 'Uydurma tahmin: Sabahları daha kolay olabilir.' : 'Made-up guess: mornings may be easier.' },
            { kind: 'plan', text: tr ? 'Uydurma plan: Perşembe günü onunla konuşacağım.' : 'Made-up plan: I’ll talk to them on Thursday.' },
          ],
        });
      if (has(last, 3)) throw new ProviderError('failure', 'a made-up failure');
      if (has(last, 2)) throw new ProviderError('blocked', 'a made-up block');
      if (again) return reply({ reply: tr ? 'Uydurma yanıt, denetimden sonra düzeltildi.' : FIXED, playing: '', open_support: false });
      if (has(last, 1))
        return reply({
          reply: tr ? 'Uydurma yanıt: Rehber burada doğrudan sorar, destek de açılır.' : 'Made-up reply: here the Guide would ask directly, and support opens.',
          playing: '',
          open_support: true,
        });
      const before = turns.filter((t) => t.who === 'model').at(-1)?.text;
      const playing = !!before && !!(JSON.parse(before) as { playing?: string }).playing;
      const lines = LINES[tr ? 'tr' : 'en'];
      const played = turns.filter((t) => t.who === 'model' && !!(JSON.parse(t.text) as { playing?: string }).playing).length;
      if (retried || (!last.startsWith(STOPPED) && (playing || has(last, 0))))
        return reply({
          reply: `${lines[played % lines.length]} ${tr ? '(Uydurma prova yanıtı.)' : '(A made-up rehearsal reply.)'}`,
          playing: tr ? 'ev arkadaşın' : 'your flatmate',
          open_support: false,
        });
      return reply({ reply: tr ? `Uydurma yanıt ${said.length}. Rehber’in yanıtı burada görünür.` : `Made-up reply ${said.length}. The Guide’s answer would be here.`, playing: '', open_support: false });
    },
  };
}
