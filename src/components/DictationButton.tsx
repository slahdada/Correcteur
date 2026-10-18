import React, { useState, useRef, useEffect } from 'react';
import {
  Mic,
  MicOff,
  AlertCircle,
  X,
  Globe,
  ExternalLink,
  Loader2,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';

interface DictationButtonProps {
  currentText?: string;
  onTextChange?: (newText: string) => void;
  onAppendText?: (text: string) => void;
  onStartDictation?: () => void;
}

/**
 * Combine proprement le texte initial de l'éditeur avec le flux dicté en temps réel
 */
function combineBaseAndDictated(
  baseText: string,
  sessionCommitted: string,
  sessionInterim: string
): string {
  let dictated = [sessionCommitted, sessionInterim].filter(Boolean).join(' ').trim();
  if (!dictated) return baseText;

  const trimmedBase = baseText.trimEnd();
  const shouldCapitalize = !trimmedBase || /[.!?…؟\n]\s*$/.test(trimmedBase);

  if (shouldCapitalize && dictated.length > 0) {
    dictated = dictated.charAt(0).toUpperCase() + dictated.slice(1);
  }

  if (!trimmedBase) {
    return dictated;
  }

  if (baseText.endsWith('\n') || dictated.startsWith('\n')) {
    return `${trimmedBase}\n${dictated.replace(/^\n+/, '')}`;
  }

  // Si la dictée commence par un signe de ponctuation simple (, . ; : ! ?), gérer l'espacement
  if (/^[.,…]/.test(dictated)) {
    return `${trimmedBase}${dictated}`;
  }

  return `${trimmedBase} ${dictated}`;
}

export const DictationButton: React.FC<DictationButtonProps> = ({
  currentText,
  onTextChange,
  onAppendText,
  onStartDictation,
}) => {
  const [dictationLang, setDictationLang] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('typograph_dictation_lang') || 'fr-FR';
    }
    return 'fr-FR';
  });
  const [showLangMenu, setShowLangMenu] = useState<boolean>(false);

  const currentTextRef = useRef<string>(currentText || '');
  const baseTextRef = useRef<string>(currentText || '');
  const lastAppliedTextRef = useRef<string>(currentText || '');

  const speechRec = useSpeechRecognition({
    onSessionUpdate: (fullSessionText, interimText) => {
      if (onTextChange) {
        const combined = combineBaseAndDictated(
          baseTextRef.current,
          fullSessionText,
          interimText
        );
        lastAppliedTextRef.current = combined;
        currentTextRef.current = combined;
        onTextChange(combined);
      }
    },
    onFinalSegment: (segment) => {
      // Utilisé uniquement si le composant parent n'a fourni que onAppendText sans onTextChange
      if (!onTextChange && onAppendText && segment.trim()) {
        onAppendText(segment.trim());
      }
    },
  });

  // Synchroniser currentTextRef et détecter uniquement un effacement explicite par l'utilisateur (bouton Supprimer)
  useEffect(() => {
    const val = currentText ?? '';
    const prevApplied = lastAppliedTextRef.current;
    currentTextRef.current = val;

    if (speechRec.isListening && val === '' && prevApplied !== '') {
      baseTextRef.current = '';
      lastAppliedTextRef.current = '';
      speechRec.resetSessionTranscript();
    }
  }, [currentText, speechRec.isListening, speechRec.resetSessionTranscript]);

  const handleToggle = () => {
    setShowLangMenu(false);
    if (speechRec.isListening) {
      speechRec.stopListening();
    } else {
      // Mémoriser le texte présent dans le champ au moment où débute la dictée
      baseTextRef.current = currentTextRef.current || '';
      lastAppliedTextRef.current = baseTextRef.current;
      if (onStartDictation) {
        onStartDictation();
      }
      // Appel synchrone direct dans le gestionnaire de clic (requis par Safari iOS / Chrome Android sur Vercel)
      speechRec.startListening(dictationLang);
    }
  };

  const handleSelectLanguage = (newLang: string) => {
    setDictationLang(newLang);
    if (typeof window !== 'undefined') {
      localStorage.setItem('typograph_dictation_lang', newLang);
    }
    setShowLangMenu(false);

    // Si l'écoute est en cours, basculer vers la nouvelle langue sans perdre le texte déjà dicté
    if (speechRec.isListening) {
      baseTextRef.current = currentTextRef.current || '';
      lastAppliedTextRef.current = baseTextRef.current;
      speechRec.stopListening();
      setTimeout(() => {
        speechRec.startListening(newLang);
      }, 180);
    }
  };

  const isInIframe =
    typeof window !== 'undefined' &&
    (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

  const isPermissionError =
    speechRec.error &&
    (speechRec.error.includes('refusé') ||
      speechRec.error.includes('bloqué') ||
      speechRec.error.includes('Iframe') ||
      speechRec.error.includes('Permissions'));

  const currentHref = typeof window !== 'undefined' ? window.location.href : '#';

  return (
    <div className="relative inline-flex items-center gap-1">
      {/* Bouton principal Micro Dictée */}
      <button
        type="button"
        onClick={handleToggle}
        disabled={speechRec.isTranscribing}
        title={
          speechRec.isTranscribing
            ? 'Transcription audio en cours…'
            : speechRec.isListening
            ? speechRec.engineMode === 'recorder'
              ? 'Terminer l’enregistrement et transcrire'
              : 'Arrêter la dictée vocale'
            : `Activer la dictée vocale (${dictationLang === 'fr-FR' ? 'Français' : 'Arabe'})`
        }
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer shadow-xs select-none ${
          speechRec.isTranscribing
            ? 'bg-indigo-600 text-white cursor-wait'
            : speechRec.isListening
            ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-500/30 ring-2 ring-rose-400/50'
            : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
        }`}
      >
        {speechRec.isTranscribing ? (
          <>
            <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
            <span>Transcription…</span>
          </>
        ) : speechRec.isListening ? (
          <>
            <span className="w-2 h-2 rounded-full bg-white animate-ping shrink-0" />
            <MicOff className="w-3.5 h-3.5 shrink-0" />
            <span>
              {speechRec.engineMode === 'recorder' ? 'Terminer & Transcrire' : 'Arrêter la dictée'}
            </span>
          </>
        ) : (
          <>
            <Mic className="w-3.5 h-3.5 text-rose-500 shrink-0" />
            <span>Dicter</span>
            <span className="px-1 py-0.2 rounded text-[10px] font-mono bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
              {dictationLang === 'fr-FR' ? 'FR' : 'AR'}
            </span>
          </>
        )}
      </button>

      {/* Bouton de configuration (Langue de dictée) */}
      <button
        type="button"
        onClick={() => setShowLangMenu(!showLangMenu)}
        title="Choisir la langue de dictée vocale"
        className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
          showLangMenu
            ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300'
            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
        }`}
        aria-label="Options de dictée vocale"
      >
        <Globe className="w-3.5 h-3.5 text-indigo-500" />
      </button>

      {/* Menu popover : Langue & Moteur de dictée */}
      {showLangMenu && (
        <div className="absolute left-0 sm:left-auto sm:right-0 top-full mt-2 z-50 w-64 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl space-y-2.5 text-xs">
          <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 dark:border-slate-800">
            <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
              Langue de dictée
            </span>
            <button
              type="button"
              onClick={() => setShowLangMenu(false)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              aria-label="Fermer le menu"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-1">
            <button
              type="button"
              onClick={() => handleSelectLanguage('fr-FR')}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                dictationLang === 'fr-FR'
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span>🇫🇷 Français (fr-FR)</span>
              {dictationLang === 'fr-FR' && <span className="text-[10px]">✓</span>}
            </button>
            <button
              type="button"
              onClick={() => handleSelectLanguage('ar-SA')}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                dictationLang === 'ar-SA'
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span>🇸🇦 العربية (ar-SA)</span>
              {dictationLang === 'ar-SA' && <span className="text-[10px]">✓</span>}
            </button>
          </div>

          {/* Choix du moteur uniquement si le serveur IA de transcription est actif */}
          {speechRec.isWebSpeechSupported && speechRec.isRecorderSupported && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Mode de capture
              </span>
              <button
                type="button"
                onClick={() => {
                  speechRec.setEngineMode('webspeech');
                  setShowLangMenu(false);
                }}
                className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer ${
                  speechRec.engineMode === 'webspeech'
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Zap className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <div>
                  <span className="block text-[11px]">Dictée directe temps réel</span>
                  <span className="block text-[10px] text-slate-400">Insertion mot à mot</span>
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  speechRec.setEngineMode('recorder');
                  setShowLangMenu(false);
                }}
                className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer ${
                  speechRec.engineMode === 'recorder'
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                <div>
                  <span className="block text-[11px]">Transcription IA haute précision</span>
                  <span className="block text-[10px] text-slate-400">Serveur Gemini actif</span>
                </div>
              </button>
            </div>
          )}

          <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-400 leading-relaxed">
            Commandes vocales : dites <em>« à la ligne »</em>, <em>« nouveau paragraphe »</em> ou <em>« point d’interrogation »</em>.
          </div>
        </div>
      )}

      {/* Alerte d'erreur de dictée */}
      {speechRec.error && (
        <div className="absolute left-0 top-full mt-2 z-50 w-80 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/95 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-100 text-xs shadow-xl space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{speechRec.error}</span>
            </div>
            <button
              type="button"
              onClick={speechRec.clearError}
              className="text-amber-600 hover:text-amber-800 dark:text-amber-400 shrink-0 cursor-pointer"
              aria-label="Fermer l'alerte"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-col gap-1.5">
            {speechRec.engineMode === 'webspeech' &&
              speechRec.isRecorderSupported &&
              !isPermissionError && (
                <button
                  type="button"
                  onClick={() => {
                    speechRec.clearError();
                    speechRec.setEngineMode('recorder');
                    baseTextRef.current = currentTextRef.current || '';
                    speechRec.startListening(dictationLang);
                  }}
                  className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shadow-xs transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>Utiliser la Transcription IA</span>
                </button>
              )}

            {isPermissionError && isInIframe && (
              <a
                href={currentHref}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shadow-xs transition-colors cursor-pointer no-underline"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Ouvrir dans un nouvel onglet</span>
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
