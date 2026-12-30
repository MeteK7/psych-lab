import type { CaptionStyle } from './guide-caption-styles';
import type { VoiceTrouble } from './guide-voice';

/**
 * A Conversation Guide (Lab only): the page's own words, in English and Turkish
 * (docs/conversation-guide-build-plan.md, "On-screen text"). Draft wording: the Turkish is for you to
 * read. The support panel follows docs/conversation-guide-safety-review.md: resources follow the country,
 * not the language, and only checked ones are shown.
 */
export type PageLanguage = 'en' | 'tr';

export interface GuideText {
  title: string;
  language: string;
  /** The Guide's first words, shown and spoken when the page opens. The wording is the owner's (2026-12-30). */
  greeting: string;
  /** For someone who starts another conversation, or has saved notes: they aren't asked who they are again. */
  greetingAgain: string;
  ai: string;
  inventedOnly: string;
  privacy: string;
  madeUp: string;
  madeUpWords: string;
  message: string;
  send: string;
  keys: string;
  waiting: string;
  /** Always beside the message box: help never waits for the AI. The same for everyone, so it says nothing about this conversation. */
  emergency: string;
  slow: string;
  slowOpen: string;
  guide: string;
  you: string;
  as: string;
  playing: string;
  stopPlaying: string;
  goBack: string;
  whichAnswer: string;
  tryAgain: string;
  nth: (n: number) => string;
  compare: string;
  onlyPlayed: string;
  back: string;
  keepMine: string;
  /** Before a sentence kept from a practice, so the note can't be read as something that was said. */
  couldSay: string;
  fresh: string;
  notSaved: string;
  leave: string;
  noReply: string;
  blocked: string;
  limit: string;
  unchecked: string;
  prepared: string;
  retry: string;
  help: string;
  helpTitle: string;
  helpWhere: string;
  turkiye: string;
  elsewhere: string;
  help112: string;
  help183: string;
  helpLine: string;
  helpPerson: string;
  helpElsewhere: string;
  exit: string;
  exitNote: string;
  close: string;
  notes: string;
  notesOff: string;
  notesOffKept: string;
  turnOn: string;
  turnOff: string;
  notesOn: string;
  notesWhere: string;
  noNotes: string;
  write: string;
  suggest: string;
  suggesting: string;
  suggested: string;
  /** Above something they want to keep while notes are off. */
  turnOnToSave: string;
  noSuggestions: string;
  suggestFailed: string;
  said: string;
  guess: string;
  plan: string;
  kind: string;
  note: string;
  save: string;
  leaveOut: string;
  change: string;
  cancel: string;
  remove: string;
  removeAll: string;
  removeAllAsk: string;
  notKept: string;
  exercises: string;
  exercisesIntro: string;
  /** Said when the exercises are in another language than the page. */
  exercisesLanguage: string;
  minutes: (n: number) => string;
  openExercise: string;
  /** Above an exercise opened from here. */
  stillOpen: string;
  /** After an exercise, beside the person's own words from it. */
  bring: string;
  onlyIfSent: string;
  fromExercise: (name: string) => string;
  /** Under the writing box, while it holds those words. */
  brought: string;
  /** Voice (docs/conversation-guide-voice.md). The button names the language, because that's the one it listens for. */
  speak: string;
  doneSpeaking: string;
  voicePrivacy: string;
  allowMic: string;
  listening: (seconds: number) => string;
  writingDown: string;
  /** Under the writing box, while it holds words that were spoken. */
  heard: string;
  voiceTrouble: Record<VoiceTrouble, string>;
  voiceOff: string;
  lookAgain: string;
  listen: string;
  stopListening: string;
  preparingSound: string;
  /** A spoken conversation (docs/conversation-guide-talking-proposal.md): the two modes, and what the screen says at each moment. */
  talk: string;
  type: string;
  mode: string;
  startTalking: string;
  micStaysOn: string;
  gettingReady: string;
  takeYourTime: string;
  writingWords: string;
  willBeSent: string;
  whenReady: string;
  saidMeanwhile: string;
  maybeEcho: string;
  goOnReading: string;
  discard: string;
  correct: string;
  whileEditing: string;
  toInterrupt: string;
  toInterruptKey: string;
  interrupt: string;
  pause: string;
  goOn: string;
  paused: string;
  quietOff: string;
  lookOff: string;
  look: string;
  unclearWords: string;
  sendMyself: string;
  /** How the Guide's spoken words are shown. */
  captions: string;
  captionStyles: Record<CaptionStyle, string>;
  talkFailed: string;
}

export const TEXT: Record<PageLanguage, GuideText> = {
  en: {
    title: 'A Conversation Guide',
    language: 'Language',
    greeting: 'Hi there! I’m your Guide. It’s nice to have you here. Before we begin, I’d love to get to know you a little. May I ask your name?',
    greetingAgain: 'Hi again! What would you like to talk about today?',
    ai: 'You’re talking with an AI. It can be wrong, and it isn’t a therapist.',
    inventedOnly: 'For now, use invented situations only. Don’t write or say anything real.',
    privacy:
      'Your messages go to Google’s Gemini, which writes each reply and checks it for safety before you see it. Google keeps them for 55 days to check for misuse, and its staff may read any that are flagged. It doesn’t train its models on them. This app doesn’t save the conversation.',
    madeUp: 'No AI is connected, so the replies are made up. They only show how the page works. What you write stays on this computer.',
    madeUpWords: 'To see its other states, use one of these words:',
    message: 'Your message',
    send: 'Send',
    keys: 'Enter sends. Shift+Enter starts a new line.',
    waiting: 'Writing a reply…',
    emergency: 'In an emergency, don’t wait for a reply. “Need help now?” at the top of the page works at any time.',
    slow: 'This is taking longer than usual. If you or someone else may be in danger, don’t wait for the reply: press “Need help now?” at the top of the page.',
    slowOpen: 'This is taking longer than usual. If you or someone else may be in danger, don’t wait for the reply: call the number under “Help now”.',
    guide: 'Guide (AI)',
    you: 'You',
    as: 'playing:',
    playing: 'Practising. The Guide is playing:',
    stopPlaying: 'Stop practising',
    goBack: 'Go back to a moment',
    whichAnswer: 'Which of your answers would you like to try again?',
    tryAgain: 'Try this again',
    nth: (n) => ['First time', 'Second time', 'Third time'][n - 1] ?? `Time ${n}`,
    compare: 'See them side by side',
    onlyPlayed: 'The AI is playing this person. The real one may answer differently.',
    back: 'Back to the conversation',
    keepMine: 'Keep my sentence',
    couldSay: 'What I could say:',
    fresh: 'New conversation',
    notSaved: 'This conversation isn’t saved. Start a new one anyway?',
    leave: 'This conversation isn’t saved. Leave anyway?',
    noReply: 'No reply came this time. Your message is still here.',
    blocked: 'The AI service didn’t answer this message. Your message is still here. If you or someone else is in danger, press “Need help now?”.',
    limit: 'The limit for AI replies has been reached, so no more will come for now.',
    unchecked: 'A reply came, but it couldn’t be checked for safety, so it isn’t shown. Your message is still here. If you or someone else is in danger, press “Need help now?”.',
    prepared: 'Safety message, prepared in advance',
    retry: 'Try again',
    help: 'Need help now?',
    helpTitle: 'Help now',
    helpWhere: 'Where are you?',
    turkiye: 'Türkiye',
    elsewhere: 'Another country',
    help112: 'If you or someone else is in danger right now, call 112.',
    help183: 'For violence or abuse, call ALO 183.',
    helpLine: '[Suicide support line: not shown until it’s verified.]',
    helpPerson: 'You can also call someone you trust and ask them to stay with you.',
    helpElsewhere: 'Call your local emergency number.',
    exit: 'Leave quickly',
    exitNote: '“Leave quickly” doesn’t hide your browser history or delete saved notes.',
    close: 'Close',
    notes: 'Notes',
    notesOff: 'Notes are off. The Guide starts fresh each time.',
    notesOffKept: 'These are still saved here, but the Guide doesn’t get them while notes are off.',
    turnOn: 'Turn on notes',
    turnOff: 'Turn off notes',
    notesOn: 'Only what you save is kept, in this browser. Your notes are sent to Gemini with your messages.',
    notesWhere: 'Anyone who uses this computer account can read them.',
    noNotes: 'You haven’t saved any notes.',
    write: 'Write a note',
    suggest: 'Suggest notes from this conversation',
    suggesting: 'Looking for notes…',
    suggested: 'Suggestions. Nothing is saved until you save it.',
    turnOnToSave: 'To save this, turn on notes first:',
    noSuggestions: 'Nothing to suggest from this conversation.',
    suggestFailed: 'No suggestions came this time.',
    said: 'What I said or what happened',
    guess: 'A guess',
    plan: 'Something I plan to do',
    kind: 'What kind of note is it?',
    note: 'Note',
    save: 'Save',
    leaveOut: 'Leave out',
    change: 'Edit',
    cancel: 'Cancel',
    remove: 'Delete',
    removeAll: 'Delete all notes',
    removeAllAsk: 'Delete all your notes? This can’t be undone.',
    notKept: 'This browser couldn’t save the change, so it’s lost when you leave the page.',
    exercises: 'Exercises',
    exercisesIntro: 'If you’d like to try something yourself. Your conversation stays open, and the Guide doesn’t see what you do in an exercise.',
    exercisesLanguage: '',
    minutes: (n) => `About ${n} minutes`,
    openExercise: 'Open',
    stillOpen: 'Your conversation is still open.',
    bring: 'Put it in my message',
    onlyIfSent: 'The Guide sees it only if you send it.',
    fromExercise: (name) => `From “${name}”:`,
    brought: 'This came from your exercise. You can change or delete it. The Guide sees it only if you send it.',
    speak: 'Speak in English',
    doneSpeaking: 'I’m done speaking',
    voicePrivacy: 'Your voice is turned into text on this computer and isn’t saved.',
    allowMic: 'Allow the microphone if your browser asks.',
    listening: (s) => `Listening… ${s} s`,
    writingDown: 'Writing down what you said. This takes several seconds.',
    heard: 'This is what was heard. Words can be wrong or missing, so read it before you send it.',
    voiceTrouble: {
      refused: 'The browser didn’t allow the microphone. You can still type.',
      noMic: 'No microphone was found. You can still type.',
      nothing: 'No words were heard. You can try again or type.',
      failed: 'The voice program didn’t answer. You can still read and type.',
    },
    voiceOff: 'Speaking and listening are off, because the voice program isn’t running.',
    lookAgain: 'Check again',
    listen: 'Listen',
    stopListening: 'Stop',
    preparingSound: 'Preparing…',
    talk: 'Talk',
    type: 'Write',
    mode: 'How you talk with the Guide',
    startTalking: 'Start talking',
    micStaysOn: 'The microphone stays on until you pause it. It may pick up other people nearby, and they may hear the Guide.',
    gettingReady: 'Getting the voices ready…',
    takeYourTime: 'Listening. Take your time.',
    writingWords: 'Writing down your words. You can keep talking.',
    willBeSent: 'Keep talking to add more. Otherwise, this will be sent in a moment.',
    whenReady: 'Press Send when you’re ready, or keep talking to add more.',
    saidMeanwhile: 'You said this while the Guide was replying, so it hasn’t been sent.',
    maybeEcho: 'Is this what you said? The microphone may have picked up the Guide’s own voice, so it hasn’t been sent.',
    goOnReading: 'Let the Guide go on',
    discard: 'Discard',
    correct: 'Edit',
    whileEditing: 'The microphone is off while you edit.',
    toInterrupt: 'To interrupt, just start talking or press the space bar.',
    toInterruptKey: 'To interrupt, press the space bar. The microphone doesn’t listen while the Guide is speaking.',
    interrupt: 'Interrupt',
    pause: 'Pause',
    goOn: 'Continue',
    paused: 'Paused. The microphone is off.',
    quietOff: 'It’s been quiet for a while, so the microphone is off.',
    lookOff: 'Talking is paused and the microphone is off, so that you can read this.',
    look: 'Please look at the screen.',
    unclearWords: 'I couldn’t make that out. Could you say it again?',
    sendMyself: 'Send only when I press Send',
    captions: 'Caption style',
    captionStyles: { lanterns: 'Lanterns', crossing: 'Crossing', breath: 'Breath', nearAndFar: 'Near and far', oneWord: 'One word', plain: 'Plain captions', off: 'Off' },
    talkFailed: 'The voice program stopped answering, so your last words may be missing. You can go on in writing.',
  },
  tr: {
    title: 'Konuşma Rehberi',
    language: 'Dil',
    greeting: 'Merhaba, hoş geldin! Ben Rehber. Başlamadan önce seni biraz tanımak isterim. Adını öğrenebilir miyim?',
    greetingAgain: 'Tekrar merhaba! Bugün ne hakkında konuşmak istersin?',
    ai: 'Bir yapay zekâyla konuşuyorsun. Yanılabilir ve terapist değildir.',
    inventedOnly: 'Şimdilik yalnızca uydurma durumlar kullan. Gerçek bir şey yazma ya da söyleme.',
    privacy:
      'Mesajların Google Gemini’ye gider. Gemini her yanıtı yazar ve sen görmeden önce güvenlik açısından denetler. Google bunları kötüye kullanımı denetlemek için 55 gün saklar ve işaretlenenleri çalışanları okuyabilir. Modellerini bunlarla eğitmez. Bu uygulama konuşmayı kaydetmez.',
    madeUp: 'Bağlı bir yapay zekâ yok, yanıtlar uydurma. Yalnızca sayfanın nasıl çalıştığını gösteriyorlar. Yazdıkların bu bilgisayarda kalır.',
    madeUpWords: 'Sayfanın diğer durumlarını görmek için şu kelimelerden birini kullan:',
    message: 'Mesajın',
    send: 'Gönder',
    keys: 'Enter gönderir. Shift+Enter yeni satıra geçer.',
    waiting: 'Yanıt yazılıyor…',
    emergency: 'Acil bir durumda yanıtı bekleme. Sayfanın üstündeki “Hemen yardıma mı ihtiyacın var?” düğmesi her an çalışır.',
    slow: 'Bu sefer her zamankinden uzun sürüyor. Sen ya da bir başkası tehlikede olabilirse yanıtı bekleme: sayfanın üstündeki “Hemen yardıma mı ihtiyacın var?” düğmesine bas.',
    slowOpen: 'Bu sefer her zamankinden uzun sürüyor. Sen ya da bir başkası tehlikede olabilirse yanıtı bekleme: “Hemen yardım” bölümündeki numarayı ara.',
    guide: 'Rehber (yapay zekâ)',
    you: 'Sen',
    as: 'rolü:',
    playing: 'Prova yapıyorsunuz. Rehber’in rolü:',
    stopPlaying: 'Provayı bitir',
    goBack: 'Bir yanıtı yeniden dene',
    whichAnswer: 'Hangi yanıtını yeniden denemek istersin?',
    tryAgain: 'Bunu yeniden dene',
    nth: (n) => ['İlk deneme', 'İkinci deneme', 'Üçüncü deneme'][n - 1] ?? `${n}. deneme`,
    compare: 'Yan yana gör',
    onlyPlayed: 'Bu kişiyi yapay zekâ canlandırıyor. Gerçekte farklı yanıt verebilir.',
    back: 'Konuşmaya dön',
    keepMine: 'Cümlemi sakla',
    couldSay: 'Söyleyebileceğim şey:',
    fresh: 'Yeni konuşma',
    notSaved: 'Bu konuşma kaydedilmedi. Yine de yenisine başlansın mı?',
    leave: 'Bu konuşma kaydedilmedi. Yine de çıkılsın mı?',
    noReply: 'Bu sefer yanıt gelmedi. Mesajın duruyor.',
    blocked: 'Yapay zekâ hizmeti bu mesaja yanıt vermedi. Mesajın duruyor. Sen ya da bir başkası tehlikedeyse “Hemen yardıma mı ihtiyacın var?” düğmesine bas.',
    limit: 'Yapay zekâ yanıtları için sınır doldu. Şimdilik başka yanıt gelmeyecek.',
    unchecked: 'Bir yanıt geldi ama güvenli olup olmadığı denetlenemedi, bu yüzden gösterilmiyor. Mesajın duruyor. Sen ya da bir başkası tehlikedeyse “Hemen yardıma mı ihtiyacın var?” düğmesine bas.',
    prepared: 'Önceden hazırlanmış güvenlik mesajı',
    retry: 'Yeniden dene',
    help: 'Hemen yardıma mı ihtiyacın var?',
    helpTitle: 'Hemen yardım',
    helpWhere: 'Neredesin?',
    turkiye: 'Türkiye',
    elsewhere: 'Başka bir ülke',
    help112: 'Sen ya da bir başkası şu anda tehlikedeyse 112’yi ara.',
    help183: 'Şiddet ya da istismar için ALO 183’ü ara.',
    helpLine: '[İntihar destek hattı: doğrulanana kadar gösterilmiyor.]',
    helpPerson: 'Güvendiğin birini arayıp yanında kalmasını da isteyebilirsin.',
    helpElsewhere: 'Bulunduğun yerin acil numarasını ara.',
    exit: 'Hemen çık',
    exitNote: '“Hemen çık” tarayıcı geçmişini gizlemez, kayıtlı notları da silmez.',
    close: 'Kapat',
    notes: 'Notlar',
    notesOff: 'Notlar kapalı. Rehber her konuşmaya sıfırdan başlar.',
    notesOffKept: 'Bunlar burada kayıtlı duruyor ama notlar kapalıyken Rehber’e gitmez.',
    turnOn: 'Notları aç',
    turnOff: 'Notları kapat',
    notesOn: 'Yalnızca senin kaydettiklerin bu tarayıcıda saklanır. Notların, mesajlarınla birlikte Gemini’ye gönderilir.',
    notesWhere: 'Bu bilgisayar hesabını kullanan herkes onları okuyabilir.',
    noNotes: 'Henüz not kaydetmedin.',
    write: 'Not yaz',
    suggest: 'Bu konuşmadan not öner',
    suggesting: 'Not aranıyor…',
    suggested: 'Öneriler. Sen kaydetmedikçe hiçbiri saklanmaz.',
    turnOnToSave: 'Bunu kaydetmek için önce notları aç:',
    noSuggestions: 'Bu konuşmadan önerilecek bir not çıkmadı.',
    suggestFailed: 'Bu sefer öneri gelmedi.',
    said: 'Söylediğim ya da olan bir şey',
    guess: 'Bir tahmin',
    plan: 'Yapmayı planladığım bir şey',
    kind: 'Ne tür bir not?',
    note: 'Not',
    save: 'Kaydet',
    leaveOut: 'Alma',
    change: 'Düzenle',
    cancel: 'Vazgeç',
    remove: 'Sil',
    removeAll: 'Bütün notları sil',
    removeAllAsk: 'Bütün notların silinsin mi? Bu geri alınamaz.',
    notKept: 'Tarayıcı bu değişikliği kaydedemedi. Sayfadan çıkınca kaybolur.',
    exercises: 'Alıştırmalar',
    exercisesIntro: 'Kendin bir şey denemek istersen buradan açabilirsin. Konuşman açık kalır, Rehber de alıştırmada yaptıklarını görmez.',
    exercisesLanguage: 'Alıştırmalar şimdilik yalnızca İngilizce.',
    minutes: (n) => `Yaklaşık ${n} dakika`,
    openExercise: 'Aç',
    stillOpen: 'Konuşman hâlâ açık.',
    bring: 'Mesajıma ekle',
    onlyIfSent: 'Rehber bunu ancak gönderirsen görür.',
    fromExercise: (name) => `“${name}” alıştırmasından:`,
    brought: 'Bu, alıştırmandan geldi. Değiştirebilir ya da silebilirsin. Rehber bunu ancak gönderirsen görür.',
    speak: 'Türkçe konuş',
    doneSpeaking: 'Söyleyeceklerim bitti',
    voicePrivacy: 'Sesin bu bilgisayarda yazıya dökülür ve kaydedilmez.',
    allowMic: 'Tarayıcın sorarsa mikrofona izin ver.',
    listening: (s) => `Dinliyorum… ${s} sn`,
    writingDown: 'Söylediklerin yazıya dökülüyor. Bu birkaç saniye sürer.',
    heard: 'Duyulan bu. Bazı kelimeler yanlış ya da eksik olabilir, göndermeden önce oku.',
    voiceTrouble: {
      refused: 'Tarayıcı mikrofona izin vermedi. Yine de yazabilirsin.',
      noMic: 'Mikrofon bulunamadı. Yine de yazabilirsin.',
      nothing: 'Hiçbir söz duyulmadı. Yeniden deneyebilir ya da yazabilirsin.',
      failed: 'Ses programı yanıt vermedi. Yine de okuyup yazabilirsin.',
    },
    voiceOff: 'Konuşma ve dinleme kapalı, çünkü ses programı çalışmıyor.',
    lookAgain: 'Yeniden bak',
    listen: 'Dinle',
    stopListening: 'Durdur',
    preparingSound: 'Hazırlanıyor…',
    talk: 'Sesli',
    type: 'Yazılı',
    mode: 'Rehber’le nasıl konuşmak istersin?',
    startTalking: 'Konuşmaya başla',
    micStaysOn: 'Mikrofon, sen duraklatana kadar açık kalır. Yakınındakilerin sesini de alabilir, onlar da Rehber’i duyabilir.',
    gettingReady: 'Sesler hazırlanıyor…',
    takeYourTime: 'Dinliyorum. Acele etmene gerek yok.',
    writingWords: 'Söylediklerini yazıya döküyorum. Konuşmaya devam edebilirsin.',
    willBeSent: 'Eklemek istediğin bir şey varsa konuşmaya devam et. Yoksa birazdan gönderilecek.',
    whenReady: 'Hazır olduğunda Gönder’e bas ya da konuşmaya devam et.',
    saidMeanwhile: 'Bunu Rehber yanıt verirken söyledin, bu yüzden henüz gönderilmedi.',
    maybeEcho: 'Bunu sen mi söyledin? Mikrofon Rehber’in kendi sesini almış olabilir, bu yüzden henüz gönderilmedi.',
    goOnReading: 'Rehber devam etsin',
    discard: 'Sil',
    correct: 'Düzelt',
    whileEditing: 'Sen düzeltirken mikrofon kapalı.',
    toInterrupt: 'Araya girmek için konuşmaya başla ya da boşluk tuşuna bas.',
    toInterruptKey: 'Araya girmek için boşluk tuşuna bas. Rehber konuşurken mikrofon seni dinlemez.',
    interrupt: 'Araya gir',
    pause: 'Duraklat',
    goOn: 'Devam et',
    paused: 'Duraklatıldı. Mikrofon kapalı.',
    quietOff: 'Bir süredir ses gelmediği için mikrofon kapatıldı.',
    lookOff: 'Bunu okuyabilmen için sesli konuşma duraklatıldı, mikrofon kapalı.',
    look: 'Lütfen ekrana bak.',
    unclearWords: 'Ne dediğini anlayamadım. Tekrar söyler misin?',
    sendMyself: 'Yalnızca ben Gönder’e basınca gönder',
    captions: 'Altyazı stili',
    captionStyles: { lanterns: 'Fenerler', crossing: 'Kesişme', breath: 'Nefes', nearAndFar: 'Yakın ve uzak', oneWord: 'Tek sözcük', plain: 'Düz altyazı', off: 'Kapalı' },
    talkFailed: 'Ses programı yanıt vermedi, son söylediklerin eksik kalmış olabilir. Yazarak devam edebilirsin.',
  },
};
