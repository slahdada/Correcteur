import { useState, useEffect, useRef, useCallback } from 'react';

export type DictationEngineMode = 'webspeech' | 'recorder';

export interface UseSpeechRecognitionOptions {
  onFinalSegment?: (segment: string) => void;
  onSessionUpdate?: (fullSessionText: string, interimText: string) => void;
}

export interface UseSpeechRecognitionReturn {
  isListening: boolean;
  isTranscribing: boolean;
  transcript: string;
  interimTranscript: string;
  engineMode: DictationEngineMode;
  setEngineMode: (mode: DictationEngineMode) => void;
  startListening: (lang?: string) => Promise<void>;
  stopListening: () => void;
  resetSessionTranscript: () => void;
  isSupported: boolean;
  isWebSpeechSupported: boolean;
  isRecorderSupported: boolean;
  error: string | null;
  clearError: () => void;
}

/**
 * Transforme les commandes vocales de ponctuation explicites en signes typographiques
 */
export function applyVoicePunctuation(text: string, lang: string = 'fr-FR'): string {
  if (!text) return '';

  let result = text;

  if (lang.startsWith('ar')) {
    result = result
      .replace(/\s*(?:سطر جديد|الرجوع إلى السطر)\s*/g, '\n')
      .replace(/\s*(?:فقرة جديدة)\s*/g, '\n\n')
      .replace(/\s*(?:علامة استفهام)\s*/g, '؟ ')
      .replace(/\s*(?:علامة تعجب)\s*/g, '! ')
      .replace(/\s*(?:نقطتان)\s*/g, ' : ');
  } else {
    result = result
      .replace(/\s*\b(?:retour à la ligne|à la ligne)\b\s*/gi, '\n')
      .replace(/\s*\b(?:nouveau paragraphe|changer de paragraphe)\b\s*/gi, '\n\n')
      .replace(/\s*\bpoint d['’]interrogation\b\s*/gi, ' ? ')
      .replace(/\s*\bpoint d['’]exclamation\b\s*/gi, ' ! ')
      .replace(/\s*\bpoints de suspension\b\s*/gi, '… ')
      .replace(/\s*\bpoint-virgule\b\s*/gi, ' ; ')
      .replace(/\s*\b(?:ouvrez les guillemets|ouvre les guillemets)\b\s*/gi, ' « ')
      .replace(/\s*\b(?:fermez les guillemets|ferme les guillemets)\b\s*/gi, ' » ');
  }

  // Nettoyage des espaces multiples hors sauts de ligne
  result = result
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .trim();

  return result;
}

/**
 * Extrait et déduplique les segments finaux et intermédiaires d'un événement SpeechRecognition
 * (Corrige notamment le bug cumulatif de Chrome Android en mode continu)
 */
function extractSessionResults(results: any): { finalPart: string; interimPart: string } {
  const finalSegments: string[] = [];
  const interimSegments: string[] = [];

  for (let i = 0; i < results.length; i++) {
    const item = results[i];
    const rawPiece = (item[0]?.transcript || '').trim();
    if (!rawPiece) continue;

    if (item.isFinal) {
      if (finalSegments.length > 0) {
        const prev = finalSegments[finalSegments.length - 1];
        const prevLower = prev.toLowerCase();
        const currLower = rawPiece.toLowerCase();

        // Sur Android Chrome, chaque résultat final peut contenir la totalité des résultats précédents
        if (currLower.startsWith(prevLower)) {
          finalSegments[finalSegments.length - 1] = rawPiece;
          continue;
        }
        // Si le segment est identique au précédent, ignorer le doublon
        if (currLower === prevLower) {
          continue;
        }
      }
      finalSegments.push(rawPiece);
    } else {
      interimSegments.push(rawPiece);
    }
  }

  const finalPart = finalSegments.join(' ').trim();
  let interimPart = interimSegments.join(' ').trim();

  // Sur Android, l'interim peut aussi répéter le dernier segment final
  if (finalPart && interimPart && interimPart.toLowerCase().startsWith(finalPart.toLowerCase())) {
    interimPart = interimPart.slice(finalPart.length).trim();
  }

  return { finalPart, interimPart };
}

export function useSpeechRecognition(
  onTranscriptOrOptions?: ((newText: string) => void) | UseSpeechRecognitionOptions
): UseSpeechRecognitionReturn {
  const [isListening, setIsListening] = useState<boolean>(false);
  const [isTranscribing, setIsTranscribing] = useState<boolean>(false);
  const [transcript, setTranscript] = useState<string>('');
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const isWebSpeechSupported =
    typeof window !== 'undefined' &&
    Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

  const isRecorderSupported =
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof window.MediaRecorder !== 'undefined';

  const isSupported = isWebSpeechSupported || isRecorderSupported;

  const [engineMode, setEngineMode] = useState<DictationEngineMode>(() =>
    isWebSpeechSupported ? 'webspeech' : 'recorder'
  );

  // Refs pour callbacks afin d'éviter toute fermeture (closure) périmée
  const callbacksRef = useRef<UseSpeechRecognitionOptions>({});
  useEffect(() => {
    if (typeof onTranscriptOrOptions === 'function') {
      callbacksRef.current = { onFinalSegment: onTranscriptOrOptions };
    } else if (onTranscriptOrOptions) {
      callbacksRef.current = onTranscriptOrOptions;
    } else {
      callbacksRef.current = {};
    }
  }, [onTranscriptOrOptions]);

  const recognitionRef = useRef<any | null>(null);
  const shouldKeepListeningRef = useRef<boolean>(false);
  const activeLangRef = useRef<string>('fr-FR');

  // Textes accumulés à travers les redémarrages automatiques d'une même session d'écoute
  const accumulatedPriorSessionsRef = useRef<string>('');
  const currentInstanceFinalRef = useRef<string>('');
  const currentInstanceInterimRef = useRef<string>('');
  const lastEmittedFinalLengthRef = useRef<number>(0);

  // Refs pour le mode MediaRecorder + Transcription IA
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const stopMediaStream = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignorer
        }
      });
      mediaStreamRef.current = null;
    }
  }, []);

  const resetSessionTranscript = useCallback(() => {
    accumulatedPriorSessionsRef.current = '';
    currentInstanceFinalRef.current = '';
    currentInstanceInterimRef.current = '';
    lastEmittedFinalLengthRef.current = 0;
    setTranscript('');
    setInterimTranscript('');
  }, []);

  // Démarrage du mode Enregistrement Audio + Transcription IA serveur (/api/ai/transcribe)
  const startRecorderListening = useCallback(
    async (lang: string) => {
      if (!isRecorderSupported) {
        setError('Votre navigateur ne supporte pas la capture microphone.');
        setIsListening(false);
        return;
      }

      try {
        setError(null);
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });

        mediaStreamRef.current = stream;
        audioChunksRef.current = [];

        const mimeCandidates = [
          'audio/webm;codecs=opus',
          'audio/webm',
          'audio/mp4',
          'audio/ogg;codecs=opus',
        ];
        const selectedMime =
          mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';

        const recorder = selectedMime
          ? new MediaRecorder(stream, { mimeType: selectedMime })
          : new MediaRecorder(stream);

        mediaRecorderRef.current = recorder;

        recorder.ondataavailable = (event: BlobEvent) => {
          if (event.data && event.data.size > 0) {
            audioChunksRef.current.push(event.data);
          }
        };

        recorder.onerror = () => {
          setError('Erreur lors de l’enregistrement audio du microphone.');
          setIsListening(false);
          stopMediaStream();
        };

        recorder.onstop = async () => {
          stopMediaStream();
          setIsListening(false);

          const chunks = audioChunksRef.current;
          audioChunksRef.current = [];

          if (chunks.length === 0) return;

          const mimeType = recorder.mimeType || 'audio/webm';
          const audioBlob = new Blob(chunks, { type: mimeType });

          // Ignorer les enregistrements vides ou trop courts (< 200 octets)
          if (audioBlob.size < 200) return;

          setIsTranscribing(true);
          try {
            const base64Audio = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onloadend = () => {
                const res = reader.result as string;
                resolve(res);
              };
              reader.onerror = () => reject(new Error('Échec de lecture du flux audio'));
              reader.readAsDataURL(audioBlob);
            });

            const response = await fetch('/api/ai/transcribe', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                audioBase64: base64Audio,
                mimeType,
                lang,
              }),
            });

            if (!response.ok) {
              const errData = await response.json().catch(() => ({}));
              throw new Error(
                errData.error || errData.message || `Erreur de transcription (${response.status})`
              );
            }

            const data = await response.json();
            const rawTranscribed = (data.transcript || '').trim();
            const formatted = applyVoicePunctuation(rawTranscribed, lang);

            if (formatted) {
              const combinedFinal = [accumulatedPriorSessionsRef.current, formatted]
                .filter(Boolean)
                .join(' ')
                .trim();
              accumulatedPriorSessionsRef.current = combinedFinal;
              setTranscript(combinedFinal);
              setInterimTranscript('');

              if (callbacksRef.current.onSessionUpdate) {
                callbacksRef.current.onSessionUpdate(combinedFinal, '');
              }
              if (callbacksRef.current.onFinalSegment) {
                callbacksRef.current.onFinalSegment(formatted);
              }
            } else {
              setError('Aucune parole détectée dans l’enregistrement. Parlez distinctement près du micro.');
            }
          } catch (err: any) {
            console.error('Erreur transcription audio :', err);
            setError(
              err?.message || 'Impossible de transcrire l’enregistrement vocal. Vérifiez votre connexion.'
            );
          } finally {
            setIsTranscribing(false);
          }
        };

        recorder.start(250);
        setIsListening(true);
      } catch (err: any) {
        console.error('Erreur accès microphone MediaRecorder :', err);
        stopMediaStream();
        setIsListening(false);
        if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
          setError(
            'Accès au microphone refusé ou bloqué par le navigateur. Autorisez le microphone dans la barre d’adresse ou ouvrez l’application dans un nouvel onglet.'
          );
        } else if (err?.name === 'NotFoundError') {
          setError('Aucun microphone détecté sur cet appareil.');
        } else {
          setError('Impossible d’accéder au microphone.');
        }
      }
    },
    [isRecorderSupported, stopMediaStream]
  );

  // Démarrage d'une instance fraîche de Web Speech API
  const launchWebSpeechInstance = useCallback(
    (lang: string) => {
      const SpeechRecognitionAPI =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

      if (!SpeechRecognitionAPI) {
        if (isRecorderSupported) {
          setEngineMode('recorder');
          startRecorderListening(lang);
        } else {
          setError('La reconnaissance vocale n’est pas supportée par ce navigateur.');
        }
        return;
      }

      // Arrêter proprement toute instance précédente
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onend = null;
          recognitionRef.current.onerror = null;
          recognitionRef.current.onresult = null;
          recognitionRef.current.abort();
        } catch {
          // Ignorer
        }
        recognitionRef.current = null;
      }

      try {
        const recognition = new SpeechRecognitionAPI();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;
        recognition.lang = lang;

        currentInstanceFinalRef.current = '';
        currentInstanceInterimRef.current = '';
        lastEmittedFinalLengthRef.current = 0;

        recognition.onstart = () => {
          setIsListening(true);
          setError(null);
        };

        recognition.onresult = (event: any) => {
          const { finalPart, interimPart } = extractSessionResults(event.results);

          const formattedFinal = applyVoicePunctuation(finalPart, lang);
          const formattedInterim = applyVoicePunctuation(interimPart, lang);

          currentInstanceFinalRef.current = formattedFinal;
          currentInstanceInterimRef.current = formattedInterim;

          const fullCommitted = [accumulatedPriorSessionsRef.current, formattedFinal]
            .filter(Boolean)
            .join(' ')
            .trim();

          setTranscript(fullCommitted);
          setInterimTranscript(formattedInterim);

          // Mise à jour temps réel dans l'éditeur (final + interim en cours de prononciation)
          if (callbacksRef.current.onSessionUpdate) {
            callbacksRef.current.onSessionUpdate(fullCommitted, formattedInterim);
          }

          // Support du callback incrémental onFinalSegment
          if (
            callbacksRef.current.onFinalSegment &&
            formattedFinal.length > lastEmittedFinalLengthRef.current
          ) {
            const delta = formattedFinal.slice(lastEmittedFinalLengthRef.current).trim();
            lastEmittedFinalLengthRef.current = formattedFinal.length;
            if (delta) {
              callbacksRef.current.onFinalSegment(delta);
            }
          }
        };

        recognition.onerror = (event: any) => {
          const errCode = event?.error;

          if (errCode === 'aborted') {
            return;
          }

          // En cas de silence prolongé ('no-speech'), on laisse onend relancer si l'écoute est toujours active
          if (errCode === 'no-speech') {
            return;
          }

          // Si le service réseau WebSpeech de Chrome échoue ('network' ou 'service-not-allowed'),
          // basculer automatiquement sur l'enregistrement MediaRecorder + Transcription IA serveur
          if (
            (errCode === 'network' || errCode === 'service-not-allowed') &&
            isRecorderSupported
          ) {
            console.warn(
              `[Dictation] Web Speech API (${errCode}) indisponible, bascule automatique vers l'enregistreur IA.`
            );
            shouldKeepListeningRef.current = false;
            recognitionRef.current = null;
            setEngineMode('recorder');
            startRecorderListening(lang);
            return;
          }

          shouldKeepListeningRef.current = false;
          setIsListening(false);

          if (errCode === 'not-allowed' || errCode === 'security') {
            setError(
              'Accès au microphone refusé ou bloqué (Iframe/Permissions). Autorisez le micro dans votre navigateur ou ouvrez l’application dans un nouvel onglet.'
            );
          } else if (errCode === 'audio-capture') {
            setError('Aucun microphone détecté ou le microphone est utilisé par une autre application.');
          } else if (errCode === 'network') {
            setError('Erreur réseau du service de reconnaissance vocale du navigateur.');
          } else {
            setError(`Erreur de dictée vocale (${errCode || 'inconnue'}).`);
          }
        };

        recognition.onend = () => {
          // Consolider tout texte final ou intermédiaire restant de cette sous-session
          const sessionCombined = [
            currentInstanceFinalRef.current,
            // Si l'utilisateur a arrêté avant la finalisation d'un segment intermédiaire, on le conserve !
            !shouldKeepListeningRef.current ? currentInstanceInterimRef.current : '',
          ]
            .filter(Boolean)
            .join(' ')
            .trim();

          if (sessionCombined) {
            accumulatedPriorSessionsRef.current = [
              accumulatedPriorSessionsRef.current,
              sessionCombined,
            ]
              .filter(Boolean)
              .join(' ')
              .trim();
          }

          // Si un segment intermédiaire n'avait pas encore été émis via onFinalSegment à l'arrêt
          if (
            !shouldKeepListeningRef.current &&
            currentInstanceInterimRef.current &&
            callbacksRef.current.onFinalSegment
          ) {
            callbacksRef.current.onFinalSegment(currentInstanceInterimRef.current);
          }

          currentInstanceFinalRef.current = '';
          currentInstanceInterimRef.current = '';
          lastEmittedFinalLengthRef.current = 0;
          setInterimTranscript('');

          if (callbacksRef.current.onSessionUpdate) {
            callbacksRef.current.onSessionUpdate(accumulatedPriorSessionsRef.current, '');
          }

          // Si l'utilisateur n'a pas cliqué sur Arrêter, relancer automatiquement la reconnaissance
          if (shouldKeepListeningRef.current) {
            setTimeout(() => {
              if (shouldKeepListeningRef.current) {
                launchWebSpeechInstance(activeLangRef.current);
              }
            }, 120);
          } else {
            setIsListening(false);
          }
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch (e: any) {
        console.error('Échec démarrage Web Speech :', e);
        if (isRecorderSupported) {
          setEngineMode('recorder');
          startRecorderListening(lang);
        } else {
          setIsListening(false);
          setError('Impossible de démarrer la reconnaissance vocale sur ce navigateur.');
        }
      }
    },
    [isRecorderSupported, startRecorderListening]
  );

  const startListening = useCallback(
    async (lang = 'fr-FR') => {
      setError(null);
      activeLangRef.current = lang;
      resetSessionTranscript();

      if (!isSupported) {
        setError('La dictée vocale n’est pas supportée sur ce navigateur.');
        return;
      }

      if (engineMode === 'recorder' || !isWebSpeechSupported) {
        shouldKeepListeningRef.current = false;
        await startRecorderListening(lang);
      } else {
        shouldKeepListeningRef.current = true;
        launchWebSpeechInstance(lang);
      }
    },
    [
      isSupported,
      engineMode,
      isWebSpeechSupported,
      resetSessionTranscript,
      startRecorderListening,
      launchWebSpeechInstance,
    ]
  );

  const stopListening = useCallback(() => {
    shouldKeepListeningRef.current = false;

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        stopMediaStream();
        setIsListening(false);
      }
      return;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        setIsListening(false);
      }
    } else {
      setIsListening(false);
    }
  }, [stopMediaStream]);

  // Nettoyage complet au démontage du composant
  useEffect(() => {
    return () => {
      shouldKeepListeningRef.current = false;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onend = null;
          recognitionRef.current.abort();
        } catch {
          // Ignorer
        }
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.onstop = null;
          mediaRecorderRef.current.stop();
        } catch {
          // Ignorer
        }
      }
      stopMediaStream();
    };
  }, [stopMediaStream]);

  return {
    isListening,
    isTranscribing,
    transcript,
    interimTranscript,
    engineMode,
    setEngineMode,
    startListening,
    stopListening,
    resetSessionTranscript,
    isSupported,
    isWebSpeechSupported,
    isRecorderSupported,
    error,
    clearError: () => setError(null),
  };
}
