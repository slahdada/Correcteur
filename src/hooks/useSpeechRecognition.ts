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

  // Diagnostic intégré au hook
  useEffect(() => {
    if (typeof window !== 'undefined') {
      console.log('--- [Hook] DIAGNOSTIC SPEECH RECOGNITION ---');
      console.log('Supporté (isSupported):', isSupported);
      console.log('window.SpeechRecognition:', !!(window as any).SpeechRecognition);
      console.log('window.webkitSpeechRecognition:', !!(window as any).webkitSpeechRecognition);
      console.log('Contexte sécurisé (HTTPS/Localhost):', window.isSecureContext);
      console.log('Origine:', window.location.origin);
      console.log('UA:', navigator.userAgent);
      console.log('-------------------------------------------');
    }
  }, [isSupported]);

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
        
        // Gérer les erreurs spécifiques
        if (event.error === 'no-speech') {
          // Souvent ignoré car l'utilisateur n'a simplement rien dit
          setIsListening(false);
          return;
        }

        if (event.error === 'aborted') {
          setIsListening(false);
          return;
        }

        let msg = `Erreur de reconnaissance vocale : ${event.error}`;
        
        if (event.error === 'not-allowed' || event.error === 'security') {
          msg = 'Accès au microphone bloqué par la politique de sécurité ou refusé. Ouvrez l’application dans un nouvel onglet pour dicter.';
        } else if (event.error === 'network') {
          msg = 'Erreur réseau lors de la communication avec le service de reconnaissance vocale.';
        } else if (event.error === 'audio-capture') {
          msg = 'Aucun microphone détecté ou périphérique audio indisponible.';
        } else if (event.error === 'language-not-supported') {
          msg = 'La langue sélectionnée n’est pas supportée par votre navigateur.';
        }

        setError(msg);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    } catch (e) {
      console.error('Impossible d’initialiser SpeechRecognition :', e);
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
      
      // Si déjà en cours, on ne fait rien ou on redémarre
      if (isListening) {
        return;
      }

      recognitionRef.current.lang = lang;
      
      // Démarrage direct sans getUserMedia préalable qui bloque l'iframe
      recognitionRef.current.start();
    } catch (e: any) {
      console.error('Échec du démarrage de la reconnaissance vocale:', e);
      if (e.name === 'InvalidStateError') {
        // Déjà lancé, on synchronise l'état
        setIsListening(true);
        return;
      }
      setError('Échec du démarrage de la dictée vocale. Vérifiez les autorisations ou ouvrez dans un nouvel onglet.');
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

