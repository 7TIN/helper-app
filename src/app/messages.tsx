import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BigButton } from '@/components/BigButton';
import { useI18n } from '@/i18n';
import { colors, spacing } from '@/theme';

export default function MessagesScreen() {
  const router = useRouter();
  const { t } = useI18n();

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.center}>
        <Text style={styles.title}>{t('messages.title')}</Text>
        <Text style={styles.placeholder}>{t('messages.placeholder')}</Text>
      </View>
      <BigButton label={t('common.back')} onPress={goBack} color={colors.no} minHeight={120} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.screen,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
  },
  title: {
    fontSize: 44,
    fontWeight: '900',
    color: colors.text,
  },
  placeholder: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
    lineHeight: 38,
  },
});
