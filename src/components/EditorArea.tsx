import React, { useState } from 'react';
import {
  Sparkles,
  Copy,
  Eye,
  EyeOff,
  Check,
  CheckCheck,
  Trash2,
  Loader2,
  AlertCircle,
  X,
  FileCheck,
  Wand2,
  Star,
} from 'lucide-react';
import { UseWebSpeechReturn, isArabicText } from '../hooks/useWebSpeech';
import { SpeechControls } from './SpeechControls';
import { DictationButton } from './DictationButton';

interface EditorAreaProps {
  originalText: string;
  setOriginalText: (text: string) => void;
  cleanedText: string;
  setCleanedText: (text: string) => void;
  onCorrect: () => void;
  onApplyAll?: () => void;
  correctionsCount?: number;
  isAnalyzing: boolean;
  errorMessage?: string | null;
  onDismissError?: () => void;
  onFallbackLocalClean?: () => void;
  speech: UseWebSpeechReturn;
  onSaveFavorite?: (text: string, category: 'correction' | 'style') => void;
}

export const EditorArea: React.FC<EditorAreaProps> = ({
  originalText,
  setOriginalText,
  cleanedText,
  setCleanedText,
  onCorrect,
  onApplyAll,
  correctionsCount = 0,
  isAnalyzing,
  errorMessage,
  onDismissError,
  onFallbackLocalClean,
  speech,
  onSaveFavorite,
}) => {
  const [showSpacesVisualizer, setShowSpacesVisualizer] = useState(false);
  const [copied, setCopied] = useState(false);
  const [appliedToast, setAppliedToast] = useState(false);
  const [viewMode, setViewMode] = useState<'split' | 'original' | 'result'>('split');

  const isArabicSource = isArabicText(originalText);
  const isArabicResult = isArabicText(cleanedText);
  const textToSpeak = cleanedText || originalText;

  const handleTriggerCorrect = () => {
    if (viewMode === 'original') {
      setViewMode('result');
    }
    onCorrect();
  };

  const handleCopy = async () => {
    const textToCopy = cleanedText || originalText;
    if (!textToCopy) return;
    await navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleReplaceSource = () => {
    if (!cleanedText) return;
    if (onApplyAll) {
      onApplyAll();
    } else {
      setOriginalText(cleanedText);
    }
    setAppliedToast(true);
    setTimeout(() => setAppliedToast(false), 2000);
  };

  const hasDifferences = Boolean(cleanedText && cleanedText.trim() !== originalText.trim());

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 bg-slate-50 dark:bg-slate-950 transition-colors">
      {/* Barre d'outils supérieure de l'éditeur */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        {/* Action principale de correction */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleTriggerCorrect}
            disabled={isAnalyzing}
            title="Lancer la correction intégrale (Raccourci : Ctrl+Entrée ou Cmd+Entrée)"
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-400 dark:disabled:bg-indigo-700/60 text-white text-xs font-semibold active:scale-95 transition-all cursor-pointer shadow-xs disabled:cursor-not-allowed select-none"
          >
            {isAnalyzing ? (
              <Loader2 className="w-4 h-4 animate-spin text-white" />
            ) : (
              <Sparkles className="w-4 h-4 text-amber-300 fill-amber-300" />
            )}
            <span>{isAnalyzing ? 'Correction en cours…' : 'Corriger'}</span>
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-white/20 text-[10px] font-mono leading-none">
              ⌘↵
            </kbd>
          </button>

          <DictationButton
            currentText={originalText}
            onTextChange={(updatedText) => {
              if (viewMode === 'result') {
                setViewMode('original');
              }
              setOriginalText(updatedText);
            }}
            onStartDictation={() => {
              if (viewMode === 'result') {
                setViewMode('original');
              }
            }}
            onAppendText={(text) => setOriginalText(originalText ? `${originalText} ${text}` : text)}
          />

          {hasDifferences && (
            <button
              onClick={handleReplaceSource}
              title="Remplacer le texte source par la version corrigée"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer active:scale-95"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>{appliedToast ? 'Source mise à jour !' : 'Appliquer au texte source'}</span>
            </button>
          )}
        </div>

        {/* Utilitaires : Révélateur d'espaces, Vue mobile, Copier, Effacer */}
        <div className="flex items-center gap-1.5">
          {/* Bascule Révélateur d'espaces insécables */}
          <button
            onClick={() => setShowSpacesVisualizer(!showSpacesVisualizer)}
            title={
              showSpacesVisualizer
                ? 'Masquer les repères d’espaces insécables'
                : 'Révéler les espaces insécables (repère ⍽)'
            }
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              showSpacesVisualizer
                ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 font-semibold border border-amber-300 dark:border-amber-700'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {showSpacesVisualizer ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">Révéler insécables (⍽)</span>
          </button>

          {/* Sélecteur de vue sur écran étroit */}
          <div className="flex lg:hidden items-center p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              onClick={() => setViewMode('original')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                viewMode === 'original'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              Original
            </button>
            <button
              onClick={() => setViewMode('result')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                viewMode === 'result'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              Corrigé
            </button>
          </div>

          {/* Copier le résultat */}
          {(cleanedText || originalText) && (
            <>
              <button
                onClick={handleCopy}
                title="Copier le texte dans le presse-papiers"
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copié !' : 'Copier'}</span>
              </button>

              {onSaveFavorite && (
                <button
                  onClick={() => onSaveFavorite(cleanedText || originalText, 'correction')}
                  title="Enregistrer dans les favoris"
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs font-medium hover:bg-amber-100 transition-colors cursor-pointer"
                >
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                  <span className="hidden sm:inline">Favori</span>
                </button>
              )}
            </>
          )}

          {/* Effacer */}
          {(originalText || cleanedText) && (
            <button
              onClick={() => {
                setOriginalText('');
                setCleanedText('');
              }}
              title="Effacer le texte"
              className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
              aria-label="Effacer le texte"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Bannière d'erreur ou d'invitation à la saisie */}
      {errorMessage && (
        <div className="mx-3 mt-3 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-start justify-between gap-3 text-xs text-amber-900 dark:text-amber-200 animate-in fade-in duration-200">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-medium">{errorMessage}</p>
              {onFallbackLocalClean && (
                <button
                  onClick={onFallbackLocalClean}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 underline hover:no-underline cursor-pointer"
                >
                  <Wand2 className="w-3 h-3" />
                  <span>Appliquer la correction typographique locale</span>
                </button>
              )}
            </div>
          </div>
          {onDismissError && (
            <button
              onClick={onDismissError}
              className="p-1 text-amber-700 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/50 rounded-md transition-colors cursor-pointer"
              aria-label="Fermer l'alerte"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Zone de travail bi-colonne (ou onglet sur mobile) */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800 min-h-0 overflow-hidden">
        {/* Colonne 1 : Texte Original (saisie) */}
        <div
          className={`flex flex-col h-full overflow-hidden ${
            viewMode === 'result' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="px-4 py-2 bg-slate-100/70 dark:bg-slate-900/70 border-b border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between text-xs text-slate-500 font-medium">
            <span className="flex items-center gap-1.5">
              <span>Texte source</span>
              {isArabicSource && (
                <span className="px-1.5 py-0.2 rounded text-[10px] bg-slate-200 dark:bg-slate-800 font-mono text-slate-600 dark:text-slate-300">
                  العربية
                </span>
              )}
            </span>
            <span className="text-[11px] text-slate-400">
              {originalText.length > 0 ? `${originalText.length} caractères` : 'Champ libre'}
            </span>
          </div>

          <div className="flex-1 p-4 relative">
            <textarea
              dir={isArabicSource ? 'rtl' : 'ltr'}
              value={originalText}
              onChange={(e) => {
                setOriginalText(e.target.value);
              }}
              placeholder="Saisissez ou collez votre texte ici…"
              className={`w-full h-full resize-none border-0 bg-transparent text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-0 leading-relaxed placeholder:font-sans placeholder:text-slate-400 placeholder:text-sm selection:bg-indigo-500/20 ${
                isArabicSource ? 'text-right font-sans text-lg' : 'text-left font-serif text-base'
              }`}
              spellCheck="true"
              autoFocus
            />
          </div>
        </div>

        {/* Colonne 2 : Texte Corrigé & Typographié */}
        <div
          className={`flex flex-col h-full overflow-hidden bg-white dark:bg-slate-900 ${
            viewMode === 'original' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="px-4 py-2 bg-slate-100/70 dark:bg-slate-900/70 border-b border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between text-xs text-slate-500 font-medium">
            <span className="flex items-center gap-2">
              <span className="font-semibold text-slate-800 dark:text-slate-200">Texte corrigé</span>
              {cleanedText && (
                <span
                  className={`text-[11px] font-medium ${
                    correctionsCount > 0 || hasDifferences
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {correctionsCount > 0
                    ? `· ${correctionsCount} correction${correctionsCount > 1 ? 's' : ''}`
                    : hasDifferences
                    ? '· Corrigé'
                    : '· Déjà conforme'}
                </span>
              )}
              {isArabicResult && (
                <span className="px-1.5 py-0.2 rounded text-[10px] bg-indigo-100 dark:bg-indigo-950/60 font-mono text-indigo-700 dark:text-indigo-300">
                  العربية
                </span>
              )}
              {showSpacesVisualizer && (
                <span className="text-[11px] text-amber-600 dark:text-amber-400 font-mono">
                  (⍽ = espace insécable)
                </span>
              )}
            </span>
            <div className="flex items-center gap-3">
              {textToSpeak && (
                <SpeechControls
                  speech={speech}
                  textToSpeak={textToSpeak}
                  label="Écouter la lecture"
                />
              )}
              <span className="text-[11px] text-slate-400 font-mono hidden md:inline">
                Règles Imprimerie Nat.
              </span>
            </div>
          </div>

          <div className="flex-1 p-4 overflow-y-auto">
            {isAnalyzing ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
                <div className="relative">
                  <div className="w-12 h-12 rounded-full border-2 border-indigo-200 dark:border-indigo-900 border-t-indigo-600 dark:border-t-indigo-400 animate-spin" />
                  <Sparkles className="w-5 h-5 text-indigo-600 dark:text-indigo-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse" />
                </div>
                <div className="space-y-1 max-w-sm">
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Correction en cours…
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Examen orthographique, grammatical et harmonisation des règles typographiques françaises (majuscules accentuées, ligatures, espaces insécables).
                  </p>
                </div>
              </div>
            ) : cleanedText ? (
              <div
                dir={isArabicResult ? 'rtl' : 'ltr'}
                className={`leading-relaxed whitespace-pre-wrap ${
                  isArabicResult ? 'text-right font-sans text-lg' : 'text-left font-serif text-base'
                } ${
                  showSpacesVisualizer
                    ? 'font-mono text-sm leading-loose tracking-wide text-slate-800 dark:text-slate-200'
                    : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                {showSpacesVisualizer
                  ? cleanedText.split(/([\u00A0\u202F])/).map((chunk, idx) => {
                      if (chunk === '\u00A0' || chunk === '\u202F') {
                        return (
                          <span
                            key={idx}
                            className="bg-amber-200/80 dark:bg-amber-900/80 text-amber-950 dark:text-amber-100 px-0.5 rounded font-mono font-bold text-xs"
                            title="Espace insécable U+00A0"
                          >
                            ⍽
                          </span>
                        );
                      }
                      return chunk;
                    })
                  : cleanedText}
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400 dark:text-slate-600">
                <FileCheck className="w-12 h-12 mb-3 stroke-1 text-slate-300 dark:text-slate-700" />
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                  En attente de texte
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-sm leading-relaxed">
                  Saisissez ou collez votre texte dans le champ de gauche, puis cliquez sur <strong>Corriger</strong> pour afficher le résultat affiné.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
