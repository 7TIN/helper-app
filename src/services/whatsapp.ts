import { Linking, PermissionsAndroid, Platform } from 'react-native';

import { startWhatsAppCall } from './native';

export type CallContactResult =
  | 'started'
  | 'fallback-chat'
  | 'permission-denied'
  | 'contact-not-found'
  | 'whatsapp-missing'
  | 'failed';

/**
 * Digits-only number with country code.
 * A 10 digit number is assumed to be Indian (+91) because the family lives in India.
 * Anything longer is kept as entered (country code included).
 */
export function normalizePhone(input: string): string {
  let digits = input.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  if (digits.length === 10) {
    digits = `91${digits}`;
  }
  return digits;
}

/** Opens a WhatsApp chat. text pre-fills the message box. */
export async function openChat(phone: string, text?: string): Promise<void> {
  const digits = normalizePhone(phone);
  const query = text ? `?text=${encodeURIComponent(text)}` : '';
  await Linking.openURL(`https://wa.me/${digits}${query}`);
}

/** +91 98765 43210 for Indian numbers, otherwise +<digits>. */
export function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  return `+${digits}`;
}

/** Opens WhatsApp's contact picker with a pre-filled message. */
export async function openChatWithText(text: string, phone?: string): Promise<void> {
  const digits = phone ? normalizePhone(phone) : '';
  await Linking.openURL(`https://wa.me/${digits}?text=${encodeURIComponent(text)}`);
}

async function ensureContactsPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try {
    const already = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_CONTACTS);
    if (already) return true;
    const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.READ_CONTACTS);
    return result === PermissionsAndroid.RESULTS.GRANTED;
  } catch {
    return false;
  }
}

/**
 * FRAGILE BOUNDARY - the only place that decides how a call is started.
 * The WhatsApp VoIP intent lives in HelperappNativeModule.kt; this function
 * only orchestrates permission and fallback.
 */
export async function callContact(phone: string, video = false): Promise<CallContactResult> {
  const normalized = normalizePhone(phone);
  let result = await startWhatsAppCall(normalized, video);

  if (result === 'no-native') {
    // Expo Go / web: no native call support, open the chat instead.
    try {
      await openChat(phone);
      return 'fallback-chat';
    } catch {
      return 'failed';
    }
  }

  if (result === 'permission-denied') {
    const granted = await ensureContactsPermission();
    if (!granted) return 'permission-denied';
    result = await startWhatsAppCall(normalized, video);
    if (result === 'no-native') return 'failed';
  }

  return result;
}
