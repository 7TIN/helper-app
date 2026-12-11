import { useCallback, useState, type ReactNode } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';

import { BigButton } from '@/components/BigButton';
import { ContactAvatar } from '@/components/ContactAvatar';
import { useContacts } from '@/hooks/useContacts';
import { LANGUAGE_LABEL_KEYS, LANGUAGES, useI18n } from '@/i18n';
import {
  diagnoseWhatsAppCall,
  hasNotificationAccess,
  isDefaultLauncher,
  isIgnoringBatteryOptimizations,
  openAppSettings,
  openBatteryOptimizationSettings,
  openHomeSettings,
  openNotificationAccessSettings,
} from '@/services/native';
import { normalizePhone } from '@/services/whatsapp';
import { deleteContact, upsertContact } from '@/storage/contacts';
import { colors, spacing } from '@/theme';
import type { Contact } from '@/types';

type Editor =
  | { mode: 'closed' }
  | { mode: 'new' }
  | { mode: 'edit'; contact: Contact };

export default function CaregiverScreen() {
  const router = useRouter();
  const { t, language, setLanguage } = useI18n();
  const { contacts, reload } = useContacts();

  const [editor, setEditor] = useState<Editor>({ mode: 'closed' });
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [spokenName, setSpokenName] = useState('');
  const [photoUri, setPhotoUri] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | null>(null);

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

  const closeEditor = () => setEditor({ mode: 'closed' });

  const openNew = () => {
    setEditor({ mode: 'new' });
    setName('');
    setPhone('');
    setSpokenName('');
    setPhotoUri(undefined);
    setFormError(null);
  };

  const openEdit = (contact: Contact) => {
    setEditor({ mode: 'edit', contact });
    setName(contact.name);
    setPhone(contact.phoneE164);
    setSpokenName(contact.spokenName);
    setPhotoUri(contact.photoUri);
    setFormError(null);
  };

  const pickPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.4,
      base64: true,
    });
    if (result.canceled) return;

    const asset = result.assets?.[0];
    if (!asset?.base64) return;

    // Stored as a data URI in AsyncStorage: the picker's cache file would not
    // survive a phone restart.
    setPhotoUri(`data:${asset.mimeType ?? 'image/jpeg'};base64,${asset.base64}`);
  };

  const saveContact = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError(t('caregiver.invalidName'));
      return;
    }
    const normalized = normalizePhone(phone);
    if (normalized.length < 10) {
      setFormError(t('caregiver.invalidPhone'));
      return;
    }

    const existing = editor.mode === 'edit' ? editor.contact : undefined;
    const contact: Contact = {
      id: existing?.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: trimmedName,
      phoneE164: normalized,
      photoUri,
      spokenName: spokenName.trim() || trimmedName,
    };

    await upsertContact(contact);
    await reload();
    closeEditor();
  };

  const confirmDelete = (contact: Contact) => {
    Alert.alert(t('caregiver.deleteContactTitle', { name: contact.name }), undefined, [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          void (async () => {
            await deleteContact(contact.id);
            await reload();
            if (editor.mode === 'edit' && editor.contact.id === contact.id) {
              closeEditor();
            }
          })();
        },
      },
    ]);
  };

  const checkCall = async (contact: Contact) => {
    const diagnostics = await diagnoseWhatsAppCall(contact.phoneE164);
    if (!diagnostics) {
      Alert.alert(contact.name, 'Native module not available (Expo Go?).');
      return;
    }
    const yesNo = (value: boolean | undefined) => (value ? 'yes' : 'no');
    Alert.alert(
      contact.name,
      [
        `permission: ${yesNo(diagnostics.permissionGranted)}`,
        `WhatsApp installed: ${yesNo(diagnostics.whatsappInstalled)}`,
        `digits stored: ${diagnostics.numberDigits ?? '?'}`,
        `phone contact matches: ${diagnostics.phoneContactMatches ?? '?'}`,
        `WhatsApp voice rows: ${diagnostics.voiceRows ?? '?'}`,
        `WhatsApp video rows: ${diagnostics.videoRows ?? '?'}`,
        `voice match: ${yesNo(diagnostics.voiceMatch)}`,
        `video match: ${yesNo(diagnostics.videoMatch)}`,
      ].join('\n')
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>{t('caregiver.title')}</Text>

        <Section title={t('caregiver.contacts')}>
          {contacts.length === 0 ? (
            <Text style={styles.body}>{t('caregiver.noContacts')}</Text>
          ) : (
            contacts.map((contact) => (
              <View key={contact.id} style={styles.contactCard}>
                <View style={styles.contactMain}>
                  <ContactAvatar name={contact.name} photoUri={contact.photoUri} size={48} />
                  <View style={styles.contactInfo}>
                    <Text style={styles.contactName}>{contact.name}</Text>
                    <Text style={styles.contactPhone}>{contact.phoneE164}</Text>
                  </View>
                </View>
                <View style={styles.contactActions}>
                  <Pressable
                    accessibilityRole="button"
                    style={styles.smallButton}
                    onPress={() => openEdit(contact)}
                  >
                    <Text style={styles.smallButtonText}>{t('common.edit')}</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    style={styles.smallButton}
                    onPress={() => void checkCall(contact)}
                  >
                    <Text style={styles.smallButtonText}>{t('caregiver.checkCall')}</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    style={[styles.smallButton, styles.dangerButton]}
                    onPress={() => confirmDelete(contact)}
                  >
                    <Text style={styles.smallButtonText}>{t('common.delete')}</Text>
                  </Pressable>
                </View>
              </View>
            ))
          )}
          <BigButton
            label={t('caregiver.addContact')}
            onPress={openNew}
            color={colors.primary}
            minHeight={60}
            fontSize={20}
          />
        </Section>

        {editor.mode !== 'closed' ? (
          <Section
            title={editor.mode === 'new' ? t('caregiver.addContact') : t('caregiver.editContact')}
          >
            <Field label={t('caregiver.name')}>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder={t('caregiver.namePlaceholder')}
                placeholderTextColor="#666666"
                style={styles.input}
              />
            </Field>

            <Field label={t('caregiver.phone')}>
              <TextInput
                value={phone}
                onChangeText={setPhone}
                placeholder={t('caregiver.phonePlaceholder')}
                placeholderTextColor="#666666"
                keyboardType="phone-pad"
                style={styles.input}
              />
            </Field>

            <Field label={t('caregiver.spokenName')}>
              <TextInput
                value={spokenName}
                onChangeText={setSpokenName}
                placeholder={t('caregiver.spokenNamePlaceholder')}
                placeholderTextColor="#666666"
                style={styles.input}
              />
            </Field>

            <Field label={t('caregiver.photo')}>
              <View style={styles.photoRow}>
                {photoUri ? (
                  <Image source={{ uri: photoUri }} style={styles.photoPreview} />
                ) : (
                  <View style={[styles.photoPreview, styles.photoPlaceholder]}>
                    <Text style={styles.photoPlaceholderText}>👤</Text>
                  </View>
                )}
                <View style={styles.photoButtons}>
                  <BigButton
                    label={t('caregiver.choosePhoto')}
                    onPress={() => void pickPhoto()}
                    color="#37474F"
                    minHeight={52}
                    fontSize={18}
                  />
                  {photoUri ? (
                    <BigButton
                      label={t('caregiver.removePhoto')}
                      onPress={() => setPhotoUri(undefined)}
                      color="#6D4C41"
                      minHeight={52}
                      fontSize={18}
                    />
                  ) : null}
                </View>
              </View>
            </Field>

            {formError ? <Text style={styles.formError}>{formError}</Text> : null}

            <BigButton
              label={t('caregiver.saveContact')}
              onPress={() => void saveContact()}
              color={colors.primary}
              minHeight={64}
              fontSize={22}
            />
            <BigButton
              label={t('common.cancel')}
              onPress={closeEditor}
              color={colors.no}
              minHeight={56}
              fontSize={20}
            />
          </Section>
        ) : null}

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

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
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
  contactCard: {
    borderWidth: 2,
    borderColor: '#E4DDD0',
    borderRadius: 14,
    padding: 10,
    gap: 8,
  },
  contactMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  contactInfo: {
    flex: 1,
  },
  contactName: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
  },
  contactPhone: {
    fontSize: 16,
    color: '#444444',
  },
  contactActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 8,
  },
  smallButton: {
    backgroundColor: '#37474F',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    minWidth: 72,
    alignItems: 'center',
  },
  dangerButton: {
    backgroundColor: colors.danger,
  },
  smallButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 16,
  },
  field: {
    gap: 4,
  },
  fieldLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  input: {
    borderWidth: 2,
    borderColor: '#B0A89A',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 20,
    color: colors.text,
    backgroundColor: '#FFFFFF',
  },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  photoPreview: {
    width: 84,
    height: 84,
    borderRadius: 42,
  },
  photoPlaceholder: {
    backgroundColor: '#ECEFF1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoPlaceholderText: {
    fontSize: 40,
  },
  photoButtons: {
    flex: 1,
    gap: 6,
  },
  formError: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.danger,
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
