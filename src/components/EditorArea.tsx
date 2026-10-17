import React, { useState } from 'react';
import {
  Sparkles,
  Zap,
  RotateCcw,
  Copy,
  Eye,
  EyeOff,
  Check,
  FileText,
  SplitSquareVertical,
  Maximize2,
  Trash2,
} from 'lucide-react';
import { useWebSpeech } from '../hooks/useWebSpeech';
import { SpeechControls } from './SpeechControls';
import { AppLanguage, TRANSLATIONS } from '../services/i18n';

interface EditorAreaProps {
  originalText: string;
  setOriginalText: (text: string) => void;
  cleanedText: string;
  setCleanedText: (text: string) => void;
  onInstantLocalClean: () => void;
  onAIDeepAnalyze: () => void;
  isAnalyzing: boolean;
  onLoadSample: () => void;
  language: AppLanguage;
  isArabic: boolean;
}

export const EditorArea: React.FC<EditorAreaProps> = ({
  originalText,
  setOriginalText,
  cleanedText,
  setCleanedText,
  onInstantLocalClean,
  onAIDeepAnalyze,
  isAnalyzing,
  onLoadSample,
  language,
  isArabic,
}) => {
  const [showSpacesVisualizer, setShowSpacesVisualizer] = useState(false);
  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState<'split' | 'original' | 'result'>('split');
  const speech = useWebSpeech();
  const t = TRANSLATIONS[language];

  const handleCopy = async () => {
    const textToCopy = cleanedText || originalText;
    if (!textToCopy) return;
    await navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Rendu visuel des espaces insécables : remplace U+00A0 et U+202F par un repère typographique visible
  const renderVisualizedText = (text: string) => {
    if (!showSpacesVisualizer) return text;
    return text.replace(/[\u00A0\u202F]/g, '⍽');
  };

  const arabicPlaceholder = `اكتب أو الصق نصك العربي هنا…

أمثلة على الضوابط المدققة تلقائياً :
• علامات الترقيم العربية الفصيحة (الفاصلة «،»، علامة الاستفهام «؟»، علامتا التنصيص «...»، النقطتان «:»)
• التمييز الدقيق بين همزة الوصل وهمزة القطع (إلى، إن، أن، إذا، أصبح، إنجاز...)
• التاء المربوطة والهاء المتطرفة (مدرسة، مدينة، حياة...)
• الألف المقصورة والياء (على، حتى، إلى، لدى...)
• تنوين النصب بالألف (شكراً، عفواً، مرحباً، خيراً...)
• تصحيح الأخطاء الشائعة (هذا، هذه، هؤلاء، ذلك، لكن، إن شاء الله...)`;

  const frenchPlaceholder = `Saisissez ou collez votre texte ici…

Exemple de points corrigés :
• Espaces insécables devant la ponctuation double (: ; ? ! % €)
• Remplacement des guillemets dactylographiques "..." par les vrais guillemets français « ... »
• Majuscules accentuées (A bientôt -> À bientôt, Ca va -> Ça va)
• Points de suspension typographiques (…) au lieu de (...)
• Ligatures obligatoires (coeur -> cœur, oeil -> œil, ex aequo -> ex æquo)
• Tirets cadratins d'incise (—) et apostrophes courbées (’)`;

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 bg-slate-50 dark:bg-slate-950 transition-colors">
      {/* Barre d'outils supérieure de l'éditeur */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 p-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
        dir={isArabic ? 'rtl' : 'ltr'}
      >
        {/* Actions principales de correction */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={onInstantLocalClean}
            title={isArabic ? "تدقيق فوري في 0 ملي ثانية (Ctrl+Enter)" : "Correction instantanée en 0ms (Raccourci : Ctrl+Entrée ou Cmd+Entrée)"}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-slate-100 active:scale-95 transition-all cursor-pointer shadow-xs"
          >
            <Zap className="w-3.5 h-3.5 text-amber-400 dark:text-amber-500 fill-current" />
            <span>{t.instantClean}</span>
            <kbd className="hidden sm:inline-block px-1 py-0.2 rounded bg-white/20 dark:bg-black/10 text-[10px] font-mono">⌘↵</kbd>
          </button>

          <button
            onClick={onAIDeepAnalyze}
            disabled={isAnalyzing}
            title={isArabic ? "تدقيق ذكي عبر نموذج Gemini فائق السرعة" : "Analyse sémantique Gemini accélérée (Low Latency)"}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-400 text-white text-xs font-semibold active:scale-95 transition-all cursor-pointer shadow-xs"
          >
            <Sparkles className={`w-3.5 h-3.5 ${isAnalyzing ? 'animate-spin' : ''}`} />
            <span>{isAnalyzing ? (isArabic ? 'جاري التحليل…' : 'Analyse Gemini…') : t.aiAnalyze}</span>
          </button>

          <button
            onClick={onLoadSample}
            title={isArabic ? "تحميل نص عربي تجريبي يتضمن أخطاء شائعة" : "Charger un exemple de texte avec erreurs typographiques typiques"}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-95 transition-all cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-slate-500" />
            <span>{t.sampleTextBtn}</span>
          </button>
        </div>

        {/* Utilitaires : Révélateur d'espaces, Vue, Copier, Effacer */}
        <div className="flex items-center gap-1.5">
          {/* Bascule Révélateur d'espaces insécables */}
          <button
            onClick={() => setShowSpacesVisualizer(!showSpacesVisualizer)}
            title={showSpacesVisualizer ? 'Masquer les repères d’espaces insécables' : 'Révéler les espaces insécables (repère ⍽)'}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              showSpacesVisualizer
                ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 font-semibold border border-amber-300 dark:border-amber-700'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {showSpacesVisualizer ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{t.revealSpaces}</span>
          </button>

          {/* Sélecteur de vue sur petit écran */}
          <div className="flex lg:hidden items-center p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              onClick={() => setViewMode('original')}
              className={`px-2 py-1 text-xs font-medium rounded-md transition-colors ${
                viewMode === 'original'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500'
              }`}
            >
              {isArabic ? 'الأصلي' : 'Original'}
            </button>
            <button
              onClick={() => setViewMode('result')}
              className={`px-2 py-1 text-xs font-medium rounded-md transition-colors ${
                viewMode === 'result'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500'
              }`}
            >
              {isArabic ? 'المصوب' : 'Corrigé'}
            </button>
          </div>

          {/* Copier le résultat */}
          <button
            onClick={handleCopy}
            title={isArabic ? "نسخ النص إلى الحافظة" : "Copier le texte corrigé dans le presse-papiers"}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? t.copied : t.copy}</span>
          </button>

          {/* Effacer */}
          {originalText && (
            <button
              onClick={() => {
                setOriginalText('');
                setCleanedText('');
              }}
              title={t.clear}
              className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
              aria-label={t.clear}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Zone de travail bi-colonne (ou onglet sur mobile) */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800 min-h-0 overflow-hidden">
        {/* Colonne 1 : Texte Original */}
        <div
          className={`flex flex-col h-full overflow-hidden ${
            viewMode === 'result' ? 'hidden lg:flex' : 'flex'
          }`}
          dir={isArabic ? 'rtl' : 'ltr'}
        >
          <div className="px-4 py-2 bg-slate-100/70 dark:bg-slate-900/70 border-b border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>{t.originalText}</span>
            <span className="text-[11px] text-slate-400">{isArabic ? 'قابل للتعديل المباشر' : 'Éditable directement'}</span>
          </div>

          <div className="flex-1 p-4 relative">
            <textarea
              value={originalText}
              onChange={(e) => {
                setOriginalText(e.target.value);
              }}
              dir={isArabic ? 'rtl' : 'ltr'}
              placeholder={isArabic ? arabicPlaceholder : frenchPlaceholder}
              className={`w-full h-full resize-none border-0 bg-transparent text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-0 text-base leading-relaxed placeholder:text-slate-400 placeholder:text-sm selection:bg-indigo-500/20 ${
                isArabic ? 'font-amiri text-lg' : 'font-serif'
              }`}
              spellCheck="true"
            />
          </div>
        </div>

        {/* Colonne 2 : Texte Corrigé & Typographié */}
        <div
          className={`flex flex-col h-full overflow-hidden bg-white dark:bg-slate-900 ${
            viewMode === 'original' ? 'hidden lg:flex' : 'flex'
          }`}
          dir={isArabic ? 'rtl' : 'ltr'}
        >
          <div className="px-4 py-2 bg-slate-100/70 dark:bg-slate-900/70 border-b border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between text-xs text-slate-500 font-medium">
            <span className="flex items-center gap-1.5">
              <span className="font-semibold text-slate-800 dark:text-slate-200">{t.cleanedText}</span>
              {showSpacesVisualizer && (
                <span className="text-[11px] text-amber-600 dark:text-amber-400 font-mono">
                  (⍽ = {isArabic ? 'مسافة غير قابلة للكسر' : 'espace insécable'})
                </span>
              )}
            </span>
            <div className="flex items-center gap-3">
              <SpeechControls speech={speech} textToSpeak={cleanedText || originalText} label={t.listen} />
              <span className="text-[11px] text-slate-400 font-mono hidden md:inline">
                {isArabic ? 'مجمع اللغة العربية' : 'Règles Imprimerie Nat.'}
              </span>
            </div>
          </div>

          <div className="flex-1 p-4 overflow-y-auto" dir={isArabic ? 'rtl' : 'ltr'}>
            {cleanedText ? (
              <div
                className={`text-base leading-relaxed whitespace-pre-wrap ${
                  isArabic ? 'font-amiri text-lg' : 'font-serif'
                } ${
                  showSpacesVisualizer
                    ? 'font-mono text-sm leading-loose tracking-wide text-slate-800 dark:text-slate-200'
                    : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                {showSpacesVisualizer ? (
                  cleanedText.split(/([\u00A0\u202F])/).map((chunk, idx) => {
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
                ) : (
                  cleanedText
                )}
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400 dark:text-slate-600">
                <FileText className="w-12 h-12 mb-3 stroke-1 text-slate-300 dark:text-slate-700" />
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">{isArabic ? 'في انتظار إدخال النص' : 'En attente de texte'}</p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-sm">
                  {t.emptyCleanPrompt}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
