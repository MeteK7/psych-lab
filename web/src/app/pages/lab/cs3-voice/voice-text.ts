/**
 * CS3 voice (Lab only): the page's own words, in English and Turkish. Draft wording for review; the
 * Turkish is a first version for you to read, not a checked translation. The English safety line is
 * CS3's own, reviewed text (content `safety`).
 */
import { CS_NOT_ENOUGH_V5 } from '../../../../content/cs-not-enough-v5';

export type PageLanguage = 'en' | 'tr';

export interface VoiceText {
  title: string;
  privacy: string;
  noAiAsk: string;
  noAiLink: string;
  ask: string;
  names: string;
  send: string;
  answer: string;
  enough: string;
  waiting: string;
  ai: string;
  aiLong: string;
  you: string;
  cs1Offer: string;
  cs1Link: string;
  fallback: string;
  retry: string;
  limit: string;
  refused: string;
  invalid: string;
  heavyTitle: string;
  safety: string;
  keepTitle: string;
  copy: string;
  copied: string;
  notSaved: string;
  stopped: string;
  ended: string;
  again: string;
  language: string;
}

export const TEXT: Record<PageLanguage, VoiceText> = {
  en: {
    title: 'Not enough to go on',
    privacy: 'What you write is sent to Google’s Gemini so it can understand and answer you. Google doesn’t use it to train its models, and keeps it for a limited time to check for misuse. We keep nothing.',
    noAiAsk: 'Prefer it without AI?',
    noAiLink: 'Use the version without AI',
    ask: 'What’s happened? Tell it the way you’d tell a friend.',
    names: 'Use “a friend” or “a colleague” instead of names.',
    send: 'Send',
    answer: 'Your answer',
    enough: 'That’s enough for me',
    waiting: 'Writing a reply…',
    ai: 'AI',
    aiLong: 'Written by AI',
    you: 'You',
    cs1Offer: 'If what troubles you is what it means, rather than something you don’t know, another exercise is made for that:',
    cs1Link: 'Other ways to read it',
    fallback: 'Something went wrong, so there’s no reply this time. You can try again, or use the version without AI.',
    retry: 'Try again',
    limit: 'The relay has reached its limit for this session, so there are no more replies.',
    refused: 'The approved limit has been reached, so there are no more replies.',
    invalid: 'This message couldn’t be sent. It may be too long (up to 2,000 characters).',
    heavyTitle: 'This sounds like more than an everyday moment',
    safety: CS_NOT_ENOUGH_V5.safety,
    keepTitle: 'What you leave with',
    copy: 'Copy',
    copied: 'Copied.',
    notSaved: 'Only you see this; it isn’t saved.',
    stopped: 'You stopped here. That’s fine.',
    ended: 'That’s the end of this conversation.',
    again: 'Start again',
    language: 'Language',
  },
  tr: {
    title: 'Elimde yeterince bilgi yok',
    privacy: 'Yazdıkların, anlaşılıp yanıtlanması için Google’ın Gemini modeline gönderilir. Google bunları modellerini eğitmek için kullanmaz; kötüye kullanımı denetlemek için sınırlı bir süre saklar. Biz hiçbir şey saklamayız.',
    noAiAsk: 'Yapay zekâ olmadan mı tercih edersin?',
    noAiLink: 'Yapay zekâsız sürümü kullan',
    ask: 'Ne oldu? Bir arkadaşına anlatır gibi anlat.',
    names: 'İsim yerine “bir arkadaşım” ya da “bir iş arkadaşım” gibi yaz.',
    send: 'Gönder',
    answer: 'Yanıtın',
    enough: 'Bu kadarı yeter',
    waiting: 'Yanıt yazılıyor…',
    ai: 'YZ',
    aiLong: 'Yapay zekâ yazdı',
    you: 'Sen',
    cs1Offer: 'Seni asıl düşündüren bilmediğin bir şey değil de bunun ne anlama geldiğiyse, bunun için başka bir egzersiz var:',
    cs1Link: 'Başka nasıl okunabilir?',
    fallback: 'Bir sorun çıktı, bu sefer yanıt yok. Yeniden deneyebilir ya da yapay zekâsız sürümü kullanabilirsin.',
    retry: 'Yeniden dene',
    limit: 'Bu oturumun sınırına ulaşıldı, başka yanıt gelmeyecek.',
    refused: 'Onaylanan sınır doldu, başka yanıt gelmeyecek.',
    invalid: 'Bu mesaj gönderilemedi. Çok uzun olabilir (en fazla 2.000 karakter).',
    heavyTitle: 'Bu, gündelik bir andan daha fazlası gibi görünüyor',
    safety: 'Bu egzersizler öğrenme, iş ya da arkadaşlık gibi gündelik durumlar için. Kayıp, istismar ya da sağlık kaygıları gibi acı veren deneyimler ya da kriz anları için değiller. Böyle bir durumdaysan güvendiğin biriyle ya da bir destek hattıyla konuş. İstediğin zaman bırakabilirsin.',
    keepTitle: 'Yanında götürdüğün',
    copy: 'Kopyala',
    copied: 'Kopyalandı.',
    notSaved: 'Bunu yalnızca sen görüyorsun; kaydedilmiyor.',
    stopped: 'Burada bıraktın. Sorun değil.',
    ended: 'Bu konuşma burada bitti.',
    again: 'Baştan başla',
    language: 'Dil',
  },
};
