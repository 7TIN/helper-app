import * as IntentLauncher from 'expo-intent-launcher';
import { Linking } from 'react-native';

const YOUTUBE_PACKAGE = 'com.google.android.youtube';
const YOUTUBE_HOME_URL = 'https://www.youtube.com';

/**
 * Opens YouTube. With a url (channel / playlist / video) it hands the link to the
 * YouTube app; without one it just opens the app. Falls back to the web link.
 */
export async function openYouTube(url?: string): Promise<void> {
  const target = url ?? YOUTUBE_HOME_URL;
  try {
    if (url) {
      await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
        data: url,
        packageName: YOUTUBE_PACKAGE,
      });
    } else {
      IntentLauncher.openApplication(YOUTUBE_PACKAGE);
    }
  } catch {
    await Linking.openURL(target);
  }
}
