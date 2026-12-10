import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Contact } from '../types';

const CONTACTS_KEY = 'helperapp.contacts.v1';

function isContact(value: unknown): value is Contact {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<Contact>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    typeof candidate.phoneE164 === 'string' &&
    typeof candidate.spokenName === 'string' &&
    (candidate.photoUri === undefined || typeof candidate.photoUri === 'string')
  );
}

export async function getContacts(): Promise<Contact[]> {
  const raw = await AsyncStorage.getItem(CONTACTS_KEY);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isContact) : [];
  } catch {
    return [];
  }
}

export async function saveContacts(contacts: Contact[]): Promise<void> {
  await AsyncStorage.setItem(CONTACTS_KEY, JSON.stringify(contacts));
}

export async function upsertContact(contact: Contact): Promise<void> {
  const contacts = await getContacts();
  const index = contacts.findIndex((item) => item.id === contact.id);
  if (index >= 0) {
    contacts[index] = contact;
  } else {
    contacts.push(contact);
  }
  await saveContacts(contacts);
}

export async function deleteContact(id: string): Promise<void> {
  const contacts = await getContacts();
  await saveContacts(contacts.filter((item) => item.id !== id));
}

export async function findContact(id: string): Promise<Contact | null> {
  const contacts = await getContacts();
  return contacts.find((item) => item.id === id) ?? null;
}
