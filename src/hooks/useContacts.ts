import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import { getContacts } from '../storage/contacts';
import type { Contact } from '../types';

/** Contacts, reloaded every time the screen comes back into focus. */
export function useContacts() {
  const [contacts, setContacts] = useState<Contact[]>([]);

  const reload = useCallback(async () => {
    setContacts(await getContacts());
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload])
  );

  return { contacts, reload };
}
