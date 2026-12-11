import { useCallback } from 'react';
import { BackHandler, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BigButton } from '@/components/BigButton';
import { BigTile } from '@/components/BigTile';
import { CaregiverCorner } from '@/components/CaregiverCorner';
import { ContactAvatar } from '@/components/ContactAvatar';
import { ACTION_TILES, contactTileColor } from '@/config/tiles';
import { useContacts } from '@/hooks/useContacts';
import { useI18n } from '@/i18n';
import { tapFeedback } from '@/services/haptics';
import { openYouTube } from '@/services/youtube';
import { colors, spacing } from '@/theme';
import type { Contact } from '@/types';

export default function HomeScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const { contacts } = useContacts();

  // As a launcher, Back on Home must not close the app (there would be nothing
  // behind it). While any other screen is open, Back works normally.
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => true);
      return () => subscription.remove();
    }, [])
  );

  const openContact = (contact: Contact) => {
    void tapFeedback();
    router.push({ pathname: '/confirm-call', params: { id: contact.id } });
  };

  const handleYouTube = () => {
    void tapFeedback();
    void openYouTube();
  };

  const handleMessages = () => {
    void tapFeedback();
    router.push('/messages');
  };

  const handleVoice = () => {
    void tapFeedback();
    router.push('/voice');
  };

  const handleCaregiver = () => {
    void tapFeedback();
    router.push('/caregiver');
  };

  const handleContacts = () => {
    void tapFeedback();
    router.push('/contacts');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        // Home is designed to fit without scrolling. It only scrolls when the
        // caregiver adds more than six contacts.
        scrollEnabled={contacts.length > 6}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.greeting}>{t('home.greeting')} 👋</Text>

        {contacts.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>👤</Text>
            <Text style={styles.emptyText}>{t('home.emptyContacts')}</Text>
            <BigButton
              label={t('home.addContacts')}
              onPress={handleContacts}
              color={colors.primary}
              minHeight={90}
              fontSize={28}
              icon="➕"
            />
          </View>
        ) : (
          <View style={styles.grid}>
            {contacts.map((contact) => (
              <BigTile
                key={contact.id}
                label={contact.name}
                color={contactTileColor(contact.id)}
                onPress={() => openContact(contact)}
                style={styles.contactTile}
              >
                <View style={styles.contactTop}>
                  <ContactAvatar name={contact.name} photoUri={contact.photoUri} size={64} />
                  <Text style={styles.callIcon}>📞</Text>
                </View>
              </BigTile>
            ))}
          </View>
        )}

        <BigButton
          label={t('home.speak')}
          onPress={handleVoice}
          color="#6A1B9A"
          minHeight={90}
          fontSize={30}
          icon="🎤"
        />

        <View style={styles.actions}>
          <BigTile
            label={t('home.youtube')}
            icon={ACTION_TILES.youtube.icon}
            color={ACTION_TILES.youtube.color}
            onPress={handleYouTube}
            style={styles.actionTile}
          />
          <BigTile
            label={t('home.messages')}
            icon={ACTION_TILES.messages.icon}
            color={ACTION_TILES.messages.color}
            onPress={handleMessages}
            style={styles.actionTile}
          />
        </View>

        {/* Kept visible once contacts exist so family can keep adding people. */}
        {contacts.length > 0 ? (
          <BigButton
            label={t('home.addContacts')}
            onPress={handleContacts}
            color="#37474F"
            minHeight={72}
            fontSize={24}
            icon="➕"
          />
        ) : null}
      </ScrollView>

      <CaregiverCorner onOpen={handleCaregiver} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.screen,
    paddingBottom: 64,
    gap: spacing.gap,
  },
  greeting: {
    fontSize: 30,
    fontWeight: '900',
    color: colors.text,
    marginTop: 2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.gap,
  },
  contactTile: {
    flexGrow: 1,
    flexBasis: '45%',
  },
  contactTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  callIcon: {
    fontSize: 38,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.gap,
  },
  actionTile: {
    flex: 1,
  },
  empty: {
    minHeight: 150,
    borderRadius: 26,
    backgroundColor: colors.card,
    borderWidth: 3,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 18,
  },
  emptyText: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.text,
    textAlign: 'center',
    lineHeight: 36,
  },
  emptyIcon: {
    fontSize: 56,
  },
});
