import React, { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { MetricsBar } from './components/MetricsBar';
import { EditorArea } from './components/EditorArea';
import { CorrectionInspector } from './components/CorrectionInspector';
import { ParagraphStyler, StylerMetricsState } from './components/ParagraphStyler';
import { TypoGuideModal } from './components/TypoGuideModal';
import { ExportModal } from './components/ExportModal';
import { FavoritesModal } from './components/FavoritesModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { TypoCorrectionItem } from './services/orthotypographyEngine';
import { analyzeAndCorrectText, executeLocalTypographyClean } from './services/apiService';
import { useWebSpeech } from './hooks/useWebSpeech';

export default function App() {
  const speech = useWebSpeech();
  const [activeTab, setActiveTab] = useState<'correction' | 'styler' | 'guide'>('correction');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return (
        window.matchMedia('(prefers-color-scheme: dark)').matches ||
        document.documentElement.classList.contains('dark')
      );
    }
    return false;
  });

  const [originalText, setOriginalText] = useState<string>('');
  const [cleanedText, setCleanedText] = useState<string>('');
  const [corrections, setCorrections] = useState<TypoCorrectionItem[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [summary, setSummary] = useState<string>('');
  const [isAIActive, setIsAIActive] = useState(false);
  const [executionTimeMs, setExecutionTimeMs] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Métriques en temps réel de l'Atelier de Stylisation de Paragraphes
  const [stylerMetrics, setStylerMetrics] = useState<StylerMetricsState>({
    activeText: '',
    adjustmentsCount: 0,
    executionTimeMs: null,
    isAI: false,
  });

  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isFavoritesOpen, setIsFavoritesOpen] = useState(false);
  const [textToSave, setTextToSave] = useState<string>('');
  const [favoriteCategoryToSave, setFavoriteCategoryToSave] = useState<'correction' | 'style'>('correction');

  // Sync dark mode class
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Main correction action triggered on "Corriger" click or keyboard shortcut
  const handleCorrect = async () => {
    const trimmed = originalText.trim();
    if (!trimmed) {
      setErrorMessage('Veuillez saisir ou coller un texte à corriger.');
      setExecutionTimeMs(null);
      return;
    }

    setErrorMessage(null);
    setIsAnalyzing(true);

    try {
      const res = await analyzeAndCorrectText(trimmed);
      setCleanedText(res.cleanedText);
      setCorrections(res.corrections);
      setExecutionTimeMs(res.executionTimeMs);
      setSummary(res.summary || 'Correction appliquée avec succès.');
      setIsAIActive(res.isAI);
    } catch (err: any) {
      console.error('Erreur lors de la correction:', err);
      const msg = err?.message || 'Une erreur est survenue lors de la correction du texte.';
      setErrorMessage(msg);
      setExecutionTimeMs(null);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Keyboard shortcut: Ctrl+Enter or Cmd+Enter to run correction
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && activeTab === 'correction') {
        e.preventDefault();
        if (!isAnalyzing) {
          handleCorrect();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [originalText, isAnalyzing, activeTab]);

  // Fallback direct en mode local si l'utilisateur le choisit
  const handleFallbackLocalClean = () => {
    if (!originalText.trim()) {
      setErrorMessage('Veuillez saisir ou coller un texte à corriger.');
      return;
    }
    const res = executeLocalTypographyClean(originalText);
    setCleanedText(res.cleanedText);
    setCorrections(res.corrections);
    setExecutionTimeMs(res.executionTimeMs);
    setSummary('Correction orthotypographique locale appliquée avec succès.');
    setIsAIActive(false);
    setErrorMessage(null);
  };

  const handleApplyCorrection = (id: string) => {
    const corr = corrections.find((c) => c.id === id);
    if (!corr) return;

    if (corr.original && originalText.includes(corr.original)) {
      const updatedOriginal = originalText.replace(corr.original, corr.replacement);
      setOriginalText(updatedOriginal);
    }

    setCorrections((prev) => prev.filter((c) => c.id !== id));
  };

  const handleDismissCorrection = (id: string) => {
    setCorrections((prev) => prev.filter((c) => c.id !== id));
  };

  const handleApplyAll = () => {
    if (cleanedText) {
      setOriginalText(cleanedText);
      setCorrections([]);
    }
  };

  const handleTextChange = (text: string) => {
    setOriginalText(text);
    if (!text.trim() && !cleanedText.trim()) {
      setCorrections([]);
      setExecutionTimeMs(null);
      setIsAIActive(false);
      setSummary('');
    }
    if (errorMessage) {
      setErrorMessage(null);
    }
  };

  const handleCleanedTextChange = (text: string) => {
    setCleanedText(text);
    if (!text.trim()) {
      setCorrections([]);
      setExecutionTimeMs(null);
      setIsAIActive(false);
      setSummary('');
    }
  };

  const handleStylerMetricsChange = useCallback((metrics: StylerMetricsState) => {
    setStylerMetrics(metrics);
  }, []);

  const handleSaveFavoriteRequest = (text: string, category: 'correction' | 'style') => {
    setTextToSave(text);
    setFavoriteCategoryToSave(category);
    setIsFavoritesOpen(true);
  };

  const handleSelectFavorite = (content: string, category: 'correction' | 'style') => {
    if (category === 'correction') {
      setActiveTab('correction');
      setOriginalText(content);
      const res = executeLocalTypographyClean(content);
      setCleanedText(res.cleanedText);
      setCorrections(res.corrections);
    } else {
      setActiveTab('styler');
    }
  };

  const correctionsCount =
    activeTab === 'styler'
      ? {
          orthotypography: 0,
          spelling: 0,
          grammar: 0,
          style: stylerMetrics.adjustmentsCount,
        }
      : {
          orthotypography: corrections.filter((c) => c.category === 'orthotypographie').length,
          spelling: corrections.filter((c) => c.category === 'orthographe').length,
          grammar: corrections.filter(
            (c) => c.category === 'grammaire' || (c.category as string) === 'syntaxe'
          ).length,
          style: corrections.filter((c) => c.category === 'style').length,
        };

  const activeTextForMetrics =
    activeTab === 'styler' ? stylerMetrics.activeText : cleanedText || originalText;

  const activeExecutionTime =
    activeTab === 'styler' ? stylerMetrics.executionTimeMs : executionTimeMs;

  const activeIsAI = activeTab === 'styler' ? stylerMetrics.isAI : isAIActive;

  return (
    <div className="flex flex-col h-[100dvh] w-full overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* 1. Barre de navigation supérieure */}
      <Header
        activeTab={activeTab}
        setActiveTab={(tab) => {
          if (tab === 'guide') {
            setIsGuideOpen(true);
          } else {
            setActiveTab(tab);
          }
        }}
        isDarkMode={isDarkMode}
        toggleDarkMode={() => setIsDarkMode(!isDarkMode)}
        onOpenExport={() => setIsExportOpen(true)}
        onOpenFavorites={() => setIsFavoritesOpen(true)}
      />

      {/* 2. Espace de travail principal */}
      <main className="flex-1 flex flex-col min-h-0 overflow-hidden relative">
        {activeTab === 'correction' ? (
          <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
            {/* Zone éditeur (split ou onglets mobile) */}
            <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
              <EditorArea
                originalText={originalText}
                setOriginalText={handleTextChange}
                cleanedText={cleanedText}
                setCleanedText={handleCleanedTextChange}
                onCorrect={handleCorrect}
                onApplyAll={handleApplyAll}
                correctionsCount={corrections.length}
                isAnalyzing={isAnalyzing}
                errorMessage={errorMessage}
                onDismissError={() => setErrorMessage(null)}
                onFallbackLocalClean={handleFallbackLocalClean}
                speech={speech}
                onSaveFavorite={handleSaveFavoriteRequest}
              />
            </div>

            {/* Inspecteur latéral des corrections détectées (Desktop & Tablette) */}
            <div className="hidden md:flex w-80 lg:w-96 flex-col min-h-0 shrink-0">
              <CorrectionInspector
                corrections={corrections}
                onApplyCorrection={handleApplyCorrection}
                onDismissCorrection={handleDismissCorrection}
                onApplyAll={handleApplyAll}
                summary={summary}
                isAI={isAIActive}
              />
            </div>
          </div>
        ) : (
          /* Atelier de stylisation de paragraphes */
          <ParagraphStyler
            speech={speech}
            onSaveFavorite={handleSaveFavoriteRequest}
            onMetricsChange={handleStylerMetricsChange}
          />
        )}
      </main>

      {/* 3. Barre de métriques et statistiques avec graphiques D3 */}
      <MetricsBar
        text={activeTextForMetrics}
        correctionsCount={correctionsCount}
        isAIActive={activeIsAI}
        executionTimeMs={activeExecutionTime}
      />

      {/* 4. Modales & Indicateurs */}
      <TypoGuideModal isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        text={activeTextForMetrics}
      />
      <FavoritesModal
        isOpen={isFavoritesOpen}
        onClose={() => setIsFavoritesOpen(false)}
        onSelectFavorite={handleSelectFavorite}
        currentTextToSave={textToSave}
        defaultCategory={favoriteCategoryToSave}
      />
      <OfflineIndicator />
    </div>
  );
}
