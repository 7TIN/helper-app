import { Linking } from 'react-native';

import HelperappNative, {
  type ReplyResult,
  type StoredNotification,
  type WhatsAppCallDiagnostics,
  type WhatsAppCallResult,
} from '../../modules/helperapp-native';

export type { ReplyResult, StoredNotification, WhatsAppCallResult, WhatsAppCallDiagnostics };

// The native module is missing in Expo Go / web. Every call degrades gracefully
// so the UI can still be developed.

export function isDefaultLauncher(): boolean {
  try {
    return HelperappNative?.isDefaultLauncher() ?? false;
  } catch {
    return false;
  }
}

export function isIgnoringBatteryOptimizations(): boolean {
  try {
    return HelperappNative?.isIgnoringBatteryOptimizations() ?? false;
  } catch {
    return false;
  }
}

export function openHomeSettings(): void {
  try {
    HelperappNative?.openHomeSettings();
  } catch {
    // ignore
  }
}

export function openBatteryOptimizationSettings(): void {
  try {
    HelperappNative?.openBatteryOptimizationSettings();
  } catch {
    // ignore
  }
}

export function openNotificationAccessSettings(): void {
  try {
    HelperappNative?.openNotificationAccessSettings();
  } catch {
    // ignore
  }
}

export function openAppSettings(): void {
  try {
    if (HelperappNative) {
      HelperappNative.openAppSettings();
      return;
    }
  } catch {
    // fall through to the JS fallback
  }
  void Linking.openSettings();
}

// ---- WhatsApp calls ----

export async function startWhatsAppCall(
  phone: string,
  video: boolean
): Promise<WhatsAppCallResult | 'no-native'> {
  if (!HelperappNative) return 'no-native';
  try {
    return await HelperappNative.startWhatsAppCall(phone, video);
  } catch {
    return 'failed';
  }
}

export async function diagnoseWhatsAppCall(
  phone: string
): Promise<WhatsAppCallDiagnostics | null> {
  if (!HelperappNative) return null;
  try {
    return await HelperappNative.diagnoseWhatsAppCall(phone);
  } catch {
    return null;
  }
}

// ---- WhatsApp notifications ----

export function hasNotificationAccess(): boolean {
  try {
    return HelperappNative?.hasNotificationAccess() ?? false;
  } catch {
    return false;
  }
}

export async function getWhatsAppNotifications(): Promise<StoredNotification[]> {
  try {
    return (await HelperappNative?.getWhatsAppNotifications()) ?? [];
  } catch {
    return [];
  }
}

export async function replyToNotification(
  key: string,
  message: string
): Promise<ReplyResult | 'no-native'> {
  if (!HelperappNative) return 'no-native';
  try {
    return await HelperappNative.replyToNotification(key, message);
  } catch {
    return 'failed';
  }
}

export function clearWhatsAppNotifications(): void {
  try {
    HelperappNative?.clearWhatsAppNotifications();
  } catch {
    // ignore
  }
}
