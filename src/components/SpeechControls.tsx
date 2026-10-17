import React, { useState } from 'react';
import {
  Volume2,
  VolumeX,
  Play,
  Pause,
  Square,
  Settings2,
  ChevronDown,
  Gauge,
  Sparkles,
} from 'lucide-react';
import { UseWebSpeechReturn } from '../hooks/useWebSpeech';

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

  const handlePlayToggle = () => {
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

  const speedOptions = [0.8, 1.0, 1.2, 1.5];

  if (compact) {
    return (
      <div className="flex items-center gap-1">
        <button
          onClick={handlePlayToggle}
          disabled={!textToSpeak.trim()}
          title={speech.isPlaying ? (speech.isPaused ? 'Reprendre' : 'Mettre en pause') : 'Écouter'}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
            speech.isPlaying
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
          }`}
        >
          {speech.isPlaying && !speech.isPaused ? (
            <>
              <Pause className="w-3.5 h-3.5 fill-current" />
              <span className="hidden sm:inline">Pause</span>
            </>
          ) : (
            <>
              <Volume2 className="w-3.5 h-3.5 text-indigo-500" />
              <span className="hidden sm:inline">Écouter</span>
            </>
          )}
        </button>

        {speech.isPlaying && (
          <button
            onClick={handleStop}
            title="Arrêter la lecture"
            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="flex items-center gap-1.5 flex-wrap">
        {/* Bouton principal Lecture / Pause */}
        <button
          onClick={handlePlayToggle}
          disabled={!textToSpeak.trim()}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer active:scale-95 shadow-xs ${
            speech.isPlaying && !speech.isPaused
              ? 'bg-indigo-600 text-white hover:bg-indigo-500'
              : speech.isPaused
              ? 'bg-amber-500 text-white hover:bg-amber-400'
              : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
          }`}
        >
          {speech.isPlaying && !speech.isPaused ? (
            <>
              {/* Animation audio ondes */}
              <span className="flex items-end gap-0.5 h-3.5 w-3.5 mr-0.5">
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
              <span>{label}</span>
            </>
          )}
        </button>

        {/* Bouton Arrêt (si en cours) */}
        {speech.isPlaying && (
          <button
            onClick={handleStop}
            title="Arrêter la lecture"
            className="p-1.5 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 transition-colors cursor-pointer"
            aria-label="Arrêter la lecture"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
          </button>
        )}

        {/* Bouton Paramètres Vocaux (Débit & Voix) */}
        <button
          onClick={() => setShowSettings(!showSettings)}
          title="Paramètres de synthèse vocale (voix et débit)"
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
            showSettings
              ? 'bg-slate-100 dark:bg-slate-800 border-indigo-400 text-indigo-600 dark:text-indigo-400'
              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
          }`}
        >
          <Settings2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline font-mono text-[11px]">{speech.rate}x</span>
          <ChevronDown className="w-3 h-3 text-slate-400" />
        </button>
      </div>

      {/* Popover Réglages Audio */}
      {showSettings && (
        <div className="absolute right-0 top-full mt-2 z-50 w-72 p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl space-y-3 animate-in fade-in slide-in-from-top-1 text-xs">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
            <span className="font-semibold text-slate-900 dark:text-white">Paramètres Vocaux</span>
            <button
              onClick={() => setShowSettings(false)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-[11px]"
            >
              Fermer
            </button>
          </div>

          {/* Choix de la voix */}
          <div>
            <label className="text-slate-500 text-[11px] block mb-1">
              {/[\u0600-\u06FF]/.test(textToSpeak)
                ? `الاصوات العربية (${speech.arabicVoices.length > 0 ? `${speech.arabicVoices.length} متوفر` : 'صوت النظام'}) :`
                : `Voix française (${speech.frenchVoices.length > 0 ? `${speech.frenchVoices.length} dispo` : 'Voix système'}) :`}
            </label>
            <select
              value={speech.selectedVoice?.name || ''}
              onChange={(e) => {
                const voice = speech.voices.find((v) => v.name === e.target.value) || null;
                speech.setSelectedVoice(voice);
              }}
              className="w-full py-1.5 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none"
            >
              {((/[\u0600-\u06FF]/.test(textToSpeak) && speech.arabicVoices.length > 0)
                ? speech.arabicVoices
                : speech.frenchVoices.length > 0
                ? speech.frenchVoices
                : speech.voices
              ).map((v) => (
                <option key={v.name} value={v.name}>
                  {v.name.replace(/Google|Microsoft|Apple/i, '').trim()} ({v.lang})
                </option>
              ))}
            </select>
          </div>

          {/* Vitesse / Débit de lecture */}
          <div>
            <div className="flex items-center justify-between text-slate-500 text-[11px] mb-1">
              <span>Vitesse de lecture :</span>
              <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">{speech.rate}x</span>
            </div>
            <div className="flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5">
              {speedOptions.map((speed) => (
                <button
                  key={speed}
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

          {/* Hauteur de ton (Pitch) */}
          <div>
            <div className="flex items-center justify-between text-slate-500 text-[11px] mb-1">
              <span>Tonalité de la voix :</span>
              <span className="font-mono text-slate-800 dark:text-slate-200">
                {speech.pitch === 1.0 ? 'Normale' : speech.pitch < 1.0 ? 'Grave' : 'Aiguë'}
              </span>
            </div>
            <div className="flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5">
              {[0.8, 1.0, 1.2].map((pVal) => (
                <button
                  key={pVal}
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
