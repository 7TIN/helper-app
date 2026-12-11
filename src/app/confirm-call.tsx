import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BigButton } from '@/components/BigButton';
import { ContactAvatar } from '@/components/ContactAvatar';
import { ttsLocale, useI18n } from '@/i18n';
import { strongFeedback, tapFeedback } from '@/services/haptics';
import { openAppSettings } from '@/services/native';
import { speak } from '@/services/speech';
import { callContact, formatPhone, openChat } from '@/services/whatsapp';
import { findContact } from '@/storage/contacts';
import { colors, spacing } from '@/theme';
import type { Contact } from '@/types';

export default function ConfirmCallScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; video?: string }>();
  const { t, language } = useI18n();

  const id = typeof params.id === 'string' ? params.id : undefined;
  const video = params.video === '1';

  const [contact, setContact] = useState<Contact | null>(null);
  const [loaded, setLoaded] = useState(!id);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [permissionBlocked, setPermissionBlocked] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    void findContact(id).then((found) => {
      if (active) {
        setContact(found);
        setLoaded(true);
      }
    });
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!contact) return;
    speak(t('confirm.title', { name: contact.spokenName || contact.name }), ttsLocale[language]);
  }, [contact, language, t]);

  const goBack = () => {
    void tapFeedback();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  const handleYes = async () => {
    if (!contact || busy) return;
    setBusy(true);
    setError(null);
    setPermissionBlocked(false);
    void strongFeedback();
    speak(t('confirm.calling', { name: contact.spokenName || contact.name }), ttsLocale[language]);

    const result = await callContact(contact.phoneE164, video);

    if (result === 'started' || result === 'fallback-chat') {
      if (router.canGoBack()) router.back();
      return;
    }

    if (result === 'contact-not-found' || result === 'failed') {
      const message = t(
        result === 'contact-not-found' ? 'confirm.contactNotFound' : 'confirm.callFailed'
      );
      setError(message);
      speak(message, ttsLocale[language]);
      try {
        await openChat(contact.phoneE164);
        if (router.canGoBack()) router.back();
      } catch {
        setBusy(false);
      }
      return;
    }

    setBusy(false);
    const message = t(
      result === 'permission-denied' ? 'confirm.permissionDenied' : 'confirm.whatsappMissing'
    );
    setError(message);
    setPermissionBlocked(result === 'permission-denied');
    speak(message, ttsLocale[language]);
  };

  if (loaded && !contact) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text style={styles.question}>{t('confirm.notFound')}</Text>
        </View>
        <BigButton label={t('common.back')} onPress={goBack} color={colors.no} minHeight={120} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.center}>
        <View style={styles.personCard}>
          {contact ? (
            <ContactAvatar name={contact.name} photoUri={contact.photoUri} size={120} />
          ) : null}
          <Text style={styles.name}>{contact?.name ?? ''}</Text>
          {contact ? <Text style={styles.phone}>{formatPhone(contact.phoneE164)}</Text> : null}
        </View>
        <Text style={styles.question}>
          {contact ? t('confirm.title', { name: contact.name }) : ''}
        </Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>

      <View style={styles.buttons}>
        {permissionBlocked ? (
          <BigButton
            label={t('confirm.openSettings')}
            onPress={openAppSettings}
            color="#0D47A1"
            minHeight={100}
            fontSize={28}
          />
        ) : null}
        <BigButton
          label={video ? t('confirm.yesVideo') : t('confirm.yes')}
          onPress={() => void handleYes()}
          color={colors.yes}
          minHeight={160}
          icon="📞"
          disabled={busy}
        />
        <BigButton label={t('confirm.no')} onPress={goBack} color={colors.no} minHeight={120} />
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
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
  },
  personCard: {
    width: '100%',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.card,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#E8DFCC',
    padding: 20,
    elevation: 2,
  },
  name: {
    fontSize: 42,
    fontWeight: '900',
    color: colors.text,
    textAlign: 'center',
  },
  phone: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.mutedText,
  },
  question: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.text,
    textAlign: 'center',
    lineHeight: 42,
  },
  error: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.danger,
    textAlign: 'center',
    lineHeight: 32,
  },
  buttons: {
    gap: spacing.gap,
  },
});
