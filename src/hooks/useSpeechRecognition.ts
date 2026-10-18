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
  startListening: (lang?: string) => void;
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
 * (Corrige notamment le bug cumulatif de Chrome Android)
 */
function extractSessionResults(
  results: any,
  startIndex: number = 0
): { finalPart: string; interimPart: string } {
  const finalSegments: string[] = [];
  const interimSegments: string[] = [];

  const safeStart = Math.max(0, Math.min(startIndex, results.length));

  for (let i = safeStart; i < results.length; i++) {
    const item = results[i];
    const rawPiece = (item[0]?.transcript || '').trim();
    if (!rawPiece) continue;

    if (item.isFinal) {
      if (finalSegments.length > 0) {
        const prev = finalSegments[finalSegments.length - 1];
        const prevNorm = prev.toLowerCase().replace(/[.,!?;:…]+$/, '').trim();
        const currNorm = rawPiece.toLowerCase().replace(/[.,!?;:…]+$/, '').trim();

        // Sur Android Chrome, chaque résultat final peut contenir la totalité des résultats précédents
        if (prevNorm && (currNorm === prevNorm || currNorm.startsWith(prevNorm))) {
          finalSegments[finalSegments.length - 1] = rawPiece;
          continue;
        }
        // Si le segment précédent contient déjà ce nouveau segment (répétition partielle Android)
        if (currNorm && prevNorm.startsWith(currNorm)) {
          continue;
        }
      }
      finalSegments.push(rawPiece);
    } else {
      if (interimSegments.length > 0) {
        const prevInterim = interimSegments[interimSegments.length - 1];
        const prevNorm = prevInterim.toLowerCase().replace(/[.,!?;:…]+$/, '').trim();
        const currNorm = rawPiece.toLowerCase().replace(/[.,!?;:…]+$/, '').trim();
        if (prevNorm && (currNorm === prevNorm || currNorm.startsWith(prevNorm))) {
          interimSegments[interimSegments.length - 1] = rawPiece;
          continue;
        }
      }
      interimSegments.push(rawPiece);
    }
  }

  const finalPart = finalSegments.join(' ').trim();
  let interimPart = interimSegments.join(' ').trim();

  // Sur Android, l'interim peut aussi répéter le dernier segment final
  if (finalPart && interimPart) {
    const finalNorm = finalPart.toLowerCase().replace(/[.,!?;:…]+$/, '').trim();
    const interimLower = interimPart.toLowerCase();
    if (finalNorm && interimLower.startsWith(finalNorm)) {
      interimPart = interimPart.slice(finalNorm.length).replace(/^[.,!?;:…\s]+/, '').trim();
    }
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
  const [canUseServerTranscribe, setCanUseServerTranscribe] = useState<boolean>(false);

  const isWebSpeechSupported =
    typeof window !== 'undefined' &&
    Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

  const hasMediaRecorderAPI =
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof window.MediaRecorder !== 'undefined';

  // Le mode enregistreur serveur n'est proposé que si le backend IA (/api/health) est réellement actif (non statique sur Vercel)
  const isRecorderSupported = hasMediaRecorderAPI && canUseServerTranscribe;
  const isSupported = isWebSpeechSupported || isRecorderSupported;

  const [engineMode, setEngineMode] = useState<DictationEngineMode>('webspeech');
  const canUseServerTranscribeRef = useRef<boolean>(false);

  // Vérifier une seule fois si le serveur IA (/api/ai/transcribe) est disponible (ex: inactif sur Vercel statique)
  useEffect(() => {
    let mounted = true;
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!mounted) return;
        const available = Boolean(data && data.status === 'ok' && data.hasApiKey);
        canUseServerTranscribeRef.current = available;
        setCanUseServerTranscribe(available);
        if (!isWebSpeechSupported && available && hasMediaRecorderAPI) {
          setEngineMode('recorder');
        }
      })
      .catch(() => {
        if (!mounted) return;
        canUseServerTranscribeRef.current = false;
        setCanUseServerTranscribe(false);
      });
    return () => {
      mounted = false;
    };
  }, [isWebSpeechSupported, hasMediaRecorderAPI]);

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
  const isAutoRestartRef = useRef<boolean>(false);
  const hasStartedOnceInSessionRef = useRef<boolean>(false);
  const networkRetryCountRef = useRef<number>(0);
  const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopSafetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeLangRef = useRef<string>('fr-FR');

  // Textes accumulés à travers les redémarrages automatiques d'une même session d'écoute
  const accumulatedPriorSessionsRef = useRef<string>('');
  const currentInstanceFinalRef = useRef<string>('');
  const currentInstanceInterimRef = useRef<string>('');
  const lastNonEmptyInterimRef = useRef<string>('');
  const lastEmittedFinalLengthRef = useRef<number>(0);
  const lastRawResultsLengthRef = useRef<number>(0);
  const resultStartIndexRef = useRef<number>(0);

  // Refs pour le mode MediaRecorder + Transcription IA
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const clearTimers = useCallback(() => {
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (stopSafetyTimerRef.current) {
      clearTimeout(stopSafetyTimerRef.current);
      stopSafetyTimerRef.current = null;
    }
  }, []);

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

  /**
   * Consolide les segments finaux et intermédiaires non encore validés de la sous-session courante
   */
  const consolidateCurrentSession = useCallback(() => {
    const finalStr = currentInstanceFinalRef.current;
    let leftoverInterim =
      currentInstanceInterimRef.current || lastNonEmptyInterimRef.current;

    if (
      finalStr &&
      leftoverInterim &&
      finalStr.toLowerCase().endsWith(leftoverInterim.toLowerCase())
    ) {
      leftoverInterim = '';
    }

    const sessionCombined = [finalStr, leftoverInterim]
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

    if (leftoverInterim && callbacksRef.current.onFinalSegment) {
      callbacksRef.current.onFinalSegment(leftoverInterim);
    }

    currentInstanceFinalRef.current = '';
    currentInstanceInterimRef.current = '';
    lastNonEmptyInterimRef.current = '';
    lastEmittedFinalLengthRef.current = 0;
    lastRawResultsLengthRef.current = 0;
    resultStartIndexRef.current = 0;
    setInterimTranscript('');
    setTranscript(accumulatedPriorSessionsRef.current);

    if (callbacksRef.current.onSessionUpdate && accumulatedPriorSessionsRef.current) {
      callbacksRef.current.onSessionUpdate(accumulatedPriorSessionsRef.current, '');
    }
  }, []);

  const resetSessionTranscript = useCallback(() => {
    accumulatedPriorSessionsRef.current = '';
    currentInstanceFinalRef.current = '';
    currentInstanceInterimRef.current = '';
    lastNonEmptyInterimRef.current = '';
    lastEmittedFinalLengthRef.current = 0;
    resultStartIndexRef.current = lastRawResultsLengthRef.current;
    setTranscript('');
    setInterimTranscript('');
  }, []);

  // Démarrage du mode Enregistrement Audio + Transcription IA serveur (/api/ai/transcribe)
  const startRecorderListening = useCallback(
    async (lang: string) => {
      if (!hasMediaRecorderAPI || !canUseServerTranscribeRef.current) {
        setError(
          'La dictée vocale nécessite Google Chrome, Microsoft Edge ou Safari sur cet appareil.'
        );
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

          if (audioBlob.size < 200) return;

          setIsTranscribing(true);
          try {
            const base64Audio = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onloadend = () => resolve(reader.result as string);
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
              // Si la route serveur n'est pas disponible (ex: Vercel), revenir immédiatement à WebSpeech
              if (isWebSpeechSupported) {
                setEngineMode('webspeech');
              }
              const errData = await response.json().catch(() => ({}));
              throw new Error(
                errData.error || errData.message || `Service de transcription indisponible (${response.status})`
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
              setError('Aucune parole détectée. Parlez distinctement près du microphone.');
            }
          } catch (err: any) {
            console.error('Erreur transcription audio :', err);
            setError(
              err?.message || 'Impossible de transcrire l’enregistrement vocal.'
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
            'Accès au microphone refusé ou bloqué par le navigateur. Autorisez le microphone dans la barre d’adresse.'
          );
        } else if (err?.name === 'NotFoundError') {
          setError('Aucun microphone détecté sur cet appareil.');
        } else {
          setError('Impossible d’accéder au microphone.');
        }
      }
    },
    [hasMediaRecorderAPI, isWebSpeechSupported, stopMediaStream]
  );

  // Démarrage d'une instance Web Speech API (100% client-side, compatible Vercel & PWA)
  const launchWebSpeechInstance = useCallback(
    (lang: string, isAutoRestart: boolean = false) => {
      const SpeechRecognitionAPI =
        typeof window !== 'undefined'
          ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
          : null;

      if (!SpeechRecognitionAPI) {
        if (canUseServerTranscribeRef.current && hasMediaRecorderAPI) {
          setEngineMode('recorder');
          startRecorderListening(lang);
        } else {
          setIsListening(false);
          setError(
            'La reconnaissance vocale n’est pas supportée par ce navigateur. Utilisez Google Chrome, Microsoft Edge ou Safari.'
          );
        }
        return;
      }

      // Nettoyer proprement toute instance précédente
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onend = null;
          recognitionRef.current.onerror = null;
          recognitionRef.current.onresult = null;
          recognitionRef.current.onstart = null;
          recognitionRef.current.abort();
        } catch {
          // Ignorer
        }
        recognitionRef.current = null;
      }

      try {
        const isAndroid =
          typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);

        const recognition = new SpeechRecognitionAPI();
        // Sur Android Chrome, continuous=true provoque des répétitions cumulatives ou blocages ;
        // continuous=false + relance automatique dans onend offre une dictée fluide sans doublons.
        recognition.continuous = !isAndroid;
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;
        recognition.lang = lang;

        isAutoRestartRef.current = isAutoRestart;
        currentInstanceFinalRef.current = '';
        currentInstanceInterimRef.current = '';
        lastNonEmptyInterimRef.current = '';
        lastEmittedFinalLengthRef.current = 0;
        lastRawResultsLengthRef.current = 0;
        resultStartIndexRef.current = 0;

        recognition.onstart = () => {
          hasStartedOnceInSessionRef.current = true;
          isAutoRestartRef.current = false;
          networkRetryCountRef.current = 0;
          setIsListening(true);
          setError(null);
        };

        recognition.onresult = (event: any) => {
          if (!event?.results) return;
          lastRawResultsLengthRef.current = event.results.length;

          const { finalPart, interimPart } = extractSessionResults(
            event.results,
            resultStartIndexRef.current
          );

          const formattedFinal = applyVoicePunctuation(finalPart, lang);
          const formattedInterim = applyVoicePunctuation(interimPart, lang);

          if (formattedFinal.length > currentInstanceFinalRef.current.length) {
            // Un nouveau segment final a intégré l'ancien segment intermédiaire
            lastNonEmptyInterimRef.current = formattedInterim;
          } else if (formattedInterim) {
            lastNonEmptyInterimRef.current = formattedInterim;
          }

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
            const effectiveInterim =
              formattedInterim ||
              (!formattedFinal && lastNonEmptyInterimRef.current ? lastNonEmptyInterimRef.current : '');
            if (fullCommitted || effectiveInterim) {
              callbacksRef.current.onSessionUpdate(fullCommitted, effectiveInterim);
            }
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

          if (errCode === 'aborted' || errCode === 'no-speech') {
            return;
          }

          // Si l'erreur survient lors d'une relance automatique après une phrase déjà dictée
          // (ex. iOS Safari ou mobile refusant un start() hors clic direct),
          // on termine proprement l'écoute sans afficher de fausse erreur et en conservant le texte dicté.
          if (isAutoRestartRef.current || hasStartedOnceInSessionRef.current) {
            if (
              errCode === 'not-allowed' ||
              errCode === 'service-not-allowed' ||
              errCode === 'network'
            ) {
              if (errCode === 'network' && networkRetryCountRef.current < 1) {
                networkRetryCountRef.current += 1;
                return; // Laisser onend tenter une relance rapide
              }
              consolidateCurrentSession();
              shouldKeepListeningRef.current = false;
              setIsListening(false);
              return;
            }
          }

          // Sur le tout premier démarrage, tenter 1 relance rapide si erreur 'network' transitoire
          if (errCode === 'network' && networkRetryCountRef.current < 1) {
            networkRetryCountRef.current += 1;
            clearTimers();
            restartTimerRef.current = setTimeout(() => {
              if (shouldKeepListeningRef.current) {
                launchWebSpeechInstance(activeLangRef.current, true);
              }
            }, 250);
            return;
          }

          // Bascule vers l'enregistreur IA UNIQUEMENT si le serveur IA est réellement disponible
          if (
            (errCode === 'network' || errCode === 'service-not-allowed') &&
            canUseServerTranscribeRef.current &&
            hasMediaRecorderAPI
          ) {
            shouldKeepListeningRef.current = false;
            recognitionRef.current = null;
            setEngineMode('recorder');
            startRecorderListening(lang);
            return;
          }

          shouldKeepListeningRef.current = false;
          consolidateCurrentSession();
          setIsListening(false);

          if (errCode === 'not-allowed' || errCode === 'security') {
            setError(
              'Accès au microphone refusé ou bloqué. Autorisez le microphone dans les paramètres du navigateur (icône cadenas de la barre d’adresse).'
            );
          } else if (errCode === 'audio-capture') {
            setError(
              'Aucun microphone détecté ou le microphone est utilisé par une autre application.'
            );
          } else if (errCode === 'network' || errCode === 'service-not-allowed') {
            setError(
              'Le service de reconnaissance vocale du navigateur est indisponible ou bloqué (utilisez Google Chrome, Microsoft Edge ou Safari avec une connexion active).'
            );
          } else {
            setError(`Erreur de dictée vocale (${errCode || 'inconnue'}).`);
          }
        };

        recognition.onend = () => {
          if (stopSafetyTimerRef.current) {
            clearTimeout(stopSafetyTimerRef.current);
            stopSafetyTimerRef.current = null;
          }

          // Consolider systématiquement tout texte final ou intermédiaire prononcé durant cette sous-session
          consolidateCurrentSession();

          // Si l'utilisateur n'a pas cliqué sur Arrêter, relancer automatiquement la reconnaissance
          if (shouldKeepListeningRef.current) {
            clearTimers();
            restartTimerRef.current = setTimeout(() => {
              if (!shouldKeepListeningRef.current) return;
              // Tenter d'abord de redémarrer la même instance SpeechRecognition (préserve mieux l'autorisation sur mobile)
              if (recognitionRef.current) {
                try {
                  isAutoRestartRef.current = true;
                  recognitionRef.current.start();
                  return;
                } catch {
                  // Si l'instance ne peut pas être redémarrée directement, recréer une instance propre
                }
              }
              launchWebSpeechInstance(activeLangRef.current, true);
            }, 80);
          } else {
            setIsListening(false);
          }
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch (e: any) {
        console.error('Échec démarrage Web Speech :', e);
        if (isAutoRestartRef.current || hasStartedOnceInSessionRef.current) {
          consolidateCurrentSession();
          shouldKeepListeningRef.current = false;
          setIsListening(false);
          return;
        }
        if (canUseServerTranscribeRef.current && hasMediaRecorderAPI) {
          setEngineMode('recorder');
          startRecorderListening(lang);
        } else {
          shouldKeepListeningRef.current = false;
          setIsListening(false);
          setError(
            'Impossible de démarrer la reconnaissance vocale. Vérifiez les permissions du microphone dans votre navigateur.'
          );
        }
      }
    },
    [
      hasMediaRecorderAPI,
      startRecorderListening,
      consolidateCurrentSession,
      clearTimers,
    ]
  );

  const startListening = useCallback(
    (lang = 'fr-FR') => {
      clearTimers();
      setError(null);
      activeLangRef.current = lang;
      hasStartedOnceInSessionRef.current = false;
      isAutoRestartRef.current = false;
      networkRetryCountRef.current = 0;
      resetSessionTranscript();

      if (!isSupported) {
        setError(
          'La dictée vocale n’est pas supportée sur ce navigateur. Utilisez Google Chrome, Microsoft Edge ou Safari.'
        );
        return;
      }

      if (
        (engineMode === 'recorder' && canUseServerTranscribeRef.current) ||
        (!isWebSpeechSupported && canUseServerTranscribeRef.current)
      ) {
        shouldKeepListeningRef.current = false;
        void startRecorderListening(lang);
      } else {
        shouldKeepListeningRef.current = true;
        launchWebSpeechInstance(lang, false);
      }
    },
    [
      isSupported,
      engineMode,
      isWebSpeechSupported,
      clearTimers,
      resetSessionTranscript,
      startRecorderListening,
      launchWebSpeechInstance,
    ]
  );

  const stopListening = useCallback(() => {
    shouldKeepListeningRef.current = false;
    isAutoRestartRef.current = false;
    clearTimers();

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
      // Filet de sécurité : si le navigateur ne déclenche pas onend dans les 350ms après stop()
      stopSafetyTimerRef.current = setTimeout(() => {
        consolidateCurrentSession();
        setIsListening(false);
      }, 350);

      try {
        recognitionRef.current.stop();
      } catch {
        clearTimers();
        consolidateCurrentSession();
        setIsListening(false);
      }
    } else {
      consolidateCurrentSession();
      setIsListening(false);
    }
  }, [clearTimers, stopMediaStream, consolidateCurrentSession]);

  // Nettoyage complet au démontage du composant
  useEffect(() => {
    return () => {
      shouldKeepListeningRef.current = false;
      clearTimers();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onend = null;
          recognitionRef.current.onerror = null;
          recognitionRef.current.onresult = null;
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
  }, [clearTimers, stopMediaStream]);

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
