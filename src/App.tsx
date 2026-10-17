import React, { useState, useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { MetricsBar } from './components/MetricsBar';
import { EditorArea } from './components/EditorArea';
import { CorrectionInspector } from './components/CorrectionInspector';
import { ParagraphStyler } from './components/ParagraphStyler';
import { TypoGuideModal } from './components/TypoGuideModal';
import { ExportModal } from './components/ExportModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { processOrthotypography, TypoCorrectionItem } from './services/orthotypographyEngine';
import { processArabicOrthotypography } from './services/arabicEngine';
import { analyzeAndCorrectText } from './services/apiService';
import { AppLanguage, SAMPLE_TEXT_FR, SAMPLE_TEXT_AR } from './services/i18n';

export default function App() {
  const [activeTab, setActiveTab] = useState<'correction' | 'styler' | 'guide'>('correction');
  const [language, setLanguage] = useState<AppLanguage>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('typograph_lang');
      if (saved === 'ar' || saved === 'fr') return saved;
      // Détection navigateur si arabe
      if (navigator.language.startsWith('ar')) return 'ar';
    }
    return 'fr';
  });

  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return (
        window.matchMedia('(prefers-color-scheme: dark)').matches ||
        document.documentElement.classList.contains('dark')
      );
    }
    return false;
  });

  const [originalText, setOriginalText] = useState<string>(() => {
    return language === 'ar' ? SAMPLE_TEXT_AR : SAMPLE_TEXT_FR;
  });
  const [cleanedText, setCleanedText] = useState<string>('');
  const [corrections, setCorrections] = useState<TypoCorrectionItem[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [summary, setSummary] = useState<string>('');
  const [isAIActive, setIsAIActive] = useState(false);
  const [executionTimeMs, setExecutionTimeMs] = useState<number>(0.2);

  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);

  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Détection dynamique de l'arabe dans le texte
  const isArabicText = /[\u0600-\u06FF]/.test(originalText);
  const isArabic = language === 'ar' || isArabicText;

  // Persistance de la langue et synchronisation de l'attribut dir/lang
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('typograph_lang', language);
      document.documentElement.lang = language;
      document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    }
  }, [language]);

  // Bascule automatique du texte d'exemple lors du changement explicite de langue
  const handleSetLanguage = (newLang: AppLanguage) => {
    setLanguage(newLang);
    if (newLang === 'ar' && (originalText === SAMPLE_TEXT_FR || !originalText.trim())) {
      setOriginalText(SAMPLE_TEXT_AR);
      const res = processArabicOrthotypography(SAMPLE_TEXT_AR);
      setCleanedText(res.cleanedText);
      setCorrections(res.corrections);
      setExecutionTimeMs(res.executionTimeMs);
      setSummary('تم تحميل النص العربي التجريبي بنجاح.');
      setIsAIActive(false);
    } else if (newLang === 'fr' && (originalText === SAMPLE_TEXT_AR || !originalText.trim())) {
      setOriginalText(SAMPLE_TEXT_FR);
      const res = processOrthotypography(SAMPLE_TEXT_FR);
      setCleanedText(res.cleanedText);
      setCorrections(res.corrections);
      setExecutionTimeMs(res.executionTimeMs);
      setSummary('Texte d’exemple français chargé avec succès.');
      setIsAIActive(false);
    }
  };

  // Synchronisation du mode sombre
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Traitement initial du texte
  useEffect(() => {
    if (originalText && !cleanedText) {
      const res = isArabic ? processArabicOrthotypography(originalText) : processOrthotypography(originalText);
      setCleanedText(res.cleanedText);
      setCorrections(res.corrections);
      setExecutionTimeMs(res.executionTimeMs);
      setSummary(
        isArabic
          ? 'تم التدقيق عبر المحرك العربي المحلي الفوري (0ms).'
          : 'Correction typographique initiale appliquée avec succès.'
      );
    }
  }, []);

  // Débounce background pour fluidité optimale (0ms input lag)
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      if (originalText) {
        const res = isArabic
          ? processArabicOrthotypography(originalText)
          : processOrthotypography(originalText);
        setCleanedText(res.cleanedText);
        setCorrections(res.corrections);
        setExecutionTimeMs(res.executionTimeMs);
      }
    }, 80);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [originalText, isArabic]);

  // Raccourci clavier : Ctrl+Entrée ou Cmd+Entrée pour nettoyer immédiatement
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleInstantLocalClean();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [originalText, isArabic]);

  const handleInstantLocalClean = () => {
    const res = isArabic
      ? processArabicOrthotypography(originalText)
      : processOrthotypography(originalText);
    setCleanedText(res.cleanedText);
    setCorrections(res.corrections);
    setExecutionTimeMs(res.executionTimeMs);
    setSummary(
      isArabic
        ? 'تم التدقيق الفوري عبر المحرك العربي المحلي في طرفة عين.'
        : 'Correction locale instantanée appliquée en un éclair.'
    );
    setIsAIActive(false);
  };

  const handleAIDeepAnalyze = async () => {
    if (!originalText.trim()) return;

    // Optimistic UI : applique immédiatement la correction locale en 0ms
    const immediateRes = isArabic
      ? processArabicOrthotypography(originalText)
      : processOrthotypography(originalText);
    setCleanedText(immediateRes.cleanedText);
    setCorrections(immediateRes.corrections);
    setSummary(
      isArabic
        ? 'جاري التحليل الذكي المعمق للنص العربي مع Gemini…'
        : 'Analyse IA approfondie avec Gemini en cours…'
    );

    setIsAnalyzing(true);
    try {
      const res = await analyzeAndCorrectText(originalText, isArabic ? 'ar' : 'fr');
      setCleanedText(res.cleanedText);
      setCorrections(res.corrections);
      setExecutionTimeMs(res.executionTimeMs);
      setSummary(res.summary || (isArabic ? 'اكتمل التحليل المعمق بنجاح.' : 'Analyse approfondie terminée.'));
      setIsAIActive(res.isAI);
    } catch (err) {
      console.error(err);
      handleInstantLocalClean();
    } finally {
      setIsAnalyzing(false);
    }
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

  const handleLoadSample = () => {
    const sample = isArabic ? SAMPLE_TEXT_AR : SAMPLE_TEXT_FR;
    setOriginalText(sample);
    const res = isArabic ? processArabicOrthotypography(sample) : processOrthotypography(sample);
    setCleanedText(res.cleanedText);
    setCorrections(res.corrections);
    setExecutionTimeMs(res.executionTimeMs);
    setSummary(
      isArabic
        ? 'تم تحميل النص التجريبي مع أخطاء إملائية وترقيمية شائعة.'
        : 'Texte d’exemple chargé avec irrégularités typographiques courantes.'
    );
    setIsAIActive(false);
  };

  const correctionsCount = {
    orthotypography: corrections.filter((c) => c.category === 'orthotypographie').length,
    spelling: corrections.filter((c) => c.category === 'orthographe').length,
    grammar: corrections.filter((c) => c.category === 'grammaire' || (c.category as string) === 'syntaxe').length,
    style: corrections.filter((c) => c.category === 'style').length,
  };

  return (
    <div
      className={`flex flex-col h-[100dvh] w-full overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 ${
        isArabic ? 'font-sans' : ''
      }`}
      dir={language === 'ar' ? 'rtl' : 'ltr'}
    >
      {/* 1. Top Bar Contract */}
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
        language={language}
        setLanguage={handleSetLanguage}
      />

      {/* 2. Main Workspace Body */}
      <main className="flex-1 flex flex-col min-h-0 overflow-hidden relative">
        {activeTab === 'correction' ? (
          <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
            {/* Zone éditeur (split ou onglets) */}
            <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
              <EditorArea
                originalText={originalText}
                setOriginalText={setOriginalText}
                cleanedText={cleanedText}
                setCleanedText={setCleanedText}
                onInstantLocalClean={handleInstantLocalClean}
                onAIDeepAnalyze={handleAIDeepAnalyze}
                isAnalyzing={isAnalyzing}
                onLoadSample={handleLoadSample}
                language={language}
                isArabic={isArabic}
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
                language={language}
                isArabic={isArabic}
              />
            </div>
          </div>
        ) : (
          /* Atelier de stylisation de paragraphes */
          <ParagraphStyler
            currentText={cleanedText || originalText}
            language={language}
            isArabic={isArabic}
          />
        )}
      </main>

      {/* 3. Metrics and Statistics Bar */}
      <MetricsBar
        text={cleanedText || originalText}
        correctionsCount={correctionsCount}
        isAIActive={isAIActive}
        executionTimeMs={executionTimeMs}
        language={language}
        isArabic={isArabic}
      />

      {/* 4. Modals & Indicators */}
      <TypoGuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
        language={language}
      />
      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        text={cleanedText || originalText}
        language={language}
        isArabic={isArabic}
      />
      <OfflineIndicator />
    </div>
  );
}
