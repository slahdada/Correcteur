import { useState, useEffect, useRef, useCallback } from 'react';

export type SpeechLanguageMode = 'auto' | 'fr' | 'ar';
export type EffectiveSpeechLanguage = 'fr' | 'ar';

/**
 * Détecte si un texte contient principalement des caractères arabes
 */
export function isArabicText(text: string): boolean {
  if (!text || typeof text !== 'string') return false;
  // Plages Unicode pour l'arabe : standard, étendu, présentations
  const arabicMatches = text.match(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g);
  const arabicCount = arabicMatches ? arabicMatches.length : 0;

  if (arabicCount === 0) return false;

  const latinMatches = text.match(/[a-zA-Z\u00C0-\u024F]/g);
  const latinCount = latinMatches ? latinMatches.length : 0;

  return arabicCount >= latinCount;
}

/**
 * Détecte la langue dominante d'un texte ('ar' ou 'fr')
 */
export function detectTextLanguage(text: string): EffectiveSpeechLanguage {
  return isArabicText(text) ? 'ar' : 'fr';
}

export interface UseWebSpeechReturn {
  speak: (text: string) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  isPlaying: boolean;
  isPaused: boolean;
  isLoadingOnlineTTS: boolean;
  isSupported: boolean;

  // Voix
  allVoices: SpeechSynthesisVoice[];
  frenchVoices: SpeechSynthesisVoice[];
  arabicVoices: SpeechSynthesisVoice[];
  hasArabicVoices: boolean;
  hasFrenchVoices: boolean;

  // Mode de langue
  languageMode: SpeechLanguageMode;
  setLanguageMode: (mode: SpeechLanguageMode) => void;
  getEffectiveLanguage: (text: string) => EffectiveSpeechLanguage;

  // Voix sélectionnées
  selectedFrenchVoice: SpeechSynthesisVoice | null;
  setSelectedFrenchVoice: (voice: SpeechSynthesisVoice | null) => void;
  selectedArabicVoice: SpeechSynthesisVoice | null;
  setSelectedArabicVoice: (voice: SpeechSynthesisVoice | null) => void;
  getActiveVoice: (effectiveLang: EffectiveSpeechLanguage) => SpeechSynthesisVoice | null;

  // Réglages
  rate: number;
  setRate: (rate: number) => void;
  pitch: number;
  setPitch: (pitch: number) => void;
  currentWordIndex: number | null;

  // Erreurs et secours
  speechError: string | null;
  clearError: () => void;
  canUseOnlineFallback: boolean;
  speakOnlineFallback: (text: string, lang?: 'ar' | 'fr') => Promise<void>;
}

export function useWebSpeech(): UseWebSpeechReturn {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isLoadingOnlineTTS, setIsLoadingOnlineTTS] = useState<boolean>(false);
  const [allVoices, setAllVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [frenchVoices, setFrenchVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [arabicVoices, setArabicVoices] = useState<SpeechSynthesisVoice[]>([]);

  // Préférences de langue et voix
  const [languageMode, setLanguageMode] = useState<SpeechLanguageMode>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('typograph_speech_lang_mode');
      if (saved === 'auto' || saved === 'fr' || saved === 'ar') return saved;
    }
    return 'auto';
  });

  const [selectedFrenchVoiceName, setSelectedFrenchVoiceName] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('typograph_speech_fr_voice') || '';
    }
    return '';
  });

  const [selectedArabicVoiceName, setSelectedArabicVoiceName] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('typograph_speech_ar_voice') || '';
    }
    return '';
  });

  const [rate, setRate] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('typograph_speech_rate');
      return saved ? parseFloat(saved) : 1.0;
    }
    return 1.0;
  });

  const [pitch, setPitch] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('typograph_speech_pitch');
      return saved ? parseFloat(saved) : 1.0;
    }
    return 1.0;
  });

  const [currentWordIndex, setCurrentWordIndex] = useState<number | null>(null);
  const [speechError, setSpeechError] = useState<string | null>(null);

  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const isSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  // Persister les préférences de débit et tonalité
  const handleSetRate = useCallback((newRate: number) => {
    setRate(newRate);
    if (typeof window !== 'undefined') {
      localStorage.setItem('typograph_speech_rate', newRate.toString());
    }
  }, []);

  const handleSetPitch = useCallback((newPitch: number) => {
    setPitch(newPitch);
    if (typeof window !== 'undefined') {
      localStorage.setItem('typograph_speech_pitch', newPitch.toString());
    }
  }, []);

  const handleSetLanguageMode = useCallback((mode: SpeechLanguageMode) => {
    setLanguageMode(mode);
    setSpeechError(null);
    if (typeof window !== 'undefined') {
      localStorage.setItem('typograph_speech_lang_mode', mode);
    }
  }, []);

  // Déterminer la langue effective (manuelle prioritaire, sinon détection sur le texte)
  const getEffectiveLanguage = useCallback(
    (text: string): EffectiveSpeechLanguage => {
      if (languageMode === 'fr') return 'fr';
      if (languageMode === 'ar') return 'ar';
      return detectTextLanguage(text);
    },
    [languageMode]
  );

  // Charger et classer les voix
  const loadVoices = useCallback(() => {
    if (!isSupported) return;
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return;

    setAllVoices(voices);

    // Voix françaises (code commençant par fr)
    const fr = voices.filter((v) => v.lang.toLowerCase().startsWith('fr'));
    setFrenchVoices(fr);

    // Voix arabes (code commençant par ar)
    const ar = voices.filter((v) => v.lang.toLowerCase().startsWith('ar'));
    setArabicVoices(ar);

    // Sélection par défaut pour le français si aucune voix n'est encore choisie
    if (fr.length > 0 && !selectedFrenchVoiceName) {
      const defaultFr =
        fr.find((v) => v.default) ||
        fr.find(
          (v) =>
            v.name.includes('Google') ||
            v.name.includes('Natural') ||
            v.name.includes('Amélie') ||
            v.name.includes('Thomas')
        ) ||
        fr[0];
      if (defaultFr) {
        setSelectedFrenchVoiceName(defaultFr.name);
      }
    }

    // Sélection par défaut pour l'arabe si aucune voix n'est encore choisie
    if (ar.length > 0 && !selectedArabicVoiceName) {
      const defaultAr =
        ar.find((v) => v.default) ||
        ar.find((v) => v.name.includes('Google') || v.name.includes('Natural')) ||
        ar[0];
      if (defaultAr) {
        setSelectedArabicVoiceName(defaultAr.name);
      }
    }
  }, [isSupported, selectedFrenchVoiceName, selectedArabicVoiceName]);

  // Écouter le chargement différé des voix
  useEffect(() => {
    if (!isSupported) return;

    loadVoices();

    // Certains navigateurs déclenchent onvoiceschanged
    window.speechSynthesis.onvoiceschanged = loadVoices;
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);

    // Tenter un re-chargement au bout de 200ms pour les navigateurs à chargement différé
    const timer = setTimeout(loadVoices, 250);

    return () => {
      clearTimeout(timer);
      if (window.speechSynthesis) {
        window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
        if (window.speechSynthesis.speaking) {
          window.speechSynthesis.cancel();
        }
      }
      if (audioElementRef.current) {
        audioElementRef.current.pause();
        audioElementRef.current = null;
      }
    };
  }, [isSupported, loadVoices]);

  // Voix sélectionnées résolues
  const selectedFrenchVoice =
    frenchVoices.find((v) => v.name === selectedFrenchVoiceName) ||
    frenchVoices.find((v) => v.default) ||
    frenchVoices[0] ||
    null;

  const selectedArabicVoice =
    arabicVoices.find((v) => v.name === selectedArabicVoiceName) ||
    arabicVoices.find((v) => v.default) ||
    arabicVoices[0] ||
    null;

  const setSelectedFrenchVoice = useCallback((voice: SpeechSynthesisVoice | null) => {
    const name = voice?.name || '';
    setSelectedFrenchVoiceName(name);
    if (typeof window !== 'undefined') {
      localStorage.setItem('typograph_speech_fr_voice', name);
    }
  }, []);

  const setSelectedArabicVoice = useCallback((voice: SpeechSynthesisVoice | null) => {
    const name = voice?.name || '';
    setSelectedArabicVoiceName(name);
    if (typeof window !== 'undefined') {
      localStorage.setItem('typograph_speech_ar_voice', name);
    }
  }, []);

  const getActiveVoice = useCallback(
    (effectiveLang: EffectiveSpeechLanguage): SpeechSynthesisVoice | null => {
      if (effectiveLang === 'ar') {
        return selectedArabicVoice;
      }
      return selectedFrenchVoice;
    },
    [selectedArabicVoice, selectedFrenchVoice]
  );

  // Arrêter toute lecture en cours
  const stop = useCallback(() => {
    if (isSupported) {
      window.speechSynthesis.cancel();
    }
    if (audioElementRef.current) {
      audioElementRef.current.pause();
      audioElementRef.current.currentTime = 0;
      audioElementRef.current = null;
    }
    setIsPlaying(false);
    setIsPaused(false);
    setIsLoadingOnlineTTS(false);
    setCurrentWordIndex(null);
  }, [isSupported]);

  // Mettre en pause
  const pause = useCallback(() => {
    if (audioElementRef.current) {
      audioElementRef.current.pause();
      setIsPaused(true);
      return;
    }
    if (!isSupported || !isPlaying) return;
    window.speechSynthesis.pause();
    setIsPaused(true);
  }, [isSupported, isPlaying]);

  // Reprendre
  const resume = useCallback(() => {
    if (audioElementRef.current) {
      audioElementRef.current.play().catch(console.error);
      setIsPaused(false);
      return;
    }
    if (!isSupported || !isPaused) return;
    window.speechSynthesis.resume();
    setIsPaused(false);
  }, [isSupported, isPaused]);

  // Synthèse vocale de secours en ligne (serveur Gemini)
  const speakOnlineFallback = useCallback(
    async (text: string, forceLang?: 'ar' | 'fr') => {
      const trimmed = text.trim();
      if (!trimmed) {
        setSpeechError('Veuillez saisir ou afficher un texte à lire.');
        return;
      }

      const effectiveLang = forceLang || getEffectiveLanguage(trimmed);

      // Arrêter la lecture précédente
      stop();
      setSpeechError(null);
      setIsLoadingOnlineTTS(true);

      try {
        const res = await fetch('/api/ai/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: trimmed,
            lang: effectiveLang,
          }),
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.message || errData.error || `Erreur serveur (${res.status})`);
        }

        const data = await res.json();
        if (!data.audioBase64) {
          throw new Error('Données audio introuvables');
        }

        const audio = new Audio(`data:audio/wav;base64,${data.audioBase64}`);
        audio.playbackRate = rate;
        audioElementRef.current = audio;

        audio.onplay = () => {
          setIsPlaying(true);
          setIsPaused(false);
          setIsLoadingOnlineTTS(false);
        };

        audio.onpause = () => {
          if (!audio.ended) {
            setIsPaused(true);
          }
        };

        audio.onended = () => {
          setIsPlaying(false);
          setIsPaused(false);
          audioElementRef.current = null;
        };

        audio.onerror = () => {
          setSpeechError('Erreur lors de la lecture audio.');
          setIsPlaying(false);
          setIsPaused(false);
          setIsLoadingOnlineTTS(false);
          audioElementRef.current = null;
        };

        await audio.play();
      } catch (err: any) {
        console.error('Échec synthèse vocale en ligne :', err);
        setSpeechError(
          err?.message || 'Impossible d’exécuter la synthèse vocale en ligne. Vérifiez votre connexion.'
        );
        setIsLoadingOnlineTTS(false);
        setIsPlaying(false);
      }
    },
    [getEffectiveLanguage, rate, stop]
  );

  // Lecture principale via Web Speech API
  const speak = useCallback(
    (text: string) => {
      setSpeechError(null);

      if (!text || !text.trim()) {
        setSpeechError('Veuillez saisir ou afficher un texte à lire.');
        return;
      }

      if (!isSupported) {
        setSpeechError('La synthèse vocale Web Speech n’est pas supportée par ce navigateur.');
        return;
      }

      // Arrêter toute lecture précédente pour éviter les superpositions
      stop();

      const effectiveLang = getEffectiveLanguage(text);

      // Vérification stricte pour l'arabe : ne JAMAIS lire un texte arabe avec une voix française !
      if (effectiveLang === 'ar') {
        if (arabicVoices.length === 0) {
          setSpeechError('Aucune voix arabe n’est disponible sur cet appareil ou dans ce navigateur.');
          return;
        }
      }

      // Nettoyer les espaces insécables typographiques qui peuvent couper la diction
      const cleanText = text.replace(/[\u00A0\u202F]/g, ' ').trim();

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utteranceRef.current = utterance;

      const activeVoice = getActiveVoice(effectiveLang);
      if (activeVoice) {
        utterance.voice = activeVoice;
        utterance.lang = activeVoice.lang;
      } else {
        utterance.lang = effectiveLang === 'ar' ? 'ar-SA' : 'fr-FR';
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
        if (e.error !== 'canceled' && e.error !== 'interrupted') {
          console.warn('Erreur Web Speech :', e.error);
          setSpeechError(`Erreur de lecture vocale (${e.error || 'inconnue'}).`);
        }
        setIsPlaying(false);
        setIsPaused(false);
        setCurrentWordIndex(null);
      };

      utterance.onboundary = (e: SpeechSynthesisEvent) => {
        if (e.name === 'word') {
          setCurrentWordIndex(e.charIndex);
        }
      };

      window.speechSynthesis.speak(utterance);
    },
    [isSupported, getEffectiveLanguage, arabicVoices.length, getActiveVoice, rate, pitch, stop]
  );

  return {
    speak,
    pause,
    resume,
    stop,
    isPlaying,
    isPaused,
    isLoadingOnlineTTS,
    isSupported,
    allVoices,
    frenchVoices,
    arabicVoices,
    hasArabicVoices: arabicVoices.length > 0,
    hasFrenchVoices: frenchVoices.length > 0,
    languageMode,
    setLanguageMode: handleSetLanguageMode,
    getEffectiveLanguage,
    selectedFrenchVoice,
    setSelectedFrenchVoice,
    selectedArabicVoice,
    setSelectedArabicVoice,
    getActiveVoice,
    rate,
    setRate: handleSetRate,
    pitch,
    setPitch: handleSetPitch,
    currentWordIndex,
    speechError,
    clearError: () => setSpeechError(null),
    canUseOnlineFallback: true,
    speakOnlineFallback,
  };
}
