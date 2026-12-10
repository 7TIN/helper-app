import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BigButton } from '@/components/BigButton';
import { useContacts } from '@/hooks/useContacts';
import { useDictation } from '@/hooks/useDictation';
import { ttsLocale, useI18n } from '@/i18n';
import { tapFeedback } from '@/services/haptics';
import { speak } from '@/services/speech';
import { parseVoiceIntent } from '@/services/voice';
import { openYouTube } from '@/services/youtube';
import { colors, spacing } from '@/theme';

export default function VoiceScreen() {
  const router = useRouter();
  const { t, language } = useI18n();
  const { contacts } = useContacts();
  const locale = ttsLocale[language];
  const [status, setStatus] = useState<string | null>(null);

  const handleFinal = useCallback(
    (text: string) => {
      const intent = parseVoiceIntent(text, contacts);

      if (intent.type === 'call') {
        router.replace({
          pathname: '/confirm-call',
          params: { id: intent.contactId, video: intent.video ? '1' : '0' },
        });
        return;
      }
      if (intent.type === 'youtube') {
        void openYouTube();
        router.back();
        return;
      }
      if (intent.type === 'messages') {
        router.replace('/messages');
        return;
      }

      const message = t('voice.notUnderstood');
      setStatus(message);
      speak(message, locale);
    },
    [contacts, locale, router, t]
  );

  const { available, listening, transcript, error, start, stop } = useDictation(
    language,
    handleFinal
  );

  const handleMic = async () => {
    void tapFeedback();
    if (listening) {
      stop();
      return;
    }
    setStatus(null);
    const started = await start();
    if (!started) {
      const message = available ? t('voice.micDenied') : t('voice.unavailable');
      setStatus(message);
      speak(message, locale);
    }
  };

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.center}>
        <Text style={styles.title}>{t('voice.title')}</Text>

        <BigButton
          label={listening ? t('voice.listening') : t('voice.tapToSpeak')}
          onPress={() => void handleMic()}
          color={listening ? colors.danger : '#6A1B9A'}
          minHeight={170}
          fontSize={32}
          icon="🎤"
        />

        {transcript ? <Text style={styles.transcript}>{transcript}</Text> : null}

        {status ? (
          <Text style={styles.status}>{status}</Text>
        ) : !transcript ? (
          <Text style={styles.hint}>{t('voice.examples')}</Text>
        ) : null}

        {error ? <Text style={styles.error}>{t('voice.error')}</Text> : null}
      </View>

      <BigButton label={t('common.back')} onPress={goBack} color={colors.no} minHeight={100} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.screen,
    gap: spacing.gap,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    gap: 20,
  },
  title: {
    fontSize: 40,
    fontWeight: '900',
    color: colors.text,
    textAlign: 'center',
  },
  transcript: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.text,
    textAlign: 'center',
    lineHeight: 42,
  },
  status: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.danger,
    textAlign: 'center',
    lineHeight: 34,
  },
  hint: {
    fontSize: 22,
    fontWeight: '600',
    color: '#333333',
    textAlign: 'center',
    lineHeight: 30,
  },
  error: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.danger,
    textAlign: 'center',
  },
});
