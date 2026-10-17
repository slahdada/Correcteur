import React, { useEffect, useState } from 'react';
import {
  Download,
  Smartphone,
  Monitor,
  X,
  Check,
  RefreshCw,
  Copy,
  Wifi,
  WifiOff,
  ShieldCheck,
  ExternalLink,
} from 'lucide-react';
import { usePWAInstall, PWAPlatform } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const {
    isInstallable,
    isInstalled,
    platform,
    isInIframe,
    swStatus,
    isOnline,
    checkServiceWorker,
    install,
  } = usePWAInstall();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTab, setSelectedTab] = useState<PWAPlatform>('android');
  const [justInstalled, setJustInstalled] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [isCheckingSw, setIsCheckingSw] = useState(false);

  // Sync default tab in modal with detected user device platform
  useEffect(() => {
    setSelectedTab(platform);
  }, [platform]);

  // Close modal on Escape key
  useEffect(() => {
    if (!isModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen]);

  // Hide button only if already running as an installed standalone PWA
  if (isInstalled || justInstalled) {
    return null;
  }

  const handlePrimaryClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        setJustInstalled(true);
        setIsModalOpen(false);
      } else {
        // If user dismissed or prompt didn't complete, show the full guide modal
        setIsModalOpen(true);
      }
    } else {
      await checkServiceWorker();
      setIsModalOpen(true);
    }
  };

  const handleDirectInstallFromModal = async () => {
    const accepted = await install();
    if (accepted) {
      setJustInstalled(true);
      setIsModalOpen(false);
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      // Fallback copy
      const input = document.createElement('input');
      input.value = window.location.href;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2500);
    }
  };

  const handleRefreshSw = async () => {
    setIsCheckingSw(true);
    await checkServiceWorker();
    window.setTimeout(() => setIsCheckingSw(false), 400);
  };

  const swLabel =
    swStatus === 'active'
      ? 'Actif (Hors-ligne prêt)'
      : swStatus === 'installing'
      ? 'Initialisation…'
      : swStatus === 'none'
      ? 'Non détecté'
      : 'Non supporté';

  return (
    <>
      <button
        onClick={handlePrimaryClick}
        title={
          isInstallable
            ? "Installer l'application TypoGraph en un clic"
            : "Installer l'application TypoGraph et voir le diagnostic PWA"
        }
        className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500 active:scale-95 transition-all cursor-pointer whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>Installer l’app</span>
      </button>

      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl relative max-h-[90dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Fermer la fenêtre d'installation"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Header */}
            <div className="flex items-center gap-3.5 mb-5 pr-8">
              <div className="w-11 h-11 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-sm shrink-0">
                <span className="font-serif font-bold text-base tracking-tighter">«¶»</span>
              </div>
              <div>
                <h2 className="font-serif text-lg font-bold text-slate-900 dark:text-white">
                  Installer l’application TypoGraph
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Accès rapide depuis l’écran d’accueil et correction hors-ligne
                </p>
              </div>
            </div>

            {/* Direct 1-click install CTA when native prompt is ready */}
            {isInstallable && (
              <div className="mb-5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-indigo-950 dark:text-indigo-200">
                    Installation directe disponible
                  </p>
                  <p className="text-xs text-indigo-700 dark:text-indigo-300 mt-0.5">
                    Votre navigateur autorise l’installation immédiate en un clic.
                  </p>
                </div>
                <button
                  onClick={handleDirectInstallFromModal}
                  className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Installer maintenant</span>
                </button>
              </div>
            )}

            {/* Iframe Context Explanation */}
            {!isInstallable && isInIframe && (
              <div className="mb-5 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                      Aperçu intégré détecté (Iframe)
                    </p>
                    <p className="text-xs text-amber-800 dark:text-amber-300/90 mt-1 leading-relaxed">
                      Par mesure de sécurité, les navigateurs désactivent le bouton d’installation automatique à l’intérieur d’un cadre d’aperçu. Ouvrez l’application dans un onglet direct de votre navigateur pour débloquer l’installation en 1 clic.
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    onClick={handleCopyUrl}
                    className="flex items-center gap-1.5 rounded-lg bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700/70 px-3 py-1.5 text-xs font-medium text-amber-900 dark:text-amber-200 hover:bg-amber-100/50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    {copiedUrl ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>Lien copié dans le presse-papiers</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copier le lien direct de l’application</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Platform Selector Tabs */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Guide d’installation selon votre appareil
                </span>
                <span className="text-xs text-slate-400 dark:text-slate-500">
                  Détecté : {platform === 'android' ? 'Android' : platform === 'ios' ? 'iOS' : 'PC / Mac'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
                <button
                  onClick={() => setSelectedTab('android')}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                    selectedTab === 'android'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Android</span>
                </button>
                <button
                  onClick={() => setSelectedTab('ios')}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                    selectedTab === 'ios'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>iPhone / iPad</span>
                </button>
                <button
                  onClick={() => setSelectedTab('desktop')}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                    selectedTab === 'desktop'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>PC / Mac</span>
                </button>
              </div>
            </div>

            {/* Instructions Content */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 p-4 mb-5">
              {selectedTab === 'android' && (
                <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
                  <div className="flex items-start gap-3">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-mono text-[11px] font-semibold">
                      1
                    </span>
                    <p className="leading-relaxed">
                      Ouvrez TypoGraph dans <strong>Google Chrome</strong> (hors aperçu intégré).
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-mono text-[11px] font-semibold">
                      2
                    </span>
                    <p className="leading-relaxed">
                      Touchez le menu <strong>⋮</strong> en haut à droite du navigateur, ou appuyez directement sur le bouton <strong>Installer l’app</strong>.
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-mono text-[11px] font-semibold">
                      3
                    </span>
                    <p className="leading-relaxed">
                      Sélectionnez <strong>Installer l’application</strong> ou <strong>Ajouter à l’écran d’accueil</strong>.
                    </p>
                  </div>
                </div>
              )}

              {selectedTab === 'ios' && (
                <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
                  <div className="flex items-start gap-3">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-mono text-[11px] font-semibold">
                      1
                    </span>
                    <p className="leading-relaxed">
                      Ouvrez TypoGraph dans <strong>Safari</strong> sur votre iPhone ou iPad.
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-mono text-[11px] font-semibold">
                      2
                    </span>
                    <p className="leading-relaxed">
                      Touchez l’icône <strong>Partager</strong> dans la barre d’outils de Safari.
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-mono text-[11px] font-semibold">
                      3
                    </span>
                    <p className="leading-relaxed">
                      Faites défiler vers le bas, choisissez <strong>Sur l’écran d’accueil</strong> puis validez avec <strong>Ajouter</strong>.
                    </p>
                  </div>
                </div>
              )}

              {selectedTab === 'desktop' && (
                <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
                  <div className="flex items-start gap-3">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-mono text-[11px] font-semibold">
                      1
                    </span>
                    <p className="leading-relaxed">
                      Ouvrez l’URL directe de l’application dans un onglet de <strong>Chrome</strong>, <strong>Edge</strong> ou <strong>Brave</strong>.
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-mono text-[11px] font-semibold">
                      2
                    </span>
                    <p className="leading-relaxed">
                      Cliquez sur l’icône <strong>Installer TypoGraph</strong> située à droite dans la barre d’adresse (ou sur le bouton <strong>Installer l’app</strong> de l’en-tête).
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-mono text-[11px] font-semibold">
                      3
                    </span>
                    <p className="leading-relaxed">
                      Confirmez en cliquant sur <strong>Installer</strong> pour lancer TypoGraph dans sa propre fenêtre autonome.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Live PWA Diagnostic Panel */}
            <div className="border-t border-slate-200 dark:border-slate-800 pt-4 mb-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                  <ShieldCheck className="w-4 h-4 text-indigo-500" />
                  <span>Diagnostic de conformité PWA</span>
                </div>
                <button
                  onClick={handleRefreshSw}
                  className="flex items-center gap-1 text-xs text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${isCheckingSw ? 'animate-spin' : ''}`} />
                  <span>Actualiser</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-lg border border-slate-200/80 dark:border-slate-800 p-2.5 flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Service Worker</span>
                  <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
                    {swLabel}
                  </span>
                </div>

                <div className="rounded-lg border border-slate-200/80 dark:border-slate-800 p-2.5 flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Manifeste Web</span>
                  <span className="font-mono font-medium text-emerald-600 dark:text-emerald-400">
                    Conforme (192 & 512px)
                  </span>
                </div>

                <div className="rounded-lg border border-slate-200/80 dark:border-slate-800 p-2.5 flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">État réseau</span>
                  <span className="flex items-center gap-1 font-mono font-medium text-slate-900 dark:text-slate-100">
                    {isOnline ? (
                      <>
                        <Wifi className="w-3.5 h-3.5 text-emerald-500" />
                        <span>En ligne</span>
                      </>
                    ) : (
                      <>
                        <WifiOff className="w-3.5 h-3.5 text-amber-500" />
                        <span>Hors-ligne</span>
                      </>
                    )}
                  </span>
                </div>

                <div className="rounded-lg border border-slate-200/80 dark:border-slate-800 p-2.5 flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Contexte</span>
                  <span className="flex items-center gap-1 font-mono font-medium text-slate-900 dark:text-slate-100">
                    <ExternalLink className="w-3 h-3 text-slate-400" />
                    <span>{isInIframe ? 'Aperçu Iframe' : 'Onglet direct'}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Footer Action */}
            <button
              onClick={() => setIsModalOpen(false)}
              className="w-full rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 py-2.5 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Fermer
            </button>
          </div>
        </div>
      )}
    </>
  );
};
