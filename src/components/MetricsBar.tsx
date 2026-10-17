import React from 'react';
import { calculateFrenchTextMetrics } from '../services/orthotypographyEngine';
import { calculateArabicMetrics } from '../services/arabicEngine';
import { AppLanguage, TRANSLATIONS } from '../services/i18n';

interface MetricsBarProps {
  text: string;
  correctionsCount: {
    orthotypography: number;
    spelling: number;
    grammar: number;
    style: number;
  };
  isAIActive?: boolean;
  executionTimeMs?: number;
  language?: AppLanguage;
  isArabic?: boolean;
}

export const MetricsBar: React.FC<MetricsBarProps> = ({
  text,
  correctionsCount,
  isAIActive,
  executionTimeMs,
  language = 'fr',
  isArabic = false,
}) => {
  const metrics = isArabic ? calculateArabicMetrics(text) : calculateFrenchTextMetrics(text);
  const t = TRANSLATIONS[language];
  const totalFixes =
    correctionsCount.orthotypography +
    correctionsCount.spelling +
    correctionsCount.grammar +
    correctionsCount.style;

  return (
    <div
      className="w-full border-t border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/60 backdrop-blur-sm px-4 py-2.5 transition-colors"
      dir={isArabic ? 'rtl' : 'ltr'}
    >
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-y-2 gap-x-4 text-xs text-slate-600 dark:text-slate-400">
        {/* Metriques de texte brutes */}
        <div className="flex items-center gap-2 flex-wrap">
          <span>
            <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100 font-semibold">{metrics.wordCount}</strong> {t.words}
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
          <span>
            <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100 font-semibold">{metrics.charCountWithSpaces}</strong> {t.characters}
            <span className="text-[11px] text-slate-400 dark:text-slate-500 mx-1">({metrics.charCountNoSpaces} {t.withoutSpaces})</span>
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
          <span>
            <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100 font-semibold">{metrics.sentenceCount}</strong> {t.sentences}
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
          <span>
            ~<strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100 font-semibold">{metrics.readingTimeMinutes}</strong> {t.readingTime}
          </span>
        </div>

        {/* Lisibilité & Corrections détectées */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">{t.readability} :</span>
            <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">{metrics.readabilityScore}/100</span>
            <span className="text-slate-500">({metrics.readabilityGrade})</span>
          </div>

          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700 hidden sm:inline">·</span>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">{t.adjustments} :</span>
            <span className="font-mono tabular-nums font-semibold text-indigo-600 dark:text-indigo-400">
              {totalFixes}
            </span>
            <span className="text-[11px] text-slate-400">
              ({correctionsCount.orthotypography} {isArabic ? 'ترقيم' : 'typo'} · {correctionsCount.spelling + correctionsCount.grammar} {isArabic ? 'لغة' : 'langue'})
            </span>
          </div>

          {executionTimeMs !== undefined && executionTimeMs > 0 && (
            <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-0.5">
              <span>⚡</span>
              <span>{executionTimeMs < 1000 ? `${executionTimeMs} ms` : `${(executionTimeMs / 1000).toFixed(2)} s`}</span>
            </span>
          )}

          {isAIActive && (
            <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">
              · {isArabic ? 'الذكاء الاصطناعي نشط' : 'IA active'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
