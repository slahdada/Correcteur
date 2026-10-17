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

createRoot(document.getElementById('root')!).render(<App />);
