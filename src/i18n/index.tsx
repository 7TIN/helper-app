import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type Language = 'en' | 'hi' | 'mr';

export const LANGUAGES: Language[] = ['en', 'hi', 'mr'];

const LANGUAGE_STORAGE_KEY = 'helperapp.language.v1';

/** Locale passed to Android TTS for each app language. */
export const ttsLocale: Record<Language, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  mr: 'mr-IN',
};

const en = {
  'common.back': 'Back',
  'common.save': 'Save',
  'common.cancel': 'Cancel',
  'common.delete': 'Delete',
  'common.edit': 'Edit',

  'home.emptyContacts': 'No contacts yet. Ask family to add them.',
  'home.addContacts': 'Add contacts',
  'home.greeting': 'Hello',
  'home.speak': 'Speak',
  'home.call': 'Call',
  'home.youtube': 'YouTube',
  'home.messages': 'Messages',

  'confirm.title': 'Call {name}?',
  'confirm.yes': 'Yes, call',
  'confirm.yesVideo': 'Yes, video call',
  'confirm.no': 'No, go back',
  'confirm.calling': 'Calling {name}',
  'confirm.openFailed': 'Could not open WhatsApp. Please ask family for help.',
  'confirm.callFailed': 'Could not start the call. Opening chat.',
  'confirm.contactNotFound': 'This number is not in WhatsApp contacts. Opening chat.',
  'confirm.permissionDenied': 'Contacts permission is needed to call on WhatsApp.',
  'confirm.openSettings': 'Open settings',
  'confirm.whatsappMissing': 'WhatsApp is not installed. Please ask family for help.',
  'confirm.notFound': 'This contact was not found.',

  'messages.title': 'Messages',
  'messages.placeholder': 'No messages yet. WhatsApp messages will appear here.',
  'messages.noAccess': 'Notification access is off. Turn it on to see WhatsApp messages.',
  'messages.reply': 'Reply',

  'voice.title': 'Speak',
  'voice.tapToSpeak': 'Tap and speak',
  'voice.listening': 'Listening...',
  'voice.notUnderstood': 'I did not understand. Please try again.',
  'voice.micDenied': 'Microphone permission is needed.',
  'voice.unavailable': 'Voice needs the installed helperapp build, not Expo Go.',
  'voice.error': 'Voice error. Please try again.',
  'voice.examples': 'Try: "Call Mangesh", "Open YouTube" or "Messages"',

  'reply.title': 'Reply to {name}',
  'reply.hint': 'Tap the mic and say your message.',
  'reply.tapToSpeak': 'Tap and say your reply',
  'reply.send': 'Send message',
  'reply.openWhatsApp': 'Open WhatsApp instead',
  'reply.sent': 'Message sent',
  'reply.failed': 'Could not send. Try opening WhatsApp.',

  'caregiver.title': 'Caregiver',
  'caregiver.contacts': 'Contacts',
  'caregiver.noContacts': 'No contacts yet.',
  'caregiver.addContact': 'Add contact',
  'caregiver.editContact': 'Edit contact',
  'caregiver.checkCall': 'Check call',
  'caregiver.name': 'Name',
  'caregiver.namePlaceholder': 'Example: Mangesh',
  'caregiver.phone': 'WhatsApp number',
  'caregiver.phonePlaceholder': '10 digit number or with country code',
  'caregiver.spokenName': 'Name grandma says',
  'caregiver.spokenNamePlaceholder': 'Optional, e.g. Mangesh',
  'caregiver.photo': 'Photo',
  'caregiver.choosePhoto': 'Choose photo',
  'caregiver.removePhoto': 'Remove photo',
  'caregiver.saveContact': 'Save contact',
  'caregiver.deleteContact': 'Delete contact',
  'caregiver.deleteContactTitle': 'Delete {name}?',
  'caregiver.invalidName': 'Please enter a name.',
  'caregiver.invalidPhone': 'Please enter a valid phone number.',
  'caregiver.language': 'Language',
  'caregiver.languageEnglish': 'English',
  'caregiver.languageHindi': 'Hindi',
  'caregiver.languageMarathi': 'Marathi',
  'caregiver.homeApp': 'Home app',
  'caregiver.isDefaultLauncher': 'helperapp is the Home app.',
  'caregiver.notDefaultLauncher': 'helperapp is not the Home app yet.',
  'caregiver.openHomeSettings': 'Set helperapp as Home app',
  'caregiver.battery': 'Battery settings',
  'caregiver.batteryIntro':
    'Samsung stops apps in the background. Do these steps so helperapp and WhatsApp keep working:',
  'caregiver.batteryStep1': '1. Allow helperapp to run without battery limits.',
  'caregiver.batteryStep2': '2. Remove battery limits from WhatsApp.',
  'caregiver.batteryStep3': '3. Do not clear helperapp from recent apps.',
  'caregiver.batteryStatusOn': 'Battery optimization is off for helperapp.',
  'caregiver.batteryStatusOff': 'Battery optimization is ON for helperapp.',
  'caregiver.openBatterySettings': 'Open battery settings',
  'caregiver.openAppSettings': 'Open helperapp settings',
  'caregiver.notifications': 'Notification access',
  'caregiver.notificationsNote': 'Needed for reading messages (Phase 4).',
  'caregiver.notificationsGranted': 'Notification access is on.',
  'caregiver.notificationsDenied': 'Notification access is off.',
  'caregiver.openNotificationAccess': 'Open notification access',
  'caregiver.backToHome': 'Back to home',
} as const;

export type StringKey = keyof typeof en;

const hi: Record<StringKey, string> = {
  'common.back': 'वापस',
  'common.save': 'सहेजें',
  'common.cancel': 'रद्द करें',
  'common.delete': 'हटाएं',
  'common.edit': 'बदलें',

  'home.emptyContacts': 'अभी कोई संपर्क नहीं। परिवार से जोड़ने को कहें।',
  'home.addContacts': 'संपर्क जोड़ें',
  'home.greeting': 'नमस्ते',
  'home.speak': 'बोलें',
  'home.call': 'कॉल',
  'home.youtube': 'यूट्यूब',
  'home.messages': 'संदेश',

  'confirm.title': '{name} को कॉल करें?',
  'confirm.yes': 'हाँ, कॉल करें',
  'confirm.yesVideo': 'हाँ, वीडियो कॉल',
  'confirm.no': 'नहीं, वापस जाएं',
  'confirm.calling': '{name} को कॉल कर रहे हैं',
  'confirm.openFailed': 'व्हाट्सऐप नहीं खुला। परिवार से मदद लें।',
  'confirm.callFailed': 'कॉल नहीं हो पाई। चैट खोल रहे हैं।',
  'confirm.contactNotFound': 'यह नंबर व्हाट्सऐप संपर्क में नहीं है। चैट खोल रहे हैं।',
  'confirm.permissionDenied': 'व्हाट्सऐप पर कॉल करने के लिए संपर्क की अनुमति चाहिए।',
  'confirm.openSettings': 'सेटिंग खोलें',
  'confirm.whatsappMissing': 'व्हाट्सऐप नहीं है। परिवार से मदद लें।',
  'confirm.notFound': 'यह संपर्क नहीं मिला।',

  'messages.title': 'संदेश',
  'messages.placeholder': 'अभी कोई संदेश नहीं। व्हाट्सऐप संदेश यहाँ दिखेंगे।',
  'messages.noAccess': 'सूचना की पहुँच बंद है। व्हाट्सऐप संदेश देखने के लिए इसे चालू करें।',
  'messages.reply': 'जवाब दें',

  'voice.title': 'बोलें',
  'voice.tapToSpeak': 'दबाएं और बोलें',
  'voice.listening': 'सुन रहे हैं...',
  'voice.notUnderstood': 'समझ नहीं आया। फिर से बोलें।',
  'voice.micDenied': 'माइक की अनुमति चाहिए।',
  'voice.unavailable': 'आवाज़ के लिए helperapp का इंस्टॉल किया ऐप चाहिए, Expo Go नहीं।',
  'voice.error': 'आवाज़ में गड़बड़ी। फिर से कोशिश करें।',
  'voice.examples': 'बोलें: "मंगेश को कॉल", "यूट्यूब खोलो" या "संदेश"',

  'reply.title': '{name} को जवाब',
  'reply.hint': 'माइक दबाएं और अपना जवाब बोलें।',
  'reply.tapToSpeak': 'दबाएं और जवाब बोलें',
  'reply.send': 'संदेश भेजें',
  'reply.openWhatsApp': 'व्हाट्सऐप खोलें',
  'reply.sent': 'संदेश भेज दिया',
  'reply.failed': 'नहीं भेजा जा सका। व्हाट्सऐप खोलें।',

  'caregiver.title': 'देखभालकर्ता',
  'caregiver.contacts': 'संपर्क',
  'caregiver.noContacts': 'अभी कोई संपर्क नहीं।',
  'caregiver.addContact': 'संपर्क जोड़ें',
  'caregiver.editContact': 'संपर्क बदलें',
  'caregiver.checkCall': 'कॉल जाँचें',
  'caregiver.name': 'नाम',
  'caregiver.namePlaceholder': 'उदाहरण: मंगेश',
  'caregiver.phone': 'व्हाट्सऐप नंबर',
  'caregiver.phonePlaceholder': '10 अंकों का नंबर या देश कोड के साथ',
  'caregiver.spokenName': 'बोलने का नाम',
  'caregiver.spokenNamePlaceholder': 'वैकल्पिक, जैसे मंगेश',
  'caregiver.photo': 'फ़ोटो',
  'caregiver.choosePhoto': 'फ़ोटो चुनें',
  'caregiver.removePhoto': 'फ़ोटो हटाएं',
  'caregiver.saveContact': 'संपर्क सहेजें',
  'caregiver.deleteContact': 'संपर्क हटाएं',
  'caregiver.deleteContactTitle': '{name} को हटाएं?',
  'caregiver.invalidName': 'कृपया नाम लिखें।',
  'caregiver.invalidPhone': 'कृपया सही फ़ोन नंबर लिखें।',
  'caregiver.language': 'भाषा',
  'caregiver.languageEnglish': 'अंग्रेज़ी',
  'caregiver.languageHindi': 'हिंदी',
  'caregiver.languageMarathi': 'मराठी',
  'caregiver.homeApp': 'होम ऐप',
  'caregiver.isDefaultLauncher': 'helperapp होम ऐप है।',
  'caregiver.notDefaultLauncher': 'helperapp अभी होम ऐप नहीं है।',
  'caregiver.openHomeSettings': 'helperapp को होम ऐप बनाएं',
  'caregiver.battery': 'बैटरी सेटिंग',
  'caregiver.batteryIntro':
    'सैमसंग बैकग्राउंड ऐप बंद कर देता है। ये कदम करें ताकि helperapp और व्हाट्सऐप चलते रहें:',
  'caregiver.batteryStep1': '1. helperapp को बैटरी सीमा के बिना चलने दें।',
  'caregiver.batteryStep2': '2. व्हाट्सऐप की बैटरी सीमा हटाएं।',
  'caregiver.batteryStep3': '3. helperapp को हाल के ऐप्स से न हटाएं।',
  'caregiver.batteryStatusOn': 'helperapp के लिए बैटरी सीमा बंद है।',
  'caregiver.batteryStatusOff': 'helperapp के लिए बैटरी सीमा चालू है।',
  'caregiver.openBatterySettings': 'बैटरी सेटिंग खोलें',
  'caregiver.openAppSettings': 'helperapp सेटिंग खोलें',
  'caregiver.notifications': 'सूचना की पहुँच',
  'caregiver.notificationsNote': 'संदेश पढ़ने के लिए (चरण 4)।',
  'caregiver.notificationsGranted': 'सूचना की पहुँच चालू है।',
  'caregiver.notificationsDenied': 'सूचना की पहुँच बंद है।',
  'caregiver.openNotificationAccess': 'सूचना पहुँच खोलें',
  'caregiver.backToHome': 'होम पर वापस',
};

const mr: Record<StringKey, string> = {
  'common.back': 'मागे',
  'common.save': 'जतन करा',
  'common.cancel': 'रद्द करा',
  'common.delete': 'काढा',
  'common.edit': 'बदला',

  'home.emptyContacts': 'अजून संपर्क नाही. कुटुंबाला जोडायला सांगा.',
  'home.addContacts': 'संपर्क जोडा',
  'home.greeting': 'नमस्कार',
  'home.speak': 'बोला',
  'home.call': 'कॉल',
  'home.youtube': 'यूट्यूब',
  'home.messages': 'संदेश',

  'confirm.title': '{name} ला कॉल करायचा?',
  'confirm.yes': 'होय, कॉल करा',
  'confirm.yesVideo': 'होय, व्हिडिओ कॉल',
  'confirm.no': 'नाही, मागे जा',
  'confirm.calling': '{name} ला कॉल करत आहे',
  'confirm.openFailed': 'व्हॉट्सॅप उघडला नाही. कुटुंबाकडून मदत घ्या.',
  'confirm.callFailed': 'कॉल झाला नाही. चॅट उघडत आहे.',
  'confirm.contactNotFound': 'हा नंबर व्हॉट्सॅप संपर्कात नाही. चॅट उघडत आहे.',
  'confirm.permissionDenied': 'व्हॉट्सॅपवर कॉल करण्यासाठी संपर्काची परवानगी हवी.',
  'confirm.openSettings': 'सेटिंग उघडा',
  'confirm.whatsappMissing': 'व्हॉट्सॅप नाही. कुटुंबाकडून मदत घ्या.',
  'confirm.notFound': 'हा संपर्क सापडला नाही.',

  'messages.title': 'संदेश',
  'messages.placeholder': 'अजून संदेश नाही. व्हॉट्सॅप संदेश इथे दिसतील.',
  'messages.noAccess': 'सूचना प्रवेश बंद आहे. व्हॉट्सॅप संदेश पाहण्यासाठी तो चालू करा.',
  'messages.reply': 'उत्तर द्या',

  'voice.title': 'बोला',
  'voice.tapToSpeak': 'दाबा आणि बोला',
  'voice.listening': 'ऐकत आहे...',
  'voice.notUnderstood': 'समजले नाही. पुन्हा बोला.',
  'voice.micDenied': 'माइकची परवानगी हवी.',
  'voice.unavailable': 'आवाजासाठी helperapp चे इंस्टॉल केलेले ॲप हवे, Expo Go नाही.',
  'voice.error': 'आवाजात अडचण. पुन्हा प्रयत्न करा.',
  'voice.examples': 'बोला: "मंगेशला कॉल", "यूट्यूब उघडा" किंवा "संदेश"',

  'reply.title': '{name} ला उत्तर',
  'reply.hint': 'माइक दाबा आणि तुमचे उत्तर बोला.',
  'reply.tapToSpeak': 'दाबा आणि उत्तर बोला',
  'reply.send': 'संदेश पाठवा',
  'reply.openWhatsApp': 'व्हॉट्सॅप उघडा',
  'reply.sent': 'संदेश पाठवला',
  'reply.failed': 'पाठवता आला नाही. व्हॉट्सॅप उघडा.',

  'caregiver.title': 'काळजीवाहक',
  'caregiver.contacts': 'संपर्क',
  'caregiver.noContacts': 'अजून संपर्क नाही.',
  'caregiver.addContact': 'संपर्क जोडा',
  'caregiver.editContact': 'संपर्क बदला',
  'caregiver.checkCall': 'कॉल तपासा',
  'caregiver.name': 'नाव',
  'caregiver.namePlaceholder': 'उदाहरण: मंगेश',
  'caregiver.phone': 'व्हॉट्सॅप नंबर',
  'caregiver.phonePlaceholder': '10 अंकी नंबर किंवा देश कोडसह',
  'caregiver.spokenName': 'बोलण्याचे नाव',
  'caregiver.spokenNamePlaceholder': 'ऐच्छिक, उदा. मंगेश',
  'caregiver.photo': 'फोटो',
  'caregiver.choosePhoto': 'फोटो निवडा',
  'caregiver.removePhoto': 'फोटो काढा',
  'caregiver.saveContact': 'संपर्क जतन करा',
  'caregiver.deleteContact': 'संपर्क काढा',
  'caregiver.deleteContactTitle': '{name} ला काढायचं?',
  'caregiver.invalidName': 'कृपया नाव लिहा.',
  'caregiver.invalidPhone': 'कृपया योग्य फोन नंबर लिहा.',
  'caregiver.language': 'भाषा',
  'caregiver.languageEnglish': 'इंग्रजी',
  'caregiver.languageHindi': 'हिंदी',
  'caregiver.languageMarathi': 'मराठी',
  'caregiver.homeApp': 'होम ॲप',
  'caregiver.isDefaultLauncher': 'helperapp होम ॲप आहे.',
  'caregiver.notDefaultLauncher': 'helperapp अजून होम ॲप नाही.',
  'caregiver.openHomeSettings': 'helperapp होम ॲप करा',
  'caregiver.battery': 'बॅटरी सेटिंग',
  'caregiver.batteryIntro':
    'सॅमसंग बॅकग्राउंड ॲप बंद करते. हे टप्पे करा म्हणजे helperapp आणि व्हॉट्सॅप चालू राहतील:',
  'caregiver.batteryStep1': '1. helperapp ला बॅटरी मर्यादेशिवाय चालू द्या.',
  'caregiver.batteryStep2': '2. व्हॉट्सॅपची बॅटरी मर्यादा काढा.',
  'caregiver.batteryStep3': '3. helperapp अलीकडील ॲपमधून काढू नका.',
  'caregiver.batteryStatusOn': 'helperapp साठी बॅटरी मर्यादा बंद आहे.',
  'caregiver.batteryStatusOff': 'helperapp साठी बॅटरी मर्यादा चालू आहे.',
  'caregiver.openBatterySettings': 'बॅटरी सेटिंग उघडा',
  'caregiver.openAppSettings': 'helperapp सेटिंग उघडा',
  'caregiver.notifications': 'सूचना प्रवेश',
  'caregiver.notificationsNote': 'संदेश वाचण्यासाठी (टप्पा 4).',
  'caregiver.notificationsGranted': 'सूचना प्रवेश चालू आहे.',
  'caregiver.notificationsDenied': 'सूचना प्रवेश बंद आहे.',
  'caregiver.openNotificationAccess': 'सूचना प्रवेश उघडा',
  'caregiver.backToHome': 'होमवर परत',
};

const dictionaries: Record<Language, Record<StringKey, string>> = { en, hi, mr };

export const LANGUAGE_LABEL_KEYS = {
  en: 'caregiver.languageEnglish',
  hi: 'caregiver.languageHindi',
  mr: 'caregiver.languageMarathi',
} as const satisfies Record<Language, StringKey>;

type I18nContextValue = {
  language: Language;
  setLanguage: (language: Language) => Promise<void>;
  t: (key: StringKey, params?: Record<string, string | number>) => string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>('en');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(LANGUAGE_STORAGE_KEY)
      .then((saved) => {
        if (saved === 'en' || saved === 'hi' || saved === 'mr') {
          setLanguageState(saved);
        }
      })
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);

  const setLanguage = useCallback(async (next: Language) => {
    setLanguageState(next);
    await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, next);
  }, []);

  const t = useCallback(
    (key: StringKey, params?: Record<string, string | number>) => {
      let text = dictionaries[language][key] ?? dictionaries.en[key] ?? key;
      if (params) {
        for (const [name, value] of Object.entries(params)) {
          text = text.split(`{${name}}`).join(String(value));
        }
      }
      return text;
    },
    [language]
  );

  const value = useMemo(() => ({ language, setLanguage, t }), [language, setLanguage, t]);

  if (!ready) {
    return null;
  }

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useI18n must be used inside LanguageProvider');
  }
  return context;
}
