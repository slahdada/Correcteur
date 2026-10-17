import React from 'react';
import { Sun, Moon, BookOpen, Share2, Sparkles, Feather, Globe } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { AppLanguage, TRANSLATIONS } from '../services/i18n';

interface HeaderProps {
  activeTab: 'correction' | 'styler' | 'guide';
  setActiveTab: (tab: 'correction' | 'styler' | 'guide') => void;
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  onOpenExport: () => void;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  isDarkMode,
  toggleDarkMode,
  onOpenExport,
  language,
  setLanguage,
}) => {
  const t = TRANSLATIONS[language];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md transition-colors" dir={language === 'ar' ? 'rtl' : 'ltr'}>
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 md:gap-8 px-4 sm:px-6 h-14">
        {/* Zone 1: Brand Wordmark (Single element) */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-600 to-indigo-800 flex items-center justify-center text-white shadow-xs">
            <span className="font-serif font-bold text-xs tracking-tighter">{language === 'ar' ? '«ض»' : '«¶»'}</span>
          </div>
          <button
            onClick={() => setActiveTab('correction')}
            className="text-left cursor-pointer group"
          >
            <span className="font-serif text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap block">
              {t.appName}
            </span>
          </button>
        </div>

        {/* Zone 2: Navigation Tabs (Single line, whitespace-nowrap) */}
        <nav className="flex items-center gap-1 sm:gap-2">
          <button
            onClick={() => setActiveTab('correction')}
            className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'correction'
                ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <Feather className="w-3.5 h-3.5" />
              <span>{t.correctionTab}</span>
            </span>
          </button>

          <button
            onClick={() => setActiveTab('styler')}
            className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'styler'
                ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
              <span>{t.stylerTab}</span>
            </span>
          </button>

          <button
            onClick={() => setActiveTab('guide')}
            className={`hidden md:flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'guide'
                ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>{t.guideTab}</span>
          </button>
        </nav>

        {/* Zone 3: Primary Action & Essential Utilities */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Language Switcher (FR / AR) */}
          <button
            onClick={() => setLanguage(language === 'fr' ? 'ar' : 'fr')}
            title={language === 'fr' ? 'التحويل إلى اللغة العربية' : 'Passer au français'}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800/60 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Globe className="w-3.5 h-3.5 text-indigo-500" />
            <span>{language === 'fr' ? 'العربية' : 'Français'}</span>
          </button>

          {/* PWA Install Button */}
          <PWAInstallButton />

          {/* Export / Share */}
          <button
            onClick={onOpenExport}
            title={t.export}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/80 transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t.export}</span>
          </button>

          {/* Dark / Light Toggle */}
          <button
            onClick={toggleDarkMode}
            title={isDarkMode ? 'Passer au mode clair' : 'Passer au mode sombre'}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Basculer le thème"
          >
            {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
};
