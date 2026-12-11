import { requireNativeModule } from 'expo-modules-core';

export type WhatsAppCallResult =
  | 'started'
  | 'permission-denied'
  | 'contact-not-found'
  | 'whatsapp-missing'
  | 'failed';

export type StoredNotification = {
  key: string;
  sender: string;
  text: string;
  postedAt: number;
  canReply: boolean;
};

export type ReplyResult = 'sent' | 'not-found' | 'no-reply-action' | 'failed' | 'no-service';

export type WhatsAppCallDiagnostics = {
  permissionGranted: boolean;
  whatsappInstalled: boolean;
  numberDigits: number;
  phoneContactMatches?: number;
  voiceRows?: number;
  videoRows?: number;
  voiceMatch?: boolean;
  videoMatch?: boolean;
  error?: string;
};

export type HelperappNativeModule = {
  /** True when helperapp is the system Home app. */
  isDefaultLauncher(): boolean;
  /** True when Android exempts helperapp from battery optimization. */
  isIgnoringBatteryOptimizations(): boolean;
  openHomeSettings(): void;
  openBatteryOptimizationSettings(): void;
  openNotificationAccessSettings(): void;
  openAppSettings(): void;

  /** Starts a WhatsApp voice/video call for a number saved in Contacts. */
  startWhatsAppCall(phone: string, video: boolean): Promise<WhatsAppCallResult>;
  /** Technical summary for debugging a failed call. */
  diagnoseWhatsAppCall(phone: string): Promise<WhatsAppCallDiagnostics>;

  hasNotificationAccess(): boolean;
  getWhatsAppNotifications(): Promise<StoredNotification[]>;
  replyToNotification(key: string, message: string): Promise<ReplyResult>;
  clearWhatsAppNotifications(): void;
};

// null in Expo Go / web, where the native module does not exist.
let nativeModule: HelperappNativeModule | null = null;
try {
  nativeModule = requireNativeModule<HelperappNativeModule>('HelperappNative');
} catch {
  nativeModule = null;
}

export default nativeModule;
