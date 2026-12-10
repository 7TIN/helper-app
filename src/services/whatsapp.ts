import { Linking } from 'react-native';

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

/**
 * FRAGILE BOUNDARY - the only place that decides how a call is started.
 *
 * Phase 1: opens the WhatsApp chat, where the call button can be tapped.
 * Phase 2: replace the body with the native WhatsApp VoIP call URI
 *          (ContactsContract data row + ACTION_VIEW, package com.whatsapp).
 * Keep this signature stable: the UI only calls callContact().
 */
export async function callContact(phone: string, _video = false): Promise<void> {
  await openChat(phone);
}
