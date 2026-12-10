import { Linking } from 'react-native';

import HelperappNative from '../../modules/helperapp-native';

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
