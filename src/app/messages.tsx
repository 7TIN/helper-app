import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BigButton } from '@/components/BigButton';
import { contactTileColor } from '@/config/tiles';
import { ttsLocale, useI18n } from '@/i18n';
import { tapFeedback } from '@/services/haptics';
import {
  getWhatsAppNotifications,
  hasNotificationAccess,
  openNotificationAccessSettings,
  type StoredNotification,
} from '@/services/native';
import { speak } from '@/services/speech';
import { colors, spacing } from '@/theme';

export default function MessagesScreen() {
  const router = useRouter();
  const { t, language } = useI18n();

  const [items, setItems] = useState<StoredNotification[]>([]);
  const [hasAccess, setHasAccess] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void (async () => {
        const access = hasNotificationAccess();
        const stored = await getWhatsAppNotifications();
        if (active) {
          setHasAccess(access);
          setItems(stored);
          setLoaded(true);
        }
      })();
      return () => {
        active = false;
      };
    }, [])
  );

  const readAloud = (item: StoredNotification) => {
    void tapFeedback();
    setSelectedKey(item.key);
    speak(`${item.sender}. ${item.text}`, ttsLocale[language]);
  };

  const selected = items.find((item) => item.key === selectedKey) ?? null;

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      <Text style={styles.title}>{t('messages.title')}</Text>

      {!hasAccess ? (
        <View style={styles.center}>
          <Text style={styles.body}>{t('messages.noAccess')}</Text>
          <BigButton
            label={t('caregiver.openNotificationAccess')}
            onPress={openNotificationAccessSettings}
            color="#4A148C"
            minHeight={90}
            fontSize={24}
          />
          <BigButton
            label={t('common.back')}
            onPress={goBack}
            color={colors.no}
            minHeight={90}
            fontSize={24}
          />
        </View>
      ) : !loaded ? (
        <View style={styles.center} />
      ) : items.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.body}>{t('messages.placeholder')}</Text>
          <BigButton
            label={t('common.back')}
            onPress={goBack}
            color={colors.no}
            minHeight={90}
            fontSize={24}
          />
        </View>
      ) : (
        <>
          <FlatList
            data={items}
            keyExtractor={(item) => item.key}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => {
              const accent = contactTileColor(item.sender);
              return (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => readAloud(item)}
                  style={[
                    styles.card,
                    { borderLeftColor: accent },
                    item.key === selectedKey && styles.cardSelected,
                  ]}
                >
                  <View style={styles.cardHeader}>
                    <View style={[styles.avatar, { backgroundColor: accent }]}>
                      <Text style={styles.avatarText}>
                        {item.sender.trim().charAt(0).toUpperCase() || '?'}
                      </Text>
                    </View>
                    <Text style={styles.sender} numberOfLines={1}>
                      {item.sender}
                    </Text>
                    <Text style={styles.time}>{formatTime(item.postedAt)}</Text>
                  </View>
                  <Text style={styles.messageText} numberOfLines={4}>
                    {item.text}
                  </Text>
                </Pressable>
              );
            }}
          />

          {selected ? (
            <View style={styles.footer}>
              <BigButton
                label={t('messages.reply')}
                onPress={() => {
                  void tapFeedback();
                  router.push({
                    pathname: '/reply',
                    params: { key: selected.key, sender: selected.sender },
                  });
                }}
                color={colors.primary}
                minHeight={90}
                fontSize={26}
              />
            </View>
          ) : (
            <View style={styles.footer}>
              <BigButton
                label={t('common.back')}
                onPress={goBack}
                color={colors.no}
                minHeight={90}
                fontSize={24}
              />
            </View>
          )}
        </>
      )}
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
  title: {
    fontSize: 40,
    fontWeight: '900',
    color: colors.text,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    gap: 16,
  },
  body: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
    lineHeight: 38,
  },
  list: {
    gap: 12,
    paddingBottom: 12,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 20,
    borderWidth: 3,
    borderLeftWidth: 8,
    borderColor: '#DDD5C6',
    padding: 16,
    gap: 10,
  },
  cardSelected: {
    backgroundColor: '#F1F8E9',
    borderTopColor: colors.primary,
    borderRightColor: colors.primary,
    borderBottomColor: colors.primary,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 22,
  },
  sender: {
    flex: 1,
    fontSize: 28,
    fontWeight: '900',
    color: colors.text,
  },
  time: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.mutedText,
  },
  messageText: {
    fontSize: 24,
    fontWeight: '600',
    color: colors.text,
    lineHeight: 32,
  },
  footer: {
    gap: 10,
  },
});

/** 12-hour clock without relying on Intl. */
function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  const hours = date.getHours();
  const hour12 = hours % 12 || 12;
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hour12}:${minutes} ${hours >= 12 ? 'PM' : 'AM'}`;
}
