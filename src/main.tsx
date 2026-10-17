import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Enregistrement du Service Worker pour conformité PWA et mode hors ligne
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        console.log('Service Worker TypoGraph enregistré avec succès :', reg.scope);
      })
      .catch((err) => {
        console.warn('Échec d’enregistrement du Service Worker :', err);
      });
  });
}

// Diagnostic des API de reconnaissance vocale au démarrage
if (typeof window !== 'undefined') {
  const hasSR = !!(window as any).SpeechRecognition;
  const hasWebkitSR = !!(window as any).webkitSpeechRecognition;
  const isSecure = window.isSecureContext;
  
  console.log('--- DIAGNOSTIC DICTÉE VOCALE ---');
  console.log('window.SpeechRecognition:', hasSR);
  console.log('window.webkitSpeechRecognition:', hasWebkitSR);
  console.log('window.isSecureContext (requis pour le micro):', isSecure);
  console.log('User Agent:', navigator.userAgent);
  console.log('---------------------------------');
}

createRoot(document.getElementById('root')!).render(<App />);
