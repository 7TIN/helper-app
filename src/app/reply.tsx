import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BigButton } from '@/components/BigButton';
import { useDictation } from '@/hooks/useDictation';
import { ttsLocale, useI18n } from '@/i18n';
import { replyToNotification } from '@/services/native';
import { speak } from '@/services/speech';
import { findContactByName } from '@/services/voice';
import { openChatWithText } from '@/services/whatsapp';
import { getContacts } from '@/storage/contacts';
import { colors, spacing } from '@/theme';

export default function ReplyScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ key?: string; sender?: string }>();
  const { t, language } = useI18n();
  const locale = ttsLocale[language];

  const key = typeof params.key === 'string' ? params.key : '';
  const sender = typeof params.sender === 'string' ? params.sender : '';

  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [fallbackPhone, setFallbackPhone] = useState<string | undefined>(undefined);

  const { available, listening, transcript, start, stop } = useDictation(language);

  // If the sender is one of our saved contacts, the wa.me fallback can address them.
  useEffect(() => {
    let active = true;
    void getContacts().then((contacts) => {
      const match = findContactByName(sender, contacts);
      if (active) setFallbackPhone(match?.phoneE164);
    });
    return () => {
      active = false;
    };
  }, [sender]);

  const handleMic = async () => {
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

  const send = async () => {
    const message = transcript.trim();
    if (!message || sending) return;
    setSending(true);
    setStatus(null);

    const result = await replyToNotification(key, message);
    if (result === 'sent') {
      speak(t('reply.sent'), locale);
      if (router.canGoBack()) router.back();
      else router.replace('/messages');
      return;
    }

    setSending(false);
    const failure = t('reply.failed');
    setStatus(failure);
    speak(failure, locale);
  };

  const openFallback = async () => {
    const message = transcript.trim();
    try {
      await openChatWithText(message, fallbackPhone);
    } catch {
      const failure = t('reply.failed');
      setStatus(failure);
      speak(failure, locale);
    }
  };

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/messages');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.center}>
        <Text style={styles.title}>{t('reply.title', { name: sender || 'WhatsApp' })}</Text>

        <BigButton
          label={listening ? t('voice.listening') : t('reply.tapToSpeak')}
          onPress={() => void handleMic()}
          color={listening ? colors.danger : '#6A1B9A'}
          minHeight={140}
          fontSize={28}
          icon="🎤"
        />

        {transcript ? (
          <Text style={styles.transcript}>{transcript}</Text>
        ) : (
          <Text style={styles.hint}>{t('reply.hint')}</Text>
        )}

        {status ? <Text style={styles.status}>{status}</Text> : null}
      </View>

      <View style={styles.footer}>
        <BigButton
          label={t('reply.send')}
          onPress={() => void send()}
          color={colors.yes}
          minHeight={110}
          disabled={!transcript.trim() || sending}
        />
        <BigButton
          label={t('reply.openWhatsApp')}
          onPress={() => void openFallback()}
          color="#075E54"
          minHeight={80}
          fontSize={24}
        />
        <BigButton
          label={t('common.back')}
          onPress={goBack}
          color={colors.no}
          minHeight={80}
          fontSize={24}
        />
      </View>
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
    gap: 18,
  },
  title: {
    fontSize: 34,
    fontWeight: '900',
    color: colors.text,
    textAlign: 'center',
  },
  transcript: {
    fontSize: 30,
    fontWeight: '800',
    color: colors.text,
    textAlign: 'center',
    lineHeight: 40,
  },
  hint: {
    fontSize: 22,
    fontWeight: '600',
    color: '#333333',
    textAlign: 'center',
  },
  status: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.danger,
    textAlign: 'center',
    lineHeight: 32,
  },
  footer: {
    gap: 10,
  },
});
