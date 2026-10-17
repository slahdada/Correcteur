import React, { useState } from 'react';
import { calculateFrenchTextMetrics } from '../services/orthotypographyEngine';
import { CorrectionsDonutChart } from './CorrectionsDonutChart';
import { PieChart, ChevronUp } from 'lucide-react';

interface MetricsBarProps {
  text: string;
  correctionsCount: {
    orthotypography: number;
    spelling: number;
    grammar: number;
    style: number;
  };
  isAIActive?: boolean;
  executionTimeMs?: number | null;
}

export const MetricsBar: React.FC<MetricsBarProps> = ({
  text,
  correctionsCount,
  isAIActive,
  executionTimeMs,
}) => {
  const [showChart, setShowChart] = useState(false);
  const metrics = calculateFrenchTextMetrics(text);
  const totalFixes =
    correctionsCount.orthotypography +
    correctionsCount.spelling +
    correctionsCount.grammar +
    correctionsCount.style;

  return (
    <div className="relative w-full border-t border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm px-4 py-2.5 transition-colors">
      {/* Popover du graphique D3 Donut Chart */}
      {showChart && (
        <div className="absolute bottom-full left-4 mb-2.5 z-50 animate-in fade-in slide-in-from-bottom-2">
          <div className="p-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 dark:border-slate-800">
              <span className="font-semibold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                <PieChart className="w-3.5 h-3.5 text-indigo-500" />
                <span>Répartition des corrections (D3)</span>
              </span>
              <button
                onClick={() => setShowChart(false)}
                className="text-[11px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                Fermer
              </button>
            </div>
            <CorrectionsDonutChart correctionsCount={correctionsCount} />
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-y-2 gap-x-4 text-xs text-slate-600 dark:text-slate-400">
        {/* Metriques de texte brutes */}
        <div className="flex items-center gap-2 flex-wrap">
          <span>
            <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100 font-semibold">{metrics.wordCount}</strong> mots
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
          <span>
            <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100 font-semibold">{metrics.charCountWithSpaces}</strong> signes
            <span className="text-[11px] text-slate-400 dark:text-slate-500 ml-1">({metrics.charCountNoSpaces} sans esp.)</span>
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
          <span>
            <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100 font-semibold">{metrics.sentenceCount}</strong> phrase{metrics.sentenceCount > 1 ? 's' : ''}
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
          <span>
            ~<strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100 font-semibold">{metrics.readingTimeMinutes}</strong> min de lecture
          </span>
        </div>

        {/* Lisibilité & Corrections détectées */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">Lisibilité :</span>
            <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">{metrics.readabilityScore}/100</span>
            <span className="text-slate-500">({metrics.readabilityGrade})</span>
          </div>

          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700 hidden sm:inline">·</span>

          {/* Bouton pour afficher le graphique D3 Donut Chart */}
          <button
            onClick={() => setShowChart(!showChart)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-colors cursor-pointer text-xs font-medium ${
              showChart
                ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
            title="Afficher le graphique D3 de répartition"
          >
            <PieChart className="w-3.5 h-3.5 text-indigo-500" />
            <span>Ajustements :</span>
            <span className="font-mono tabular-nums font-semibold text-indigo-600 dark:text-indigo-400">
              {totalFixes}
            </span>
            <ChevronUp className={`w-3 h-3 transition-transform ${showChart ? 'rotate-180' : ''}`} />
          </button>

          {typeof executionTimeMs === 'number' && executionTimeMs > 0 && (
            <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-0.5">
              <span>⚡</span>
              <span>{executionTimeMs < 1000 ? `${executionTimeMs} ms` : `${(executionTimeMs / 1000).toFixed(2)} s`}</span>
            </span>
          )}

          {isAIActive && (
            <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">
              · IA active
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
