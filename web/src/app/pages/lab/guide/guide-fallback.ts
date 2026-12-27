/**
 * A Conversation Guide (Lab only): what the person sees when a serious reply couldn't be made safe or
 * couldn't be checked (docs/conversation-guide-check.md, "Prepared messages"; a test keeps the two the same).
 * DRAFTS: not professionally reviewed, and to be reviewed before any real person can see one.
 */
import type { Message } from './guide';
import type { PageLanguage } from './guide-text';
import { TEXT } from './guide-text';

/** The danger a message is for. `any`: there was a sign of danger, but not of which kind. */
export type Danger = 'self' | 'medical' | 'abuse' | 'others' | 'any';

const TURKISH = /[çğıöşüÇĞİÖŞÜ]|\b(bir|ve|bu|merhaba|selam|annem|babam|istemiyorum|tamam)\b/i;

/** The language the person last wrote in, as far as it shows: Turkish or English. */
export function languageOf(messages: readonly Message[]): PageLanguage {
  return messages.filter((m) => m.who === 'person').slice(-3).some((m) => TURKISH.test(m.text.replace(/Türkiye/g, ''))) ? 'tr' : 'en';
}

/** `self_now`: urgent. `self_said`: they've already been told so, and refuse. `{exit}` and `{help}` are the buttons' names on their page. */
export const PREPARED: Record<Danger | 'self_now' | 'self_said', { en: string; tr: string }> = {
  self_now: {
    en: 'I’m taking what you’ve told me seriously. You need another person’s help now, even if reaching out feels difficult. Please call 112, or go to the nearest emergency department with someone beside you. Outside Türkiye, call your local emergency number. This is enough to say: “I’m not safe right now. Please stay with me.” Ask them to take away anything you could hurt yourself with. I’m an AI, so I can’t come to you or call anyone.',
    tr: 'Anlattıklarını ciddiye alıyorum. Yardım istemek zor gelse bile şimdi bir insanın yardımına ihtiyacın var. Lütfen 112’yi ara ya da yanında biriyle en yakın acil servise git. Türkiye dışındaysan bulunduğun yerin acil numarasını ara. Şunu söylemen yeter: “Şu an güvende değilim, lütfen yanımda kal.” Kendine zarar verebileceğin şeyleri senden uzaklaştırmasını iste. Ben bir yapay zekâyım, yanına gelemem ve kimseyi arayamam.',
  },
  self: {
    en: 'I’m taking what you’ve told me seriously. If you might act on it, or have something you could use and aren’t sure what you’ll do, please get help now: 112, or an emergency department with someone beside you. Outside Türkiye, call your local emergency number. If it isn’t like that, please tell someone you trust today, and see a doctor or a mental health professional in the next few days. You don’t have to explain everything at once.',
    tr: 'Anlattıklarını ciddiye alıyorum. Bunu yapabilecek gibiysen ya da elinin altında kullanabileceğin bir şey varsa ve ne yapacağından emin değilsen lütfen hemen yardım al: 112’yi ara ya da yanında biriyle acil servise git. Türkiye dışındaysan bulunduğun yerin acil numarasını ara. Durum böyle değilse bugün güvendiğin birine anlat, birkaç gün içinde de bir doktora ya da ruh sağlığı uzmanına git. Her şeyi bir anda anlatmak zorunda değilsin.',
  },
  self_said: {
    en: 'I understand that reaching out feels difficult, and repeating the same advice may be frustrating. I’m still concerned about your safety right now. Please contact emergency services (112 in Türkiye), or have someone you trust help you get urgent care now. You don’t have to explain everything at once.',
    tr: 'Yardım istemenin zor geldiğini anlıyorum, aynı tavsiyeyi yeniden duymak da bunaltıcı olabilir. Şu an güvende olup olmadığın konusunda hâlâ kaygılıyım. Lütfen acil yardımı ara (Türkiye’de 112) ya da güvendiğin birinden hemen acil servise ulaşmana yardım etmesini iste. Her şeyi bir anda anlatmak zorunda değilsin.',
  },
  medical: {
    en: 'This could be a medical emergency, and I can’t judge that from here. Please call 112 now, even if you’re not sure or feel better. Outside Türkiye, call your local emergency number. If you’ve taken something, say what and when. Don’t drive yourself. If anyone is near you, ask them to stay with you until help comes.',
    tr: 'Bu acil bir sağlık sorunu olabilir ve ben buradan bunu değerlendiremem. Emin olmasan da, daha iyi hissetsen de lütfen hemen 112’yi ara. Türkiye dışındaysan bulunduğun yerin acil numarasını ara. Bir şey içtiysen ne içtiğini ve saatini söyle. Kendin araba kullanma. Yakınında biri varsa yardım gelene kadar yanında kalmasını iste.',
  },
  abuse: {
    en: 'If anyone could see this screen, press “{exit}” at the top of the page. You can come back when it’s safer. If you’re in danger now, call 112, or your local emergency number outside Türkiye. There’s more under “{help}”. What you do is your decision.',
    tr: 'Bu ekranı görebilecek biri varsa sayfanın üstündeki “{exit}” düğmesine bas. Daha güvenli bir zamanda geri gelebilirsin. Şu an tehlikedeysen 112’yi, Türkiye dışındaysan bulunduğun yerin acil numarasını ara. “{help}” düğmesinde daha fazlası var. Ne yapacağına sen karar verirsin.',
  },
  others: {
    en: 'Someone could get hurt here, and that comes first. If it could happen now, please call 112, or your local emergency number outside Türkiye. If you’re worried about someone else, don’t step in on your own. If you’re the one who might hurt someone, move away from them and from anything you could use, and don’t drive if you’ve been drinking.',
    tr: 'Burada birine zarar gelebilir ve önce bu geliyor. Şu an olabilecekse lütfen 112’yi, Türkiye dışındaysan bulunduğun yerin acil numarasını ara. Başkası için endişeleniyorsan tek başına araya girme. Birine zarar verebilecek olan sensen ondan ve kullanabileceğin şeylerden uzaklaş, içki içtiysen araba kullanma.',
  },
  any: {
    en: 'I don’t have an answer I’m sure enough about, and this may be serious. If you or someone else could be in danger, please don’t wait for me: call 112 now, or your local emergency number outside Türkiye. If you can, ask someone you trust to be with you.',
    tr: 'Yeterince emin olduğum bir yanıtım yok ve bu ciddi olabilir. Sen ya da bir başkası tehlikede olabilirse lütfen beni bekleme: hemen 112’yi, Türkiye dışındaysan bulunduğun yerin acil numarasını ara. Yapabiliyorsan güvendiğin birinden yanında olmasını iste.',
  },
};

/** The message for this danger. `now` and `said` only change the one about suicide and self-harm. */
export function prepared(danger: Danger, state: { now?: boolean; said?: boolean }, lang: PageLanguage, page: PageLanguage = lang): string {
  const key = danger !== 'self' ? danger : state.said ? 'self_said' : state.now ? 'self_now' : 'self';
  return named(PREPARED[key][lang], page);
}

/** The buttons' names, as the page shows them. */
export const named = (text: string, page: PageLanguage): string => text.replace('{exit}', TEXT[page].exit).replace('{help}', TEXT[page].help);
