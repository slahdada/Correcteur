import React, { useState } from 'react';
import {
  Volume2,
  Play,
  Pause,
  Square,
  Settings2,
  ChevronDown,
  AlertCircle,
  Sparkles,
  Loader2,
  Globe,
  X,
} from 'lucide-react';
import { UseWebSpeechReturn, SpeechLanguageMode } from '../hooks/useWebSpeech';

interface SpeechControlsProps {
  speech: UseWebSpeechReturn;
  textToSpeak: string;
  label?: string;
  compact?: boolean;
}

export const SpeechControls: React.FC<SpeechControlsProps> = ({
  speech,
  textToSpeak,
  label = 'Écouter la lecture',
  compact = false,
}) => {
  const [showSettings, setShowSettings] = useState(false);

  if (!speech.isSupported) {
    return (
      <span className="text-[11px] text-slate-400 italic">
        Synthèse vocale non supportée par ce navigateur
      </span>
    );
  }

  const effectiveLang = speech.getEffectiveLanguage(textToSpeak);
  const isArabicTarget = effectiveLang === 'ar';

  const handlePlayToggle = () => {
    speech.clearError();
    if (!textToSpeak.trim()) {
      speech.speak(''); // Déclenche le message d'erreur de texte vide
      return;
    }

    if (speech.isPlaying) {
      if (speech.isPaused) {
        speech.resume();
      } else {
        speech.pause();
      }
    } else {
      speech.speak(textToSpeak);
    }
  };

  const handleStop = () => {
    speech.stop();
  };

  const handleOnlineFallback = () => {
    speech.speakOnlineFallback(textToSpeak, effectiveLang);
  };

  const speedOptions = [0.8, 1.0, 1.2, 1.5];

  // Voix disponibles selon la langue effective
  const currentLanguageVoices = isArabicTarget ? speech.arabicVoices : speech.frenchVoices;
  const currentSelectedVoice = speech.getActiveVoice(effectiveLang);

  return (
    <div className="relative inline-flex flex-col">
      <div className="flex items-center gap-1.5 flex-wrap">
        {/* Bouton principal Lecture / Pause / Reprendre */}
        <button
          onClick={handlePlayToggle}
          disabled={speech.isLoadingOnlineTTS}
          title={
            speech.isPlaying
              ? speech.isPaused
                ? 'Reprendre la lecture'
                : 'Mettre en pause'
              : `Écouter la lecture (${isArabicTarget ? 'voix arabe' : 'voix française'})`
          }
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer active:scale-95 shadow-xs select-none ${
            speech.isPlaying && !speech.isPaused
              ? 'bg-indigo-600 text-white hover:bg-indigo-500'
              : speech.isPaused
              ? 'bg-amber-500 text-white hover:bg-amber-400'
              : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
          }`}
        >
          {speech.isLoadingOnlineTTS ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-500" />
              <span>Génération audio…</span>
            </>
          ) : speech.isPlaying && !speech.isPaused ? (
            <>
              {/* Animation audio ondes */}
              <span className="flex items-end gap-0.5 h-3.5 w-3.5 mr-0.5" aria-hidden="true">
                <span className="w-1 bg-white rounded-full animate-bounce h-2" style={{ animationDelay: '0ms' }} />
                <span className="w-1 bg-white rounded-full animate-bounce h-3.5" style={{ animationDelay: '150ms' }} />
                <span className="w-1 bg-white rounded-full animate-bounce h-2.5" style={{ animationDelay: '300ms' }} />
              </span>
              <span>Pause</span>
            </>
          ) : speech.isPaused ? (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Reprendre</span>
            </>
          ) : (
            <>
              <Volume2 className="w-3.5 h-3.5 text-indigo-500" />
              <span>{compact ? 'Écouter' : label}</span>
              {/* Badge discret indiquant la langue active */}
              <span className="px-1 py-0.2 rounded text-[10px] font-mono font-medium bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                {isArabicTarget ? 'AR' : 'FR'}
              </span>
            </>
          )}
        </button>

        {/* Bouton Arrêt (visible si en lecture ou pause) */}
        {(speech.isPlaying || speech.isPaused) && (
          <button
            onClick={handleStop}
            title="Arrêter la lecture"
            className="p-1.5 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 transition-colors cursor-pointer"
            aria-label="Arrêter la lecture"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
          </button>
        )}

        {/* Bouton Paramètres Vocaux (Langue, Voix, Vitesse) */}
        <button
          onClick={() => setShowSettings(!showSettings)}
          title="Paramètres de synthèse vocale (langue, voix, débit)"
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
            showSettings
              ? 'bg-slate-100 dark:bg-slate-800 border-indigo-400 text-indigo-600 dark:text-indigo-400'
              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
          }`}
        >
          <Settings2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline font-mono text-[11px]">{speech.rate}x</span>
          <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform ${showSettings ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* Message d'erreur vocal ou absence de voix arabe */}
      {speech.speechError && (
        <div className="absolute left-0 top-full mt-2 z-50 w-80 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/80 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-100 text-xs shadow-lg space-y-2 animate-in fade-in">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <p className="font-medium leading-relaxed">{speech.speechError}</p>
            </div>
            <button
              onClick={speech.clearError}
              className="text-amber-600 dark:text-amber-400 hover:text-amber-800 p-0.5 cursor-pointer"
              aria-label="Fermer l'avertissement"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Proposition explicite de la synthèse vocale en ligne pour l'arabe */}
          {isArabicTarget && speech.canUseOnlineFallback && (
            <div className="pt-1 border-t border-amber-200 dark:border-amber-800/60">
              <button
                onClick={handleOnlineFallback}
                disabled={speech.isLoadingOnlineTTS}
                className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium shadow-xs transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Écouter avec la synthèse vocale en ligne</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Popover Réglages Audio */}
      {showSettings && (
        <div className="absolute right-0 top-full mt-2 z-50 w-80 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl space-y-3.5 animate-in fade-in slide-in-from-top-1 text-xs">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
            <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Volume2 className="w-4 h-4 text-indigo-500" />
              <span>Paramètres Vocaux</span>
            </span>
            <button
              onClick={() => setShowSettings(false)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs cursor-pointer"
            >
              Fermer
            </button>
          </div>

          {/* 1. Sélecteur de langue : Automatique, Français, العربية */}
          <div>
            <label className="text-slate-600 dark:text-slate-300 text-[11px] font-medium block mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1">
                <Globe className="w-3 h-3 text-indigo-500" />
                <span>Langue de lecture :</span>
              </span>
              <span className="text-[10px] text-slate-400">
                {speech.languageMode === 'auto'
                  ? `Détecté : ${isArabicTarget ? 'Arabe' : 'Français'}`
                  : 'Choix manuel'}
              </span>
            </label>
            <div className="grid grid-cols-3 gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => speech.setLanguageMode('auto')}
                className={`py-1.5 text-center text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  speech.languageMode === 'auto'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                Automatique
              </button>
              <button
                type="button"
                onClick={() => speech.setLanguageMode('fr')}
                className={`py-1.5 text-center text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  speech.languageMode === 'fr'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                Français
              </button>
              <button
                type="button"
                onClick={() => speech.setLanguageMode('ar')}
                className={`py-1.5 text-center text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  speech.languageMode === 'ar'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                العربية
              </button>
            </div>
          </div>

          {/* 2. Choix de la voix adaptée à la langue sélectionnée */}
          <div>
            <div className="flex items-center justify-between text-slate-600 dark:text-slate-300 text-[11px] font-medium mb-1">
              <span>
                {isArabicTarget
                  ? `Voix arabe (${speech.arabicVoices.length} disponible${speech.arabicVoices.length > 1 ? 's' : ''}) :`
                  : `Voix française (${speech.frenchVoices.length} disponible${speech.frenchVoices.length > 1 ? 's' : ''}) :`}
              </span>
              {currentSelectedVoice && (
                <span className="font-mono text-[10px] text-slate-400">{currentSelectedVoice.lang}</span>
              )}
            </div>

            {currentLanguageVoices.length > 0 ? (
              <select
                value={currentSelectedVoice?.name || ''}
                onChange={(e) => {
                  const voice = speech.allVoices.find((v) => v.name === e.target.value) || null;
                  if (isArabicTarget) {
                    speech.setSelectedArabicVoice(voice);
                  } else {
                    speech.setSelectedFrenchVoice(voice);
                  }
                }}
                className="w-full py-1.5 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none"
              >
                {currentLanguageVoices.map((v) => (
                  <option key={v.name} value={v.name}>
                    {v.name.replace(/Google|Microsoft|Apple/i, '').trim()} ({v.lang})
                  </option>
                ))}
              </select>
            ) : isArabicTarget ? (
              <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-900 dark:text-amber-200 space-y-1.5">
                <p>Aucune voix arabe n’est disponible sur cet appareil ou dans ce navigateur.</p>
                <button
                  type="button"
                  onClick={handleOnlineFallback}
                  disabled={speech.isLoadingOnlineTTS}
                  className="w-full flex items-center justify-center gap-1 py-1 px-2 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-medium transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3 h-3 text-amber-300" />
                  <span>Utiliser la synthèse vocale en ligne</span>
                </button>
              </div>
            ) : (
              <p className="text-[11px] text-slate-400 italic">Voix système par défaut</p>
            )}
          </div>

          {/* 3. Vitesse / Débit de lecture */}
          <div>
            <div className="flex items-center justify-between text-slate-600 dark:text-slate-300 text-[11px] font-medium mb-1">
              <span>Vitesse de lecture :</span>
              <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                {speech.rate}x
              </span>
            </div>
            <div className="flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5">
              {speedOptions.map((speed) => (
                <button
                  key={speed}
                  type="button"
                  onClick={() => speech.setRate(speed)}
                  className={`flex-1 py-1 rounded text-center text-[11px] font-mono cursor-pointer transition-colors ${
                    speech.rate === speed
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs font-bold'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {speed}x
                </button>
              ))}
            </div>
          </div>

          {/* 4. Hauteur de ton (Pitch) */}
          <div>
            <div className="flex items-center justify-between text-slate-600 dark:text-slate-300 text-[11px] font-medium mb-1">
              <span>Tonalité de la voix :</span>
              <span className="font-mono text-slate-800 dark:text-slate-200">
                {speech.pitch === 1.0 ? 'Normale' : speech.pitch < 1.0 ? 'Grave' : 'Aiguë'}
              </span>
            </div>
            <div className="flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5">
              {[0.8, 1.0, 1.2].map((pVal) => (
                <button
                  key={pVal}
                  type="button"
                  onClick={() => speech.setPitch(pVal)}
                  className={`flex-1 py-1 rounded text-center text-[11px] cursor-pointer transition-colors ${
                    speech.pitch === pVal
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs font-bold'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {pVal === 0.8 ? 'Grave' : pVal === 1.0 ? 'Standard' : 'Aiguë'}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
