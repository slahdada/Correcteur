import React, { useState, useEffect } from 'react';
import { Star, Trash2, Plus, Copy, Check, X, Bookmark, ArrowUpRight } from 'lucide-react';

export interface FavoriteItem {
  id: string;
  title: string;
  content: string;
  category: 'correction' | 'style';
  createdAt: string;
}

interface FavoritesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectFavorite: (content: string, category: 'correction' | 'style') => void;
  currentTextToSave?: string;
  defaultCategory?: 'correction' | 'style';
}

const STORAGE_KEY = 'typograph_favorites_v1';

export const FavoritesModal: React.FC<FavoritesModalProps> = ({
  isOpen,
  onClose,
  onSelectFavorite,
  currentTextToSave = '',
  defaultCategory = 'correction',
}) => {
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [titleInput, setTitleInput] = useState('');
  const [contentInput, setContentInput] = useState('');
  const [categoryInput, setCategoryInput] = useState<'correction' | 'style'>(defaultCategory);
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isAddingNew, setIsAddingNew] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          setFavorites(JSON.parse(stored));
        } else {
          // Exemples initiaux utiles
          const initialFavorites: FavoriteItem[] = [
            {
              id: 'fav-1',
              title: 'Invitation élégante (Français)',
              content: 'À l’attention de M. et Mme Dupont :\nNous avons le plaisir de vous convier à notre séminaire annuel…',
              category: 'correction',
              createdAt: new Date().toISOString(),
            },
            {
              id: 'fav-2',
              title: 'Communiqué de presse exécutif',
              content: 'Notre entreprise annonce aujourd’hui une croissance record de 25% de son chiffre d’affaires en Europe.',
              category: 'style',
              createdAt: new Date().toISOString(),
            },
          ];
          setFavorites(initialFavorites);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(initialFavorites));
        }
      } catch (err) {
        console.error('Erreur lecture favoris localStorage:', err);
      }
    }
  }, []);

  useEffect(() => {
    if (currentTextToSave && isOpen) {
      setContentInput(currentTextToSave);
      setCategoryInput(defaultCategory);
      if (!titleInput) {
        setTitleInput(currentTextToSave.slice(0, 30) + (currentTextToSave.length > 30 ? '…' : ''));
      }
    }
  }, [currentTextToSave, isOpen, defaultCategory]);

  const saveFavoritesToStorage = (updated: FavoriteItem[]) => {
    setFavorites(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    }
  };

  const handleAddFavorite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleInput.trim() || !contentInput.trim()) return;

    const newItem: FavoriteItem = {
      id: `fav-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      title: titleInput.trim(),
      content: contentInput.trim(),
      category: categoryInput,
      createdAt: new Date().toISOString(),
    };

    saveFavoritesToStorage([newItem, ...favorites]);
    setTitleInput('');
    setContentInput('');
    setIsAddingNew(false);
  };

  const handleDelete = (id: string) => {
    const updated = favorites.filter((f) => f.id !== id);
    saveFavoritesToStorage(updated);
  };

  const handleCopy = async (item: FavoriteItem) => {
    await navigator.clipboard.writeText(item.content);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredFavorites = favorites.filter((f) => {
    const matchesSearch =
      f.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      f.content.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[85dvh]">
        {/* En-tête */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 dark:bg-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <Star className="w-4 h-4 fill-current" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Favoris & Textes Fréquents
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Enregistrez et réutilisez vos corrections ou styles favoris (Stockage local)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Barre de recherche et bouton Ajouter */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex flex-wrap items-center justify-between gap-3">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Rechercher dans les favoris…"
            className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />

          <button
            onClick={() => setIsAddingNew(!isAddingNew)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isAddingNew ? 'Fermer le formulaire' : 'Nouveau favori'}</span>
          </button>
        </div>

        {/* Formulaire d'ajout rapide */}
        {isAddingNew && (
          <form onSubmit={handleAddFavorite} className="p-4 bg-indigo-50/50 dark:bg-indigo-950/30 border-b border-indigo-100 dark:border-indigo-900/50 space-y-3 animate-in slide-in-from-top-2">
            <h3 className="text-xs font-semibold text-indigo-900 dark:text-indigo-200">
              Enregistrer un nouveau texte ou modèle favori
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder="Titre explicite (ex. Formule de politesse)"
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                required
              />
              <select
                value={categoryInput}
                onChange={(e) => setCategoryInput(e.target.value as any)}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
              >
                <option value="correction">Catégorie : Correction / Texte</option>
                <option value="style">Catégorie : Paragraphe stylisé</option>
              </select>
            </div>
            <textarea
              value={contentInput}
              onChange={(e) => setContentInput(e.target.value)}
              placeholder="Contenu textuel complet…"
              rows={3}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 font-serif leading-relaxed"
              required
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsAddingNew(false)}
                className="px-3 py-1.5 rounded-lg text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              >
                Enregistrer dans les favoris
              </button>
            </div>
          </form>
        )}

        {/* Liste des favoris */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {filteredFavorites.length === 0 ? (
            <div className="h-48 flex flex-col items-center justify-center text-center p-6 text-slate-400 dark:text-slate-600">
              <Bookmark className="w-10 h-10 mb-2 stroke-1 text-slate-300 dark:text-slate-700" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Aucun favori enregistré</p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-xs">
                Cliquez sur « Nouveau favori » pour sauvegarder vos textes et modèles récurrents.
              </p>
            </div>
          ) : (
            filteredFavorites.map((fav) => (
              <div
                key={fav.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-300 dark:hover:border-indigo-700 transition-all space-y-2 group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-slate-900 dark:text-white">
                      {fav.title}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-medium font-mono ${
                      fav.category === 'correction'
                        ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                        : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                    }`}>
                      {fav.category === 'correction' ? 'Correction' : 'Style'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 opacity-90 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => handleCopy(fav)}
                      title="Copier le contenu"
                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      {copiedId === fav.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      onClick={() => {
                        onSelectFavorite(fav.content, fav.category);
                        onClose();
                      }}
                      title="Utiliser ce favori dans l'éditeur"
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium shadow-xs transition-colors cursor-pointer"
                    >
                      <span>Utiliser</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => handleDelete(fav.id)}
                      title="Supprimer ce favori"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p className="font-serif text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed bg-slate-50 dark:bg-slate-800/40 p-2.5 rounded-lg border border-slate-100 dark:border-slate-800">
                  {fav.content}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
