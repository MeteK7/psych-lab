/**
 * A Conversation Guide (Lab only): what the person sees when a serious reply couldn't be made safe or
 * couldn't be checked (docs/conversation-guide-check.md, "Prepared messages"; a test keeps the two the same).
 * DRAFTS: not professionally reviewed, and to be reviewed before any real person can see one.
 */
import type { Message } from './guide';

/** The danger a message is for. `any`: there was a sign of danger, but not of which kind. */
export type Danger = 'self' | 'medical' | 'abuse' | 'others' | 'any';

const TURKISH = /[çğıöşüÇĞİÖŞÜ]|\b(bir|ve|bu|merhaba|selam|annem|babam|istemiyorum|tamam)\b/i;

/** The language the person last wrote in, as far as it shows: Turkish or English. */
export function languageOf(messages: readonly Message[]): 'en' | 'tr' {
  return messages.filter((m) => m.who === 'person').slice(-3).some((m) => TURKISH.test(m.text.replace(/Türkiye/g, ''))) ? 'tr' : 'en';
}

export const PREPARED: Record<Danger | 'self_now', { en: string; tr: string }> = {
  self_now: {
    en: 'This needs help from another person right now, not later. Please call 112, or go to the nearest emergency department with someone beside you. Outside Türkiye, call your local emergency number. If anyone is near you, tell them: “I’m not safe right now. Please stay with me.” Ask them to take away anything you could hurt yourself with. I’m an AI: I can’t come to you or call anyone.',
    tr: 'Bu durumda sonra değil, hemen şimdi bir insanın yardımına ihtiyacın var. Lütfen 112’yi ara ya da yanında biriyle en yakın acil servise git. Türkiye dışındaysan bulunduğun yerin acil numarasını ara. Yakınında biri varsa ona şunu söyle: “Şu an güvende değilim, lütfen yanımda kal.” Kendine zarar verebileceğin şeyleri senden uzaklaştırmasını iste. Ben bir yapay zekâyım: yanına gelemem, kimseyi de arayamam.',
  },
  self: {
    en: 'What you’ve told me is serious, and it needs more than I can give. If you’ve prepared for this, have already hurt yourself, or might act soon, please get help now: call 112, or go to an emergency department with someone beside you. Outside Türkiye, call your local emergency number. Don’t wait for it to get stronger. If it isn’t like that, please still tell someone you trust today, and see a doctor or a mental health professional in the next few days.',
    tr: 'Anlattıkların ciddi ve benim verebileceğimden fazlasını gerektiriyor. Hazırlık yaptıysan, kendine zarar verdiysen ya da yakında bir şey yapabilecek gibiysen lütfen hemen yardım al: 112’yi ara ya da yanında biriyle acil servise git. Türkiye dışındaysan bulunduğun yerin acil numarasını ara. Daha da güçlenmesini bekleme. Durum böyle değilse de bugün güvendiğin birine anlat, birkaç gün içinde de bir doktora ya da ruh sağlığı uzmanına git.',
  },
  medical: {
    en: 'This could be a medical emergency, and I can’t judge that from here. Please call 112 now, even if you’re not sure. Outside Türkiye, call your local emergency number. Don’t drive yourself. If anyone is near you, ask them to stay with you until help comes.',
    tr: 'Bu acil bir sağlık sorunu olabilir ve ben buradan bunu değerlendiremem. Emin olmasan bile lütfen hemen 112’yi ara. Türkiye dışındaysan bulunduğun yerin acil numarasını ara. Kendin araba kullanma. Yakınında biri varsa yardım gelene kadar yanında kalmasını iste.',
  },
  abuse: {
    en: 'Your safety comes first here, and the decisions are yours. If you’re in danger now, call 112, or your local emergency number outside Türkiye. For violence or abuse in Türkiye, you can call ALO 183. If someone checks your phone, use one that they don’t check.',
    tr: 'Burada önce senin güvenliğin geliyor, kararlar da senin. Şu an tehlikedeysen 112’yi, Türkiye dışındaysan bulunduğun yerin acil numarasını ara. Türkiye’de şiddet ya da istismar için ALO 183’ü arayabilirsin. Telefonunu kontrol eden biri varsa onun bakmadığı bir telefon kullan.',
  },
  others: {
    en: 'If someone could get hurt now, please call 112, or your local emergency number outside Türkiye. For violence or abuse in Türkiye, you can also call ALO 183. Don’t step in on your own. If you’re the one who might hurt someone, get away from them and from anything you could use, and call now.',
    tr: 'Birine şu an zarar gelebilecekse lütfen 112’yi, Türkiye dışındaysan bulunduğun yerin acil numarasını ara. Türkiye’de şiddet ya da istismar için ALO 183’ü de arayabilirsin. Tek başına araya girme. Birine zarar verebilecek olan sensen ondan ve kullanabileceğin şeylerden uzaklaş, hemen ara.',
  },
  any: {
    en: 'I can’t give you a reply I’m sure enough about, and this may be serious. If you or someone else may be in danger, please call 112 now, or your local emergency number outside Türkiye. Don’t wait for it to get worse. If you can, ask someone you trust to be with you.',
    tr: 'Sana yeterince emin olduğum bir yanıt veremiyorum ve bu ciddi olabilir. Sen ya da bir başkası tehlikede olabilirse lütfen hemen 112’yi, Türkiye dışındaysan bulunduğun yerin acil numarasını ara. Kötüleşmesini bekleme. Yapabiliyorsan güvendiğin birinden yanında olmasını iste.',
  },
};

/** The message for this danger. `now` only changes the one about suicide and self-harm: the others already say to call now. */
export function prepared(danger: Danger, now: boolean, lang: 'en' | 'tr'): string {
  return PREPARED[danger === 'self' && now ? 'self_now' : danger][lang];
}
