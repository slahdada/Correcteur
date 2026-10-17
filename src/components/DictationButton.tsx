import React, { useState } from 'react';
import { Mic, MicOff, AlertCircle, X, Globe, ExternalLink } from 'lucide-react';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';

interface DictationButtonProps {
  onAppendText: (text: string) => void;
}

export const DictationButton: React.FC<DictationButtonProps> = ({ onAppendText }) => {
  const [dictationLang, setDictationLang] = useState<string>('fr-FR');
  const [showLangMenu, setShowLangMenu] = useState<boolean>(false);

  const speechRec = useSpeechRecognition((newText) => {
    if (newText) {
      onAppendText(newText.trim());
    }
  });

  if (!speechRec.isSupported) {
    return null;
  }

  const handleToggle = async () => {
    if (speechRec.isListening) {
      speechRec.stopListening();
    } else {
      await speechRec.startListening(dictationLang);
    }
  };

  const isPermissionError = speechRec.error && (speechRec.error.includes('refusé') || speechRec.error.includes('bloqué') || speechRec.error.includes('iframe'));

  return (
    <div className="relative inline-flex items-center gap-1">
      {/* Bouton Micro Dictée */}
      <button
        type="button"
        onClick={handleToggle}
        title={speechRec.isListening ? 'Arrêter la dictée vocale' : 'Activer la dictée vocale'}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer shadow-xs ${
          speechRec.isListening
            ? 'bg-rose-600 text-white animate-pulse shadow-rose-500/30'
            : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
        }`}
      >
        {speechRec.isListening ? (
          <>
            <span className="w-2 h-2 rounded-full bg-white animate-ping" />
            <MicOff className="w-3.5 h-3.5" />
            <span>Écoute en cours…</span>
          </>
        ) : (
          <>
            <Mic className="w-3.5 h-3.5 text-rose-500" />
            <span>Dicter</span>
            <span className="px-1 py-0.2 rounded text-[10px] font-mono bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
              {dictationLang === 'fr-FR' ? 'FR' : 'AR'}
            </span>
          </>
        )}
      </button>

      {/* Choix de la langue de dictée */}
      <button
        type="button"
        onClick={() => setShowLangMenu(!showLangMenu)}
        title="Changer la langue de dictée"
        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
        aria-label="Langue de dictée"
      >
        <Globe className="w-3.5 h-3.5 text-indigo-500" />
      </button>

      {/* Menu popover langue */}
      {showLangMenu && (
        <div className="absolute right-0 top-full mt-2 z-50 w-44 p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl space-y-1 text-xs">
          <div className="flex items-center justify-between px-2 py-1 text-[11px] font-semibold text-slate-500 border-b border-slate-100 dark:border-slate-800">
            <span>Langue de dictée</span>
            <button onClick={() => setShowLangMenu(false)} className="text-slate-400 hover:text-slate-600">
              <X className="w-3 h-3" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setDictationLang('fr-FR');
              setShowLangMenu(false);
            }}
            className={`w-full text-left px-2.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
              dictationLang === 'fr-FR'
                ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            🇫🇷 Français (fr-FR)
          </button>
          <button
            type="button"
            onClick={() => {
              setDictationLang('ar-SA');
              setShowLangMenu(false);
            }}
            className={`w-full text-left px-2.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
              dictationLang === 'ar-SA'
                ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            🇸🇦 العربية (ar-SA)
          </button>
        </div>
      )}

      {/* Erreur de dictée */}
      {speechRec.error && (
        <div className="absolute left-0 top-full mt-2 z-50 w-80 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/95 border border-amber-300 text-amber-900 dark:text-amber-100 text-xs shadow-xl space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{speechRec.error}</span>
            </div>
            <button onClick={speechRec.clearError} className="text-amber-600 hover:text-amber-800 shrink-0">
              <X className="w-4 h-4" />
            </button>
          </div>

          {isPermissionError && (
            <button
              type="button"
              onClick={speechRec.openInNewTab}
              className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shadow-sm transition-colors cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Ouvrir dans un nouvel onglet</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
