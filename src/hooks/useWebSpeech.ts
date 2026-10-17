import { useState, useEffect, useRef, useCallback } from 'react';

export interface UseWebSpeechReturn {
  speak: (text: string, forceLang?: string) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  isPlaying: boolean;
  isPaused: boolean;
  isSupported: boolean;
  voices: SpeechSynthesisVoice[];
  frenchVoices: SpeechSynthesisVoice[];
  arabicVoices: SpeechSynthesisVoice[];
  selectedVoice: SpeechSynthesisVoice | null;
  setSelectedVoice: (voice: SpeechSynthesisVoice | null) => void;
  rate: number;
  setRate: (rate: number) => void;
  pitch: number;
  setPitch: (pitch: number) => void;
  currentWordIndex: number | null;
}

export function useWebSpeech(): UseWebSpeechReturn {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [frenchVoices, setFrenchVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [arabicVoices, setArabicVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [rate, setRate] = useState<number>(1.0);
  const [pitch, setPitch] = useState<number>(1.0);
  const [currentWordIndex, setCurrentWordIndex] = useState<number | null>(null);

  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const isSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  // Charger les voix disponibles
  const loadVoices = useCallback(() => {
    if (!isSupported) return;
    const allVoices = window.speechSynthesis.getVoices();
    setVoices(allVoices);

    // Filtrer les voix françaises et arabes
    const fr = allVoices.filter(
      (v) => v.lang.startsWith('fr') || v.lang.includes('FR') || v.lang.includes('fr_FR')
    );
    setFrenchVoices(fr);

    const ar = allVoices.filter(
      (v) => v.lang.startsWith('ar') || v.lang.includes('AR') || v.lang.includes('ar_SA') || v.lang.includes('ar-EG')
    );
    setArabicVoices(ar);

    // Sélectionner automatiquement la meilleure voix par défaut
    if (!selectedVoice) {
      const defaultVoice = fr[0] || ar[0] || allVoices[0] || null;
      setSelectedVoice(defaultVoice);
    }
  }, [isSupported, selectedVoice]);

  useEffect(() => {
    if (!isSupported) return;

    loadVoices();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }

    return () => {
      if (window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isSupported, loadVoices]);

  const stop = useCallback(() => {
    if (!isSupported) return;
    window.speechSynthesis.cancel();
    setIsPlaying(false);
    setIsPaused(false);
    setCurrentWordIndex(null);
  }, [isSupported]);

  const pause = useCallback(() => {
    if (!isSupported || !isPlaying) return;
    window.speechSynthesis.pause();
    setIsPaused(true);
  }, [isSupported, isPlaying]);

  const resume = useCallback(() => {
    if (!isSupported || !isPaused) return;
    window.speechSynthesis.resume();
    setIsPaused(false);
  }, [isSupported, isPaused]);

  const speak = useCallback(
    (text: string, forceLang?: string) => {
      if (!isSupported || !text || !text.trim()) return;

      // Annuler toute lecture précédente
      window.speechSynthesis.cancel();

      // Nettoyer le texte pour une lecture naturelle
      const cleanText = text
        .replace(/[\u00A0\u202F]/g, ' ')
        .replace(/«|»/g, '')
        .trim();

      const isArabic = forceLang === 'ar' || /[\u0600-\u06FF]/.test(cleanText);
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utteranceRef.current = utterance;

      // Déterminer la voix appropriée
      let targetVoice = selectedVoice;
      if (isArabic) {
        if (!targetVoice || !targetVoice.lang.startsWith('ar')) {
          targetVoice = arabicVoices[0] || voices.find(v => v.lang.startsWith('ar')) || null;
        }
        utterance.lang = targetVoice?.lang || 'ar-SA';
      } else {
        if (!targetVoice || !targetVoice.lang.startsWith('fr')) {
          targetVoice = frenchVoices[0] || voices.find(v => v.lang.startsWith('fr')) || null;
        }
        utterance.lang = targetVoice?.lang || 'fr-FR';
      }

      if (targetVoice) {
        utterance.voice = targetVoice;
      }

      utterance.rate = rate;
      utterance.pitch = pitch;

      utterance.onstart = () => {
        setIsPlaying(true);
        setIsPaused(false);
        setCurrentWordIndex(0);
      };

      utterance.onend = () => {
        setIsPlaying(false);
        setIsPaused(false);
        setCurrentWordIndex(null);
      };

      utterance.onerror = (e) => {
        // Ignorer l'erreur normale d'annulation manuelle
        if (e.error !== 'canceled') {
          console.warn('Erreur synthèse vocale :', e.error);
        }
        setIsPlaying(false);
        setIsPaused(false);
        setCurrentWordIndex(null);
      };

      // Suivi de l'avancement mot par mot si supporté par le navigateur
      utterance.onboundary = (e: SpeechSynthesisEvent) => {
        if (e.name === 'word') {
          setCurrentWordIndex(e.charIndex);
        }
      };

      window.speechSynthesis.speak(utterance);
    },
    [isSupported, selectedVoice, rate, pitch, arabicVoices, frenchVoices, voices]
  );

  return {
    speak,
    pause,
    resume,
    stop,
    isPlaying,
    isPaused,
    isSupported,
    voices,
    frenchVoices,
    arabicVoices,
    selectedVoice,
    setSelectedVoice,
    rate,
    setRate,
    pitch,
    setPitch,
    currentWordIndex,
  };
}
