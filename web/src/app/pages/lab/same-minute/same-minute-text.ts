/** What the page says, in both languages. It never says what there was to hear. */
export type TableLanguage = 'en' | 'tr';

const EN = {
  title: 'The same minute, twice',
  language: 'Language',
  scene: 'You’re at dinner with people you don’t know well yet. It’s raining outside. You brought an apple cake, and everyone is talking at once.',
  listen: 'Sit down and listen for a minute, the way you would if you were there. If you tend to listen out for something at a table like this, do that.',
  headphones: 'You need headphones, because the voices are all around you.',
  check: 'Check the sound',
  checkHint: 'You should hear a glass on your left, then one on your right.',
  sit: 'Sit down',
  preparing: 'Setting the table…',
  failed: 'The sound couldn’t be loaded. Reload the page to try again.',
  voices: 'The voices are temporary and made by a computer. Nothing is recorded or saved. Esc or “Leave the table” ends it at any time.',
  skip: 'If you’re living with someone who frightens you, please skip this one. Listening out for their mood may be part of how you stay safe.',
  leave: 'Leave the table',
  listening: 'Listening',
  same: 'The same minute again, exactly as it was.',
  other: 'This time, listen for something other than what you were listening for.',
  again: 'Listen again',
  after: 'The sound was the same both times. If it seemed different, the difference was in how you listened, or in having heard it once before. It may not have seemed different at all.',
  closer: 'If you’re curious, sit closer to someone. This does change the sound.',
  everyone: 'Everyone, as before',
  where: 'Where in the minute',
  words: 'What was said',
  seats: { a: 'Far left', b: 'Left', c: 'Across from you', d: 'Right', e: 'Far right' },
};

const TR: typeof EN = {
  title: 'Aynı dakika, iki kez',
  language: 'Dil',
  scene: 'Henüz iyi tanımadığın insanlarla akşam yemeğindesin. Dışarıda yağmur yağıyor. Elmalı kek getirdin ve herkes aynı anda konuşuyor.',
  listen: 'Sofraya otur ve bir dakika, orada olsan nasıl dinlersen öyle dinle. Böyle sofralarda özellikle kulak kesildiğin bir şey varsa yine ona kulak ver.',
  headphones: 'Kulaklık gerekiyor, çünkü sesler dört bir yanından geliyor.',
  check: 'Sesi dene',
  checkHint: 'Önce solundan, sonra sağından bir bardak sesi duymalısın.',
  sit: 'Sofraya otur',
  preparing: 'Sofra kuruluyor…',
  failed: 'Ses yüklenemedi. Yeniden denemek için sayfayı yenile.',
  voices: 'Sesler geçici ve bilgisayarla üretildi. Türkçe seslerin hepsi tek bir sesten geldiği için birbirine benziyor. Hiçbir şey kaydedilmiyor. Esc tuşu ya da “Sofradan kalk” düğmesi her an bitirir.',
  skip: 'Seni korkutan biriyle yaşıyorsan lütfen bunu atla. Onun ruh hâline kulak vermek, güvende kalma yollarından biri olabilir.',
  leave: 'Sofradan kalk',
  listening: 'Dinliyorsun',
  same: 'Aynı dakika bir kez daha, hiç değişmeden.',
  other: 'Bu kez, az önce kulak verdiğinden başka bir şeye kulak ver.',
  again: 'Yeniden dinle',
  after: 'Ses iki seferde de aynıydı. Farklı geldiyse, fark dinleyişindeydi ya da onu daha önce bir kez duymuş olmandaydı. Belki de hiç farklı gelmedi.',
  closer: 'Merak ediyorsan birine yaklaş. Bu, sesi değiştirir.',
  everyone: 'Herkes, önceki gibi',
  where: 'Dakikanın neresinde',
  words: 'Neler söylendi',
  seats: { a: 'En solda', b: 'Solda', c: 'Karşında', d: 'Sağda', e: 'En sağda' },
};

export type TableText = typeof EN;
export const TEXT: Record<TableLanguage, TableText> = { en: EN, tr: TR };
