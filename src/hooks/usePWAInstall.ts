import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type PWAPlatform = 'android' | 'ios' | 'desktop';
export type ServiceWorkerStatus = 'active' | 'installing' | 'none' | 'unsupported';

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [platform, setPlatform] = useState<PWAPlatform>('desktop');
  const [isInIframe, setIsInIframe] = useState(false);
  const [swStatus, setSwStatus] = useState<ServiceWorkerStatus>('installing');
  const [swScope, setSwScope] = useState<string>('/');
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const checkServiceWorker = useCallback(async () => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      setSwStatus('unsupported');
      return;
    }

    try {
      const registrations = await navigator.serviceWorker.getRegistrations();
      const reg = registrations[0] || (await navigator.serviceWorker.getRegistration());

      if (reg) {
        setSwScope(reg.scope || '/');
        if (reg.active) {
          setSwStatus('active');
        } else if (reg.installing || reg.waiting) {
          setSwStatus('installing');
        } else {
          setSwStatus('none');
        }
      } else {
        // Attempt registration of fallback /sw.js if no SW is registered yet
        try {
          const fallbackReg = await navigator.serviceWorker.register('/sw.js');
          setSwScope(fallbackReg.scope || '/');
          setSwStatus(fallbackReg.active ? 'active' : 'installing');
        } catch {
          setSwStatus('none');
        }
      }
    } catch {
      setSwStatus('none');
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // 1. Detect standalone mode (already installed)
    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    const checkStandalone = () => {
      const standalone =
        mediaQuery.matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone === true;
      setIsInstalled(standalone);
    };
    checkStandalone();

    // 2. Detect iframe context
    try {
      setIsInIframe(window.self !== window.top);
    } catch {
      setIsInIframe(true);
    }

    // 3. Detect platform (iOS / Android / Desktop)
    const userAgent = window.navigator.userAgent.toLowerCase();
    const iosDevice =
      /iphone|ipad|ipod/.test(userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const androidDevice = /android/.test(userAgent);

    setIsIOS(iosDevice);
    setIsAndroid(androidDevice);
    if (iosDevice) {
      setPlatform('ios');
    } else if (androidDevice) {
      setPlatform('android');
    } else {
      setPlatform('desktop');
    }

    // 4. Check Service Worker status
    checkServiceWorker();
    const swTimer = window.setTimeout(checkServiceWorker, 2000);

    // 5. Listen for beforeinstallprompt & appinstalled
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    // 6. Listen for online/offline events
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    mediaQuery.addEventListener?.('change', checkStandalone);

    return () => {
      window.clearTimeout(swTimer);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      mediaQuery.removeEventListener?.('change', checkStandalone);
    };
  }, [checkServiceWorker]);

  const install = async (): Promise<boolean> => {
    if (!deferredPrompt) return false;
    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
        setDeferredPrompt(null);
        return true;
      }
      return false;
    } catch (err) {
      console.error('Erreur lors de l’installation PWA:', err);
      return false;
    }
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    isAndroid,
    platform,
    isInIframe,
    swStatus,
    swScope,
    isOnline,
    checkServiceWorker,
    install,
  };
}
