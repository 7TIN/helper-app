import { useCallback, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BigButton } from '@/components/BigButton';
import { LANGUAGE_LABEL_KEYS, LANGUAGES, useI18n } from '@/i18n';
import {
  hasNotificationAccess,
  isDefaultLauncher,
  isIgnoringBatteryOptimizations,
  openAppSettings,
  openBatteryOptimizationSettings,
  openHomeSettings,
  openNotificationAccessSettings,
} from '@/services/native';
import { colors, spacing } from '@/theme';

/** Caregiver settings. Contacts are managed separately on the Contacts screen. */
export default function CaregiverScreen() {
  const router = useRouter();
  const { t, language, setLanguage } = useI18n();

  const [isHome, setIsHome] = useState(false);
  const [batteryFree, setBatteryFree] = useState(false);
  const [notificationAccess, setNotificationAccess] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setIsHome(isDefaultLauncher());
      setBatteryFree(isIgnoringBatteryOptimizations());
      setNotificationAccess(hasNotificationAccess());
    }, [])
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>{t('caregiver.title')}</Text>

        <Section title={t('caregiver.language')}>
          <View style={styles.languageRow}>
            {LANGUAGES.map((lang) => {
              const active = language === lang;
              return (
                <Pressable
                  key={lang}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => void setLanguage(lang)}
                  style={[styles.languageButton, active && styles.languageButtonActive]}
                >
                  <Text style={[styles.languageText, active && styles.languageTextActive]}>
                    {t(LANGUAGE_LABEL_KEYS[lang])}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Section>

        <Section title={t('caregiver.homeApp')}>
          <Text style={[styles.body, isHome ? styles.good : styles.bad]}>
            {isHome ? t('caregiver.isDefaultLauncher') : t('caregiver.notDefaultLauncher')}
          </Text>
          <BigButton
            label={t('caregiver.openHomeSettings')}
            onPress={openHomeSettings}
            color="#0D47A1"
            minHeight={60}
            fontSize={20}
          />
        </Section>

        <Section title={t('caregiver.battery')}>
          <Text style={styles.body}>{t('caregiver.batteryIntro')}</Text>
          <Text style={[styles.body, batteryFree ? styles.good : styles.bad]}>
            {batteryFree ? t('caregiver.batteryStatusOn') : t('caregiver.batteryStatusOff')}
          </Text>
          <Text style={styles.body}>{t('caregiver.batteryStep1')}</Text>
          <Text style={styles.body}>{t('caregiver.batteryStep2')}</Text>
          <Text style={styles.body}>{t('caregiver.batteryStep3')}</Text>
          <BigButton
            label={t('caregiver.openBatterySettings')}
            onPress={openBatteryOptimizationSettings}
            color="#E65100"
            minHeight={60}
            fontSize={20}
          />
          <BigButton
            label={t('caregiver.openAppSettings')}
            onPress={openAppSettings}
            color="#37474F"
            minHeight={60}
            fontSize={20}
          />
        </Section>

        <Section title={t('caregiver.notifications')}>
          <Text style={styles.body}>{t('caregiver.notificationsNote')}</Text>
          <Text style={[styles.body, notificationAccess ? styles.good : styles.bad]}>
            {notificationAccess
              ? t('caregiver.notificationsGranted')
              : t('caregiver.notificationsDenied')}
          </Text>
          <BigButton
            label={t('caregiver.openNotificationAccess')}
            onPress={openNotificationAccessSettings}
            color="#4A148C"
            minHeight={60}
            fontSize={20}
          />
        </Section>

        <BigButton
          label={t('caregiver.backToHome')}
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace('/');
          }}
          color={colors.no}
          minHeight={64}
          fontSize={22}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.screen,
    paddingBottom: 40,
    gap: spacing.gap,
  },
  title: {
    fontSize: 36,
    fontWeight: '900',
    color: colors.text,
    marginBottom: 4,
  },
  section: {
    backgroundColor: colors.card,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#DDD5C6',
    padding: 14,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: colors.text,
    borderLeftWidth: 6,
    borderLeftColor: colors.primary,
    paddingLeft: 10,
  },
  body: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    lineHeight: 26,
  },
  good: {
    color: colors.primary,
    fontWeight: '800',
  },
  bad: {
    color: colors.danger,
    fontWeight: '800',
  },
  languageRow: {
    flexDirection: 'row',
    gap: 8,
  },
  languageButton: {
    flex: 1,
    minHeight: 56,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#B0A89A',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  languageButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  languageText: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  languageTextActive: {
    color: '#FFFFFF',
  },
});
