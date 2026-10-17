import React, { useState } from 'react';
import { Check, X, CheckCheck, BookOpen, Filter } from 'lucide-react';
import { TypoCorrectionItem } from '../services/orthotypographyEngine';
import { AppLanguage, TRANSLATIONS } from '../services/i18n';

interface CorrectionInspectorProps {
  corrections: TypoCorrectionItem[];
  onApplyCorrection: (id: string) => void;
  onDismissCorrection: (id: string) => void;
  onApplyAll: () => void;
  summary?: string;
  isAI?: boolean;
  language?: AppLanguage;
  isArabic?: boolean;
}

export const CorrectionInspector: React.FC<CorrectionInspectorProps> = ({
  corrections,
  onApplyCorrection,
  onDismissCorrection,
  onApplyAll,
  summary,
  isAI,
  language = 'fr',
  isArabic = false,
}) => {
  const [filter, setFilter] = useState<'all' | 'orthotypographie' | 'orthographe' | 'grammaire' | 'style'>('all');
  const t = TRANSLATIONS[language];

  const filteredCorrections = corrections.filter((item) => {
    if (filter === 'all') return true;
    return item.category === filter;
  });

  const categoryLabels: Record<string, string> = isArabic
    ? {
        orthotypographie: 'الترقيم والطباعة',
        orthographe: 'الإملاء',
        grammaire: 'النحو والقواعد',
        style: 'الأسلوب',
      }
    : {
        orthotypographie: 'Typographie',
        orthographe: 'Orthographe',
        grammaire: 'Grammaire',
        style: 'Style',
      };

  return (
    <div
      className="flex flex-col h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 transition-colors"
      dir={isArabic ? 'rtl' : 'ltr'}
    >
      {/* En-tête de l'inspecteur */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t.detectedImprovements}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {corrections.length === 0
                ? isArabic ? 'نص سليم · لا توجد أخطاء مكتشفة' : 'Texte exemplaire · Aucune irrégularité'
                : isArabic
                ? `${corrections.length} تصويب واقتراح تحسين`
                : `${corrections.length} proposition${corrections.length > 1 ? 's' : ''} d’optimisation`}
            </p>
          </div>

          {corrections.length > 0 && (
            <button
              onClick={onApplyAll}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium shadow-sm transition-all cursor-pointer whitespace-nowrap active:scale-95"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>{t.applyAll}</span>
            </button>
          )}
        </div>

        {/* Synthèse IA si disponible */}
        {summary && (
          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 text-xs text-slate-700 dark:text-slate-300">
            <span className="font-semibold text-indigo-600 dark:text-indigo-400 block mb-0.5">
              {isAI
                ? isArabic ? 'ملخص مراجعة الذكاء الاصطناعي (Gemini)' : 'Synthèse de révision IA'
                : isArabic ? 'تقرير محرك التدقيق العربي' : 'Rapport du moteur typographique'}
            </span>
            <p className="leading-relaxed">{summary}</p>
          </div>
        )}

        {/* Filtres interactifs par catégorie */}
        {corrections.length > 0 && (
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
            <button
              onClick={() => setFilter('all')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                filter === 'all'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {isArabic ? 'الكل' : 'Toutes'} ({corrections.length})
            </button>
            <button
              onClick={() => setFilter('orthotypographie')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                filter === 'orthotypographie'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {isArabic ? 'ترقيم' : 'Typo'} ({corrections.filter((c) => c.category === 'orthotypographie').length})
            </button>
            <button
              onClick={() => setFilter('orthographe')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                filter === 'orthographe'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {isArabic ? 'إملاء' : 'Orthographe'} ({corrections.filter((c) => c.category === 'orthographe').length})
            </button>
            <button
              onClick={() => setFilter('grammaire')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                filter === 'grammaire'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {isArabic ? 'نحو' : 'Grammaire'} ({corrections.filter((c) => c.category === 'grammaire').length})
            </button>
            <button
              onClick={() => setFilter('style')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                filter === 'style'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {isArabic ? 'أسلوب' : 'Style'} ({corrections.filter((c) => c.category === 'style').length})
            </button>
          </div>
        )}
      </div>

      {/* Liste déroulante des fiches de corrections */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {filteredCorrections.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400 dark:text-slate-600">
            <BookOpen className="w-10 h-10 mb-2 stroke-1" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {isArabic ? 'لا توجد ملاحظات في هذا التصنيف' : 'Aucune erreur dans cette catégorie'}
            </p>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-xs">
              {isArabic
                ? 'النص المعروض سليم ومتوافق مع الضوابط المحددة.'
                : 'Votre texte respecte scrupuleusement les règles typographiques et grammaticales françaises.'}
            </p>
          </div>
        ) : (
          filteredCorrections.map((corr) => (
            <div
              key={corr.id}
              className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:border-indigo-300 dark:hover:border-indigo-600/50 transition-colors space-y-2.5"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {corr.title}
                </span>
                <span className="text-[11px] text-slate-400">
                  {categoryLabels[corr.category] || corr.category}
                </span>
              </div>

              {/* Comparaison Avant -> Après */}
              <div className="flex items-center gap-2 p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 text-xs font-mono" dir="ltr">
                <span className="line-through text-rose-500 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-1.5 py-0.5 rounded">
                  {corr.original || '—'}
                </span>
                <span className="text-slate-400">→</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-semibold bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.5 rounded">
                  {corr.replacement.replace(/\u00A0/g, '⍽').replace(/\u202F/g, '⍽')}
                </span>
              </div>

              {/* Explication didactique */}
              <p className={`text-xs text-slate-600 dark:text-slate-300 leading-relaxed ${isArabic ? 'font-sans' : ''}`}>
                {corr.explanation}
              </p>

              {/* Citation de référence */}
              {corr.ruleCitation && (
                <p className={`text-[11px] text-slate-400 dark:text-slate-500 italic border-indigo-400 dark:border-indigo-600 ${isArabic ? 'border-r-2 pr-2' : 'border-l-2 pl-2'}`}>
                  {corr.ruleCitation}
                </p>
              )}

              {/* Actions par carte */}
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  onClick={() => onDismissCorrection(corr.id)}
                  title={t.dismiss}
                  className="px-2.5 py-1 rounded-md text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {t.dismiss}
                </button>
                <button
                  onClick={() => onApplyCorrection(corr.id)}
                  title={t.apply}
                  className="flex items-center gap-1 px-3 py-1 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium shadow-sm transition-colors cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{t.apply}</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
