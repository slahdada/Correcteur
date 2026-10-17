import { useState, useEffect, useRef, useCallback } from 'react';

export interface UseSpeechRecognitionReturn {
  isListening: boolean;
  transcript: string;
  startListening: (lang?: string) => Promise<void>;
  stopListening: () => void;
  isSupported: boolean;
  error: string | null;
  clearError: () => void;
  openInNewTab: () => void;
}

export function useSpeechRecognition(onTranscript?: (newText: string) => void): UseSpeechRecognitionReturn {
  const [isListening, setIsListening] = useState<boolean>(false);
  const [transcript, setTranscript] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<any | null>(null);
  const isSupported =
    typeof window !== 'undefined' &&
    !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

  useEffect(() => {
    if (!isSupported) return;

    const SpeechRecognitionAPI = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    let recognition: any = null;

    try {
      recognition = new SpeechRecognitionAPI();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'fr-FR';

      recognition.onstart = () => {
        setIsListening(true);
        setError(null);
      };

      recognition.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const item = event.results[i];
          if (item.isFinal) {
            finalTranscript += item[0].transcript;
          } else {
            interimTranscript += item[0].transcript;
          }
        }

        const currentText = finalTranscript || interimTranscript;
        setTranscript(currentText);
        if (finalTranscript && onTranscript) {
          onTranscript(finalTranscript);
        }
      };

      recognition.onerror = (event: any) => {
        console.warn('Erreur SpeechRecognition détectée :', event.error);
        if (event.error !== 'no-speech' && event.error !== 'aborted') {
          let msg = `Erreur de reconnaissance vocale : ${event.error}`;
          if (event.error === 'not-allowed' || event.error === 'security') {
            msg = 'Accès au microphone refusé ou restreint par le navigateur ou l’environnement (iframe). Essayez d’ouvrir l’application dans un nouvel onglet.';
          } else if (event.error === 'network') {
            msg = 'Erreur réseau lors de la communication avec le service de reconnaissance vocale.';
          } else if (event.error === 'audio-capture') {
            msg = 'Aucun microphone détecté ou périphérique audio indisponible.';
          }
          setError(msg);
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    } catch (e) {
      console.warn('Impossible d’initialiser SpeechRecognition :', e);
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignorer
        }
      }
    };
  }, [isSupported, onTranscript]);

  const openInNewTab = useCallback(() => {
    if (typeof window !== 'undefined') {
      // Utiliser l'URL courante ou l'URL déployée connue
      window.open(window.location.href, '_blank');
    }
  }, []);

  const startListening = useCallback(async (lang = 'fr-FR') => {
    if (!isSupported || !recognitionRef.current) {
      setError('La dictée vocale n’est pas supportée par ce navigateur.');
      return;
    }

    try {
      setError(null);
      // Stopper une éventuelle instance active avant d'en lancer une nouvelle
      if (isListening) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignorer
        }
      }

      recognitionRef.current.lang = lang;
      // Démarrage direct sur action utilisateur explicite
      recognitionRef.current.start();
    } catch (e: any) {
      console.warn('Échec du démarrage de la reconnaissance vocale:', e);
      if (e.name === 'InvalidStateError') {
        // Déjà en cours
        return;
      }
      setError('Impossible d’activer le microphone. Vérifiez les autorisations de votre navigateur ou ouvrez l’application dans un nouvel onglet.');
      setIsListening(false);
    }
  }, [isSupported, isListening]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignorer
      }
    }
    setIsListening(false);
  }, []);

  return {
    isListening,
    transcript,
    startListening,
    stopListening,
    isSupported,
    error,
    clearError: () => setError(null),
    openInNewTab,
  };
}
