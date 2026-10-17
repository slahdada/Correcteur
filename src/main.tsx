import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Enregistrement automatique du Service Worker via vite-plugin-pwa (avec repli sur /sw.js)
try {
  registerSW({
    immediate: true,
    onRegistered(r) {
      if (r) {
        console.log('Service Worker PWA actif :', r.scope);
      }
    },
    onRegisterError(error) {
      console.warn('Avertissement Service Worker vite-plugin-pwa, repli sur /sw.js :', error);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js').catch(() => {});
      }
    },
  });
} catch {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
  }
}

createRoot(document.getElementById('root')!).render(<App />);
