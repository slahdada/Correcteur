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

  const onTranscriptRef = useRef(onTranscript);
  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  const recognitionRef = useRef<any | null>(null);
  const isSupported =
    typeof window !== 'undefined' &&
    !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

  // Diagnostic au montage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      console.log('--- [SpeechRecognition] DIAGNOSTIC ---');
      console.log('API Supportée:', isSupported);
      console.log('Contexte sécurisé:', window.isSecureContext);
      console.log('Permissions Policy Check:', (document as any).featurePolicy?.allowedFeatures().includes('microphone'));
      
      // Test de base des permissions audio (diagnostic uniquement)
      if (typeof navigator.mediaDevices?.getUserMedia === 'function') {
        navigator.mediaDevices.enumerateDevices().then(devices => {
          console.log('Périphériques audio détectés:', devices.filter(d => d.kind === 'audioinput').length);
        });
      }
    }
  }, [isSupported]);

  // Initialisation unique de l'instance
  const initRecognition = useCallback(() => {
    if (!isSupported || recognitionRef.current) return;

    const SpeechRecognitionAPI = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    try {
      const recognition = new SpeechRecognitionAPI();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'fr-FR';

      recognition.onstart = () => {
        console.log('SpeechRecognition : Démarrage réel');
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
        if (finalTranscript && onTranscriptRef.current) {
          onTranscriptRef.current(finalTranscript);
        }
      };

      recognition.onerror = (event: any) => {
        console.error('SpeechRecognition Error:', event.error);
        
        if (event.error === 'no-speech') {
          setIsListening(false);
          return;
        }

        if (event.error === 'aborted') {
          setIsListening(false);
          return;
        }

        let msg = `Erreur : ${event.error}`;
        if (event.error === 'not-allowed' || event.error === 'security') {
          msg = 'Accès au microphone bloqué (Iframe/Politique de sécurité). Ouvrez l’application dans un nouvel onglet.';
        } else if (event.error === 'network') {
          msg = 'Erreur réseau Speech API.';
        } else if (event.error === 'audio-capture') {
          msg = 'Microphone introuvable ou occupé.';
        }

        setError(msg);
        setIsListening(false);
      };

      recognition.onend = () => {
        console.log('SpeechRecognition : Fin de session');
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    } catch (e) {
      console.error('Initialisation SpeechRecognition échouée:', e);
    }
  }, [isSupported]);

  // Nettoyage au démontage
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {}
      }
    };
  }, []);

  const openInNewTab = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.open(window.location.href, '_blank');
    }
  }, []);

  const startListening = useCallback(async (lang = 'fr-FR') => {
    setError(null);
    
    if (!isSupported) {
      setError('Navigateur non supporté.');
      return;
    }

    if (!recognitionRef.current) {
      initRecognition();
    }

    if (!recognitionRef.current) {
      setError('Impossible d’initialiser le service vocal.');
      return;
    }

    try {
      if (isListening) return;
      
      recognitionRef.current.lang = lang;
      recognitionRef.current.start();
    } catch (e: any) {
      console.error('Start Error:', e);
      if (e.name === 'InvalidStateError') {
        setIsListening(true);
      } else {
        setError('Erreur technique au démarrage. Essayez d’ouvrir dans un nouvel onglet.');
        setIsListening(false);
      }
    }
  }, [isSupported, isListening, initRecognition]);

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

