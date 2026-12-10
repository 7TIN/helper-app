import { requireNativeModule } from 'expo-modules-core';

export type HelperappNativeModule = {
  /** True when helperapp is the system Home app. */
  isDefaultLauncher(): boolean;
  /** True when Android exempts helperapp from battery optimization. */
  isIgnoringBatteryOptimizations(): boolean;
  openHomeSettings(): void;
  openBatteryOptimizationSettings(): void;
  openNotificationAccessSettings(): void;
  openAppSettings(): void;
};

// null in Expo Go / web, where the native module does not exist.
let nativeModule: HelperappNativeModule | null = null;
try {
  nativeModule = requireNativeModule<HelperappNativeModule>('HelperappNative');
} catch {
  nativeModule = null;
}

export default nativeModule;
