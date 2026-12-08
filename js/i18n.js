// All interface text in English and Telugu.
// To change a wording, edit it here — every button, label and prompt reads from this file.

const STRINGS = {
  en: {
    langToggle: 'తెలుగు',
    langToggleLabel: 'Switch to Telugu',
    textSize: 'Text size',
    kicker: 'Happy 50th Birthday',
    title: '50 Years of Kishore Kumar',
    subtitle: 'A wall of love, memories and blessings from family and friends.',
    shareButton: 'Share a moment with Kishore',
    shareShort: 'Share a moment',
    wallTitle: 'Messages for Kishore',
    count: '{n} messages',
    count1: '1 message',
    loading: 'Loading messages…',
    loadMore: 'Show more messages',
    empty: 'No messages yet. Be the first to wish Kishore!',
    loadError: 'Could not load messages. Please check your internet and refresh the page.',
    previewMode: 'Preview mode: not connected to Supabase yet, so messages are not saved. See README.md to finish setup.',
    footer: 'Made with love for Kishore’s 50th birthday',
    inviteWhatsApp: 'Invite family on WhatsApp',
    inviteText: 'Kishore is turning 50! 🎉 Leave him a message, photo or voice note here:',

    back: 'Back',
    formTitle: 'Share a moment',
    stepWho: 'About you',
    nameLabel: 'Your name',
    relationLabel: 'How do you know Kishore?',
    relationPlaceholder: 'e.g. brother, friend, coworker',
    relationChips: ['Family', 'Relative', 'Friend', 'Coworker', 'Neighbour'],
    stepMessage: 'Your message',
    messageHint: 'Write in any language: Telugu, English, or any other.',
    messageLabel: 'Your message for Kishore',
    prompts: [
      'A favourite memory with Kishore…',
      'Something Kishore taught you…',
      'What makes Kishore special…',
      'Your birthday wish for him…',
      'A time Kishore made you laugh…',
      'Something you have always wanted to tell him…',
    ],
    stepPhotos: 'Photos',
    stepVoice: 'Voice message',
    optional: '(if you like)',
    addPhotos: 'Add photos',
    addMorePhotos: 'Add more photos',
    photosHint: 'Add as many as you like.',
    preparingPhotos: 'Getting photo {i} of {n} ready…',
    photosAdded: '{n} photos added',
    photosAdded1: '1 photo added',
    photoFailed: 'Some photos could not be added. Please try a different photo.',
    removePhoto: 'Remove photo {n}',
    voiceHint: 'Hold the phone near you and speak.',
    record: 'Tap to record',
    recording: 'Recording…',
    stop: 'Stop',
    listenFirst: 'Listen to your message before sending:',
    recordAgain: 'Record again',
    deleteVoice: 'Delete',
    micDenied: 'We could not use the microphone. Please allow microphone access, or open this link in Chrome or Safari.',
    voiceUnsupported: 'Voice recording does not work in this browser. Please open the link in Chrome or Safari.',
    send: 'Send to Kishore',
    sending: 'Sending…',
    uploadingPhoto: 'Sending photo {i} of {n}…',
    uploadingVoice: 'Sending voice message…',
    saving: 'Almost done…',
    errName: 'Please write your name.',
    errEmpty: 'Please write a message, add a photo, or record your voice.',
    errRecording: 'Please tap “Stop” to finish your voice recording first.',
    errBusy: 'Please wait, your photos are still getting ready.',
    errSend: 'Sorry, sending failed. Please check your internet and tap “Send” again. Your message is still here.',
    thanksTitle: 'Thank you, {name}!',
    thanksBody: 'Your message has been added to Kishore’s birthday wall. 🪷',
    seeWall: 'See all messages',

    galleryTitle: 'Photos',
    galleryHint: 'Tap a photo to read the message that came with it.',
    morePhotosBtn: 'Show more photos',
    pondTitle: 'Lotus pond',
    pondHint: 'One lotus for each person. Tap a lotus to read their message.',
    openMessage: 'Open the message from {name}',
    prevMsg: 'Previous',
    nextMsg: 'Next message',
    wakeTitle: 'Waking up, one moment…',
    wakeBody: 'The first visit can take up to a minute. Thank you for waiting 🙏',
    wakeFail: 'Still not ready. Please check your internet and tap “Try again”.',
    tryAgain: 'Try again',
    uploadProgress: 'Sending… {p}%',

    openPhoto: 'Open photo {n}',
    morePhotos: '+{n} more',
    photoBy: 'Photo shared by {name}',
    voiceFrom: 'Voice message from {name}',
    close: 'Close',
    prev: 'Previous photo',
    next: 'Next photo',
  },

  te: {
    langToggle: 'English',
    langToggleLabel: 'Switch to English',
    textSize: 'అక్షరాలు',
    kicker: '50వ పుట్టినరోజు శుభాకాంక్షలు',
    title: 'కిషోర్ కుమార్ 50 వసంతాలు',
    subtitle: 'కుటుంబ సభ్యులు, స్నేహితుల ప్రేమ, జ్ఞాపకాలు, ఆశీస్సుల గోడ.',
    shareButton: 'కిషోర్‌తో ఒక జ్ఞాపకాన్ని పంచుకోండి',
    shareShort: 'జ్ఞాపకం పంచుకోండి',
    wallTitle: 'కిషోర్ కోసం సందేశాలు',
    count: '{n} సందేశాలు',
    count1: '1 సందేశం',
    loading: 'సందేశాలు వస్తున్నాయి…',
    loadMore: 'మరిన్ని సందేశాలు చూడండి',
    empty: 'ఇంకా సందేశాలు లేవు. కిషోర్‌కు మొదట మీరే శుభాకాంక్షలు చెప్పండి!',
    loadError: 'సందేశాలు రాలేదు. దయచేసి ఇంటర్నెట్ చూసి, పేజీని మళ్ళీ తెరవండి.',
    previewMode: 'ప్రివ్యూ మోడ్: ఇంకా Supabase కి కనెక్ట్ కాలేదు, కాబట్టి సందేశాలు సేవ్ కావు. README.md చూడండి.',
    footer: 'కిషోర్ 50వ పుట్టినరోజు కోసం ప్రేమతో',
    inviteWhatsApp: 'వాట్సాప్‌లో కుటుంబాన్ని ఆహ్వానించండి',
    inviteText: 'కిషోర్‌కు 50 ఏళ్ళు! 🎉 ఇక్కడ ఆయనకు ఒక సందేశం, ఫోటో లేదా వాయిస్ పంపండి:',

    back: 'వెనక్కి',
    formTitle: 'ఒక జ్ఞాపకం పంచుకోండి',
    stepWho: 'మీ గురించి',
    nameLabel: 'మీ పేరు',
    relationLabel: 'కిషోర్ మీకు ఎలా తెలుసు?',
    relationPlaceholder: 'ఉదా: తమ్ముడు, స్నేహితుడు, సహోద్యోగి',
    relationChips: ['కుటుంబం', 'బంధువు', 'స్నేహితులు', 'సహోద్యోగి', 'పొరుగువారు'],
    stepMessage: 'మీ సందేశం',
    messageHint: 'ఏ భాషలోనైనా రాయవచ్చు: తెలుగు, ఇంగ్లీష్, లేదా ఏదైనా.',
    messageLabel: 'కిషోర్ కోసం మీ సందేశం',
    prompts: [
      'కిషోర్‌తో మీకు ఇష్టమైన ఒక జ్ఞాపకం…',
      'కిషోర్ మీకు నేర్పిన ఒక విషయం…',
      'కిషోర్‌ను ప్రత్యేకంగా నిలిపేది ఏమిటి…',
      'ఆయనకు మీ పుట్టినరోజు శుభాకాంక్షలు…',
      'కిషోర్ మిమ్మల్ని నవ్వించిన ఒక సందర్భం…',
      'ఆయనకు ఎప్పటినుంచో చెప్పాలనుకున్న ఒక మాట…',
    ],
    stepPhotos: 'ఫోటోలు',
    stepVoice: 'వాయిస్ సందేశం',
    optional: '(కావాలంటే)',
    addPhotos: 'ఫోటోలు జోడించండి',
    addMorePhotos: 'ఇంకా ఫోటోలు జోడించండి',
    photosHint: 'ఎన్ని ఫోటోలైనా జోడించవచ్చు.',
    preparingPhotos: '{n} లో {i}వ ఫోటో సిద్ధం చేస్తున్నాం…',
    photosAdded: '{n} ఫోటోలు జోడించారు',
    photosAdded1: '1 ఫోటో జోడించారు',
    photoFailed: 'కొన్ని ఫోటోలు జోడించలేకపోయాం. దయచేసి వేరే ఫోటో ప్రయత్నించండి.',
    removePhoto: '{n}వ ఫోటో తీసివేయండి',
    voiceHint: 'ఫోన్‌ను దగ్గరగా పట్టుకుని మాట్లాడండి.',
    record: 'రికార్డ్ చేయడానికి నొక్కండి',
    recording: 'రికార్డ్ అవుతోంది…',
    stop: 'ఆపండి',
    listenFirst: 'పంపే ముందు మీ సందేశం వినండి:',
    recordAgain: 'మళ్ళీ రికార్డ్ చేయండి',
    deleteVoice: 'తీసివేయండి',
    micDenied: 'మైక్రోఫోన్ వాడలేకపోయాం. దయచేసి మైక్రోఫోన్ అనుమతి ఇవ్వండి, లేదా ఈ లింక్‌ను Chrome లేదా Safari లో తెరవండి.',
    voiceUnsupported: 'ఈ బ్రౌజర్‌లో వాయిస్ రికార్డింగ్ పనిచేయదు. దయచేసి Chrome లేదా Safari లో తెరవండి.',
    send: 'కిషోర్‌కు పంపండి',
    sending: 'పంపుతున్నాం…',
    uploadingPhoto: '{n} లో {i}వ ఫోటో పంపుతున్నాం…',
    uploadingVoice: 'వాయిస్ సందేశం పంపుతున్నాం…',
    saving: 'దాదాపు అయిపోయింది…',
    errName: 'దయచేసి మీ పేరు రాయండి.',
    errEmpty: 'దయచేసి ఒక సందేశం రాయండి, ఫోటో జోడించండి, లేదా వాయిస్ రికార్డ్ చేయండి.',
    errRecording: 'ముందుగా “ఆపండి” నొక్కి రికార్డింగ్ పూర్తి చేయండి.',
    errBusy: 'దయచేసి ఆగండి, ఫోటోలు ఇంకా సిద్ధమవుతున్నాయి.',
    errSend: 'క్షమించండి, పంపడం కుదరలేదు. ఇంటర్నెట్ చూసి మళ్ళీ “పంపండి” నొక్కండి. మీ సందేశం ఇక్కడే ఉంది.',
    thanksTitle: 'ధన్యవాదాలు, {name}!',
    thanksBody: 'మీ సందేశం కిషోర్ పుట్టినరోజు గోడపై చేరింది. 🪷',
    seeWall: 'అన్ని సందేశాలు చూడండి',

    galleryTitle: 'ఫోటోలు',
    galleryHint: 'ఫోటోతో పాటు వచ్చిన సందేశం చదవడానికి ఫోటోను నొక్కండి.',
    morePhotosBtn: 'మరిన్ని ఫోటోలు చూడండి',
    pondTitle: 'తామర కొలను',
    pondHint: 'ఒక్కొక్కరికి ఒక తామర పువ్వు. సందేశం చదవడానికి పువ్వును నొక్కండి.',
    openMessage: '{name} సందేశం తెరవండి',
    prevMsg: 'ముందు సందేశం',
    nextMsg: 'తర్వాతి సందేశం',
    wakeTitle: 'ఒక్క క్షణం… పేజీ సిద్ధమవుతోంది',
    wakeBody: 'మొదటిసారి తెరిచేటప్పుడు ఒక నిమిషం వరకు పట్టవచ్చు. దయచేసి వేచి ఉండండి 🙏',
    wakeFail: 'ఇంకా సిద్ధం కాలేదు. ఇంటర్నెట్ చూసి “మళ్ళీ ప్రయత్నించండి” నొక్కండి.',
    tryAgain: 'మళ్ళీ ప్రయత్నించండి',
    uploadProgress: 'పంపుతున్నాం… {p}%',

    openPhoto: '{n}వ ఫోటో తెరవండి',
    morePhotos: '+{n} ఇంకా',
    photoBy: '{name} పంపిన ఫోటో',
    voiceFrom: '{name} నుండి వాయిస్ సందేశం',
    close: 'మూసివేయండి',
    prev: 'ముందు ఫోటో',
    next: 'తర్వాత ఫోటో',
  },
};

// Remember the visitor's choice; first visit follows the phone's language.
let lang = localStorage.getItem('lang')
  || ((navigator.language || '').toLowerCase().startsWith('te') ? 'te' : 'en');
if (!STRINGS[lang]) lang = 'en';

export const getLang = () => lang;

export function setLang(next) {
  lang = STRINGS[next] ? next : 'en';
  localStorage.setItem('lang', lang);
  applyI18n();
}

export function t(key, params) {
  let s = STRINGS[lang][key] ?? STRINGS.en[key] ?? key;
  if (params && typeof s === 'string') {
    s = s.replace(/\{(\w+)\}/g, (_, k) => (params[k] ?? ''));
  }
  return s;
}

/** Fill every element that has data-i18n / data-i18n-placeholder / data-i18n-aria. */
export function applyI18n(root = document) {
  document.documentElement.lang = lang;
  document.documentElement.classList.toggle('lang-te', lang === 'te');
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  root.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  document.title = t('title');
}

/** Change which string an element shows, keeping it in sync with future language switches. */
export function setText(el, key) {
  el.dataset.i18n = key;
  el.textContent = t(key);
}
