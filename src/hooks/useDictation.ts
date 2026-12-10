import { useCallback, useEffect, useRef, useState } from 'react';
import { ttsLocale, type Language } from '../i18n';
import { getSpeechRecognition } from '../services/recognition';

/**
 * Thin wrapper around expo-speech-recognition.
 * Reads one utterance and hands the final transcript to onFinal.
 */
export function useDictation(language: Language, onFinal?: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);

  const onFinalRef = useRef(onFinal);
  useEffect(() => {
    onFinalRef.current = onFinal;
  }, [onFinal]);

  const speech = getSpeechRecognition();
  const locale = ttsLocale[language];

  useEffect(() => {
    if (!speech) return;
    const recognizer = speech.ExpoSpeechRecognitionModule;
    const subscriptions = [
      recognizer.addListener('result', (event) => {
        const text = event.results?.[0]?.transcript ?? '';
        setTranscript(text);
        if (event.isFinal) {
          setListening(false);
          onFinalRef.current?.(text);
        }
      }),
      recognizer.addListener('error', (event) => {
        setListening(false);
        setError(event.message || event.error);
      }),
      recognizer.addListener('end', () => {
        setListening(false);
      }),
    ];
    return () => subscriptions.forEach((subscription) => subscription.remove());
  }, [speech]);

  // Never leave the microphone running after leaving the screen.
  useEffect(() => {
    if (!speech) return;
    return () => {
      try {
        speech.ExpoSpeechRecognitionModule.abort();
      } catch {
        // ignore
      }
    };
  }, [speech]);

  const start = useCallback(async (): Promise<boolean> => {
    if (!speech) return false;
    try {
      const permission = await speech.ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) return false;
      setTranscript('');
      setError(null);
      setListening(true);
      speech.ExpoSpeechRecognitionModule.start({
        lang: locale,
        interimResults: true,
        continuous: false,
        maxAlternatives: 1,
      });
      return true;
    } catch {
      setListening(false);
      return false;
    }
  }, [speech, locale]);

  const stop = useCallback(() => {
    if (!speech) return;
    try {
      speech.ExpoSpeechRecognitionModule.stop();
    } catch {
      // ignore
    }
  }, [speech]);

  const reset = useCallback(() => {
    setTranscript('');
    setError(null);
  }, []);

  return {
    available: speech !== null,
    listening,
    transcript,
    error,
    start,
    stop,
    reset,
  };
}
