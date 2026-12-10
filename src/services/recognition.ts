type SpeechRecognitionPackage = typeof import('expo-speech-recognition');

let cached: SpeechRecognitionPackage | null | undefined;

/**
 * expo-speech-recognition is a native module that does not exist in Expo Go.
 * The import is guarded (and cached) so the rest of the app keeps working
 * there; the voice screens simply report that voice is unavailable.
 */
export function getSpeechRecognition(): SpeechRecognitionPackage | null {
  if (cached !== undefined) return cached;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cached = require('expo-speech-recognition') as SpeechRecognitionPackage;
  } catch {
    cached = null;
  }
  return cached;
}
