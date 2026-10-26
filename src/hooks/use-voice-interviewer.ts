"use client";

import * as React from "react";
import {
  isSpeechSynthesisSupported,
  isSpeechRecognitionSupported,
  selectBestEnglishVoice,
  prepareTextForSpeech,
} from "@/lib/voice-interviewer";

interface UseVoiceInterviewerReturn {
  isSupported: boolean;
  isSynthesisSupported: boolean;
  isRecognitionSupported: boolean;
  isVoiceMode: boolean;
  setIsVoiceMode: (enabled: boolean) => void;
  isSpeaking: boolean;
  isListening: boolean;
  speechError: string | null;
  clearSpeechError: () => void;
  speak: (text: string) => void;
  stopSpeaking: () => void;
  startListening: (onTranscript: (chunk: string) => void) => void;
  stopListening: () => void;
}

// Window type augmentation for Web Speech Recognition API
interface SpeechRecognitionResult {
  readonly length: number;
  readonly isFinal: boolean;
  [index: number]: { readonly transcript: string; readonly confidence: number };
}

interface SpeechRecognitionEvent {
  readonly resultIndex: number;
  readonly results: {
    readonly length: number;
    [index: number]: SpeechRecognitionResult;
  };
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string; message?: string }) => void) | null;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
}

interface SpeechRecognitionConstructor {
  new (): SpeechRecognitionInstance;
}

export function useVoiceInterviewer(): UseVoiceInterviewerReturn {
  const [isSynthesisSupportedState] = React.useState(() =>
    typeof window !== "undefined" ? isSpeechSynthesisSupported() : false
  );
  const [isRecognitionSupportedState] = React.useState(() =>
    typeof window !== "undefined" ? isSpeechRecognitionSupported() : false
  );
  const [isVoiceMode, setIsVoiceMode] = React.useState(true);
  const [isSpeaking, setIsSpeaking] = React.useState(false);
  const [isListening, setIsListening] = React.useState(false);
  const [speechError, setSpeechError] = React.useState<string | null>(null);

  const voicesRef = React.useRef<SpeechSynthesisVoice[]>([]);
  const recognitionRef = React.useRef<SpeechRecognitionInstance | null>(null);

  // Initialize voice list on mount
  React.useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    const updateVoices = () => {
      voicesRef.current = window.speechSynthesis.getVoices();
    };

    updateVoices();
    window.speechSynthesis.onvoiceschanged = updateVoices;

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
      window.speechSynthesis.cancel();
    };
  }, []);

  // Cleanup all speech resources when unmounting
  React.useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      if (recognitionRef.current) {
        recognitionRef.current.abort();
        recognitionRef.current = null;
      }
    };
  }, []);

  const clearSpeechError = React.useCallback(() => {
    setSpeechError(null);
  }, []);

  const stopSpeaking = React.useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const speak = React.useCallback(
    (rawText: string) => {
      if (!isVoiceMode || !isSpeechSynthesisSupported()) {
        return;
      }

      // Stop any active speech or recording to prevent collision
      stopSpeaking();

      const spokenText = prepareTextForSpeech(rawText);
      if (!spokenText) return;

      try {
        const utterance = new window.SpeechSynthesisUtterance(spokenText);
        const voice = selectBestEnglishVoice(voicesRef.current);
        if (voice) {
          utterance.voice = voice;
        }

        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        utterance.lang = voice?.lang || "en-US";

        utterance.onstart = () => {
          setIsSpeaking(true);
        };

        utterance.onend = () => {
          setIsSpeaking(false);
        };

        utterance.onerror = (e) => {
          setIsSpeaking(false);
          // Ignore interruption/cancel errors
          if (e.error !== "canceled" && e.error !== "interrupted") {
            console.warn("Speech synthesis error:", e.error);
          }
        };

        window.speechSynthesis.speak(utterance);
      } catch (err: unknown) {
        console.warn("Speech synthesis exception:", err);
        setIsSpeaking(false);
      }
    },
    [isVoiceMode, stopSpeaking]
  );

  const stopListening = React.useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Recognition might already be stopped
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  const startListening = React.useCallback(
    (onTranscript: (chunk: string) => void) => {
      if (!isSpeechRecognitionSupported()) {
        setSpeechError(
          "Browser-native speech recognition is not supported in this browser. Please type your response."
        );
        return;
      }

      // Stop any active interviewer speech before listening to candidate
      stopSpeaking();
      stopListening();
      clearSpeechError();

      try {
        const win = window as unknown as {
          SpeechRecognition?: SpeechRecognitionConstructor;
          webkitSpeechRecognition?: SpeechRecognitionConstructor;
        };

        const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
        if (!SpeechRec) {
          setSpeechError("Speech recognition API unavailable.");
          return;
        }

        const recognition = new SpeechRec();
        recognitionRef.current = recognition;

        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = "en-US";

        recognition.onstart = () => {
          setIsListening(true);
        };

        recognition.onresult = (event: SpeechRecognitionEvent) => {
          let interim = "";
          let final = "";

          for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              final += transcript + " ";
            } else {
              interim += transcript;
            }
          }

          const combined = (final || interim).trim();
          if (combined) {
            onTranscript(combined);
          }
        };

        recognition.onerror = (event: { error: string; message?: string }) => {
          console.warn("Speech recognition error:", event.error);
          setIsListening(false);

          switch (event.error) {
            case "not-allowed":
            case "service-not-allowed":
              setSpeechError(
                "Microphone access was denied. Please allow microphone permissions in your browser or type your answer below."
              );
              break;
            case "no-speech":
              setSpeechError("No speech detected. Please speak clearly into your microphone.");
              break;
            case "audio-capture":
              setSpeechError("No microphone was detected. Please verify your audio input device.");
              break;
            case "network":
              setSpeechError(
                "Speech recognition network error. You can continue by typing your response."
              );
              break;
            default:
              setSpeechError(`Speech recognition notice: ${event.error}. You can type your response.`);
          }
        };

        recognition.onend = () => {
          // Never auto-submit on end. Simply update listening state.
          setIsListening(false);
          recognitionRef.current = null;
        };

        recognition.start();
      } catch (err: unknown) {
        console.warn("Failed to initialize speech recognition:", err);
        setIsListening(false);
        setSpeechError("Could not start speech recognition. Please type your response.");
      }
    },
    [clearSpeechError, stopListening, stopSpeaking]
  );

  return {
    isSupported: isSynthesisSupportedState || isRecognitionSupportedState,
    isSynthesisSupported: isSynthesisSupportedState,
    isRecognitionSupported: isRecognitionSupportedState,
    isVoiceMode,
    setIsVoiceMode,
    isSpeaking,
    isListening,
    speechError,
    clearSpeechError,
    speak,
    stopSpeaking,
    startListening,
    stopListening,
  };
}
