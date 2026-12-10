import * as Haptics from 'expo-haptics';

/** Short vibration for every tile tap. */
export async function tapFeedback(): Promise<void> {
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } catch {
    // Some devices have no vibrator; ignore.
  }
}

/** Stronger confirmation for "yes, call". */
export async function strongFeedback(): Promise<void> {
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    // ignore
  }
}
