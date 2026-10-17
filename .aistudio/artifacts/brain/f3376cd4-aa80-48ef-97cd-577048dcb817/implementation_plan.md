# Intégration PWA Complète & Modale d'Installation Toujours Visible — TypoGraph

Ce plan corrige l'absence visuelle du bouton d'installation PWA (qui était masqué lorsque l'événement natif `beforeinstallprompt` était retenu par l'environnement iframe ou le navigateur) en rendant le contrôle d'installation permanent dans la barre d'en-tête, accompagné d'un centre d'installation et de diagnostic PWA multi-plateforme (Android, iOS, PC) et d'une gestion avancée du mode hors-ligne via `vite-plugin-pwa`.

## User Review & Critical Decisions

> [!IMPORTANT]
> Les choix suivants ont été confirmés et définissent le comportement exact de l'expérience PWA :

- **Décision Confirmée 1 — Visibilité permanente du bouton PWA** : Le bouton « Installer l'app » reste toujours visible dans l'en-tête (sauf si l'application s'exécute déjà en mode autonome `standalone` après installation).
- **Décision Confirmée 2 — Modale multi-plateforme & Diagnostic en temps réel** : Lorsque l'installation directe en un clic (`beforeinstallprompt`) n'est pas déclenchable immédiatement (ex. dans un aperçu iframe, sur iOS Safari ou certains navigateurs bureau), un clic sur le bouton ouvre une modale dédiée présentant :
  1. Le diagnostic PWA en direct (état du Service Worker, détection du Web App Manifest, mode d'affichage et connectivité réseau).
  2. Les instructions guidées par plateforme (Android Chrome, iOS Safari, PC/Mac Chrome & Edge) avec détection automatique de l'appareil.
- **Choix Recommandé par Défaut — Moteur `vite-plugin-pwa` & Indicateur Hors-Ligne** : Intégration de `vite-plugin-pwa` (avec mise en cache Workbox et activation en mode développement) couplée à un indicateur discret de connectivité hors-ligne lorsque le réseau est interrompu.

---

## 1. Overview & Core Concept

- **Fonctionnalité** : Permettre à tout utilisateur sur smartphone (Android, iOS) ou ordinateur d'installer immédiatement **TypoGraph** sur son écran d'accueil ou son bureau, tout en pouvant vérifier à tout moment l'état de conformité PWA et l'état du cache hors-ligne.
- **Public Cible** : Rédacteurs, éditeurs, étudiants et professionnels utilisant TypoGraph en mobilité ou sur poste fixe et souhaitant un accès instantané hors-ligne comme une application native.
- **Valeur Ajoutée** : Élimine la frustration d'un bouton d'installation invisible dans les environnements intégrés ou les navigateurs ne supportant pas `beforeinstallprompt`, en fournissant à la fois le déclencheur natif 1-clic dès qu'il est disponible et un assistant d'installation universel.

---

## 2. User Experience & Visual Design

### Parcours Utilisateur Clés

1. **Présence Immédiate dans l'En-tête** :
   - Dès le chargement de TypoGraph, le bouton **« Installer l'app »** est visible dans la barre supérieure.
   - Si le navigateur a émis `beforeinstallprompt`, un indicateur visuel subtil signale que l'installation directe en 1 clic est prête.
2. **Déclenchement de l'Installation** :
   - **Cas A (Installation native 1-clic disponible)** : Cliquer sur le bouton lance immédiatement la boîte de dialogue d'installation native d'Android/Chrome/Edge, ou permet d'ouvrir les détails de diagnostic.
   - **Cas B (Aperçu iframe, iOS Safari, ou navigateur sans prompt natif)** : Cliquer sur le bouton ouvre la **Modale d'Installation & Diagnostic PWA**.
3. **Modale d'Installation & Diagnostic PWA** :
   - **Panneau d'État Technique en Direct** : Affiche l'état réel de l'enregistrement du Service Worker (`Actif` / `En attente`), la présence du Manifeste (`Conforme`), le contexte d'exécution (`Onglet autonome` vs `Aperçu intégré / Iframe`) et l'état du réseau (`En ligne` / `Hors-ligne`).
   - **Sélecteur d'Appareil Interactif (Android · iOS · Bureau)** : Présélectionne automatiquement la plateforme détectée et affiche les étapes illustrées claires (« Ajouter à l'écran d'accueil », « Installer l'application » dans la barre d'adresse).
   - **Action d'Ouverture dans un Nouvel Onglet (si Iframe détectée)** : Explique clairement que les navigateurs bloquent la boîte d'installation native à l'intérieur d'une iframe et permet de copier ou d'utiliser l'URL directe de l'application pour déclencher l'installation native.
4. **Indicateur de Mode Hors-Ligne** :
   - Lorsqu'une coupure Internet survient, une notification discrète en bas de l'écran informe que TypoGraph fonctionne en mode hors-ligne grâce au Service Worker et au moteur orthotypographique local.

### Identité Visuelle & Ergonomie Mobile

- **Direction Esthétique** : Éditoriale, sobre et haute précision, fidèle à la charte TypoGraph (`Fraunces` pour les titres, `Plus Jakarta Sans` pour l'interface, `JetBrains Mono` avec `tabular-nums` pour les métriques techniques).
- **Palette & Contraste (60-30-10)** :
  - **60% Neutres** : Arrière-plans `bg-slate-50` (clair) / `bg-slate-950` (sombre).
  - **30% Surfaces Structurelles** : Modales et panneaux en `bg-white dark:bg-slate-900` avec bordures fines `border-slate-200 dark:border-slate-800`.
  - **10% Accent** : Indigo profond (`bg-indigo-600 hover:bg-indigo-500 text-white`) réservé à l'action principale d'installation.
- **Ergonomie Tactile** : Cibles tactiles adaptées aux écrans mobiles, modale responsive avec coins adoucis (`rounded-2xl`) et fermeture rapide (touche `Escape` ou clic sur l'arrière-plan).

---

## 3. Key Product Decisions & Trade-Offs

- **Décision 1 : Bouton d'installation hybride (Prompt natif + Modale universelle)**
  - *Approche choisie* : Toujours afficher le bouton tant que `isInstalled` est faux. Si `deferredPrompt` est présent, déclencher le prompt natif ; sinon, ouvrir la modale d'assistance et de diagnostic.
  - *Pourquoi* : L'événement `beforeinstallprompt` est exclusif à Chromium et est systématiquement bloqué dans les iframes cross-origin (comme l'aperçu AI Studio) ainsi que sur iOS Safari et Firefox. Masquer le bouton donnait l'impression que la fonctionnalité PWA n'existait pas.
  - *Alternative écartée* : Conditionner le rendu du bouton à `if (!isInstallable) return null`, ce qui rendait le bouton invisible dans la capture d'écran de l'utilisateur.

- **Décision 2 : Double assurance Service Worker (`vite-plugin-pwa` + fallback)**
  - *Approche choisie* : Configurer `vite-plugin-pwa` avec `devOptions: { enabled: true }` tout en conservant les icônes PNG conformes (`192x192`, `512x512`, `maskable`, `apple-touch-icon.png`) et un diagnostic actif de `navigator.serviceWorker`.
  - *Pourquoi* : Garantit la génération automatique du precache Workbox en production sur Vercel ET la disponibilité immédiate en mode prévisualisation de développement.

---

## 4. Technical Architecture & Data Strategy

### Architecture & Flux des Composants PWA

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        En-tête TypoGraph (Header)                       │
│  [Logo TypoGraph]     [Onglets Navigation]     [Bouton Installer l'app] │
└───────────────────────────────────────────────────────────┬─────────────┘
                                                            │ Clic utilisateur
                                                            ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                      Hook & Gestionnaire usePWAInstall                  │
│  • Écoute beforeinstallprompt & appinstalled                            │
│  • Détecte display-mode: standalone, iOS, Android, Desktop, Iframe      │
│  • Inspecte navigator.serviceWorker.getRegistration() & navigator.onLine│
└─────────────────────────┬─────────────────────────────────┬─────────────┘
                          │                                 │
        Prompt natif prêt │                                 │ Prompt bloqué / Iframe / iOS
                          ▼                                 ▼
┌──────────────────────────────────────┐   ┌──────────────────────────────────────────┐
│   Dialogue Natif Navigateur (1-clic) │   │   Modale d'Installation & Diagnostic PWA │
│   • deferredPrompt.prompt()          │   │   • Statut en direct : SW, Manifest, Net │
│   • Suivi userChoice (accepted)      │   │   • Onglets : Android | iOS | Bureau     │
└──────────────────────────────────────┘   │   • Aide contextuelle sortie d'Iframe    │
                                           └──────────────────────────────────────────┘
```

### Modèle d'État & Diagnostic PWA

Le hook d'installation expose un état riche en temps réel :
- `isInstallable` : Booléen indiquant si l'événement natif `beforeinstallprompt` a été capturé.
- `isInstalled` : Booléen indiquant si l'application tourne déjà en mode `standalone`.
- `platform` : Plateforme détectée (`'android' | 'ios' | 'desktop'`).
- `isInIframe` : Booléen (`window.self !== window.top`) expliquant pourquoi le navigateur retient le prompt natif dans l'aperçu intégré.
- `swStatus` : État en direct du Service Worker (`'active' | 'installing' | 'none' | 'unsupported'`).
- `isOnline` : État de la connexion réseau en temps réel.

### Correspondance des Interactions & États

| Composant / Contrôle | Action Utilisateur | Transition d'État & Comportement |
| :--- | :--- | :--- |
| **Bouton `Installer l'app` (Header)** | Clic sur le bouton | Si `isInstallable` est vrai, appelle `install()` (boîte native) ; sinon, ouvre la modale d'installation et de diagnostic PWA. |
| **Sélecteur de plateforme (Modale)** | Clic sur `Android`, `iOS` ou `PC / Mac` | Change l'onglet actif dans la modale pour afficher les étapes d'installation propres au système choisi. |
| **Bouton `Copier le lien direct` (Modale)** | Clic lorsque l'app est en iframe | Copie l'URL de l'application dans le presse-papiers avec confirmation visuelle (« Lien copié ») pour faciliter l'ouverture hors iframe. |
| **Bouton `Vérifier le Service Worker`** | Clic dans le panneau diagnostic | Relance l'inspection de `navigator.serviceWorker.getRegistration()` et met à jour l'indicateur d'état. |
| **Bannière `OfflineIndicator`** | Perte / retour de connexion réseau | S'affiche automatiquement lors de l'événement `offline` et disparaît dès l'événement `online`. |
