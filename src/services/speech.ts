import * as Speech from 'expo-speech';

/** Speaks a short confirmation. Never throws into the UI. */
export function speak(text: string, language: string): void {
  try {
    void Speech.stop();
    Speech.speak(text, { language, rate: 0.85, pitch: 1 });
  } catch {
    // TTS is a nice-to-have; the app must keep working without it.
  }
}

export function stopSpeaking(): void {
  try {
    void Speech.stop();
  } catch {
    // ignore
  }
}
