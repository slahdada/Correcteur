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
    const recognition = new SpeechRecognitionAPI();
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
      console.warn('Erreur SpeechRecognition :', event.error);
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        let msg = `Erreur de dictée vocale : ${event.error}`;
        if (event.error === 'not-allowed') {
          msg = 'Accès au microphone refusé. Dans une fenêtre intégrée (iframe), les navigateurs bloquent souvent le micro. Cliquez ci-dessous pour ouvrir l’application dans un nouvel onglet.';
        } else if (event.error === 'network') {
          msg = 'Erreur réseau lors de la reconnaissance vocale.';
        } else if (event.error === 'audio-capture') {
          msg = 'Aucun microphone détecté sur cet appareil.';
        }
        setError(msg);
      }
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;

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
      // Demander d'abord l'autorisation microphone via getUserMedia pour forcer l'invite du navigateur
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          // Arrêter immédiatement le flux après obtention de l'autorisation
          stream.getTracks().forEach((track) => track.stop());
        } catch (mediaErr: any) {
          console.warn('getUserMedia refusé ou restreint:', mediaErr);
          if (mediaErr.name === 'NotAllowedError' || mediaErr.name === 'SecurityError') {
            setError(
              'Accès au microphone bloqué par la politique de sécurité de l’iframe. Ouvrez l’application dans un nouvel onglet pour dicter.'
            );
            return;
          }
        }
      }

      recognitionRef.current.lang = lang;
      recognitionRef.current.start();
    } catch (e: any) {
      console.warn('Impossible de démarrer la reconnaissance vocale:', e);
      setError('Impossible d’accéder au microphone. Vérifiez les autorisations du navigateur ou ouvrez l’application dans un nouvel onglet.');
    }
  }, [isSupported]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current && isListening) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignorer
      }
      setIsListening(false);
    }
  }, [isListening]);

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
