import { useState } from 'react';
import { X, Sparkles, Check, Shuffle } from 'lucide-react';
import {
  useAuth,
  DICEBEAR_COLLECTIONS,
  getDicebearAvatarUrl,
} from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

const formatCollectionName = (name = '') =>
  name.replace(/\s*\(Animado\)/gi, '').trim();

export const ModalSelectorAvatar = ({ isOpen, onClose }) => {
  const { user, updateAvatar, addToast } = useAuth();
  const { isEnglish } = useLanguage();

  const [activeTab, setActiveTab] = useState(user?.avatarStyle || 'voxel-bot');
  const [selectedSeed, setSelectedSeed] = useState(user?.avatarSeed || 'EcoWater');

  if (!isOpen) return null;

  const currentCollection =
    DICEBEAR_COLLECTIONS[activeTab] || DICEBEAR_COLLECTIONS['voxel-bot'];

  const handleSelectSeed = (seed) => {
    setSelectedSeed(seed);
  };

  const handleRandomSeed = () => {
    const entries = Object.entries(DICEBEAR_COLLECTIONS);
    const candidates = [];
    entries.forEach(([styleKey, col]) => {
      col.seeds.forEach((seed) => {
        if (styleKey !== activeTab || seed !== selectedSeed) {
          candidates.push({ styleKey, seed });
        }
      });
    });

    if (candidates.length > 0) {
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      setActiveTab(pick.styleKey);
      setSelectedSeed(pick.seed);
    }
  };

  const handleSave = () => {
    const cleanStyleName = formatCollectionName(currentCollection.name);
    updateAvatar(activeTab, selectedSeed);
    addToast({
      title: isEnglish ? 'Avatar Updated' : 'Avatar Actualizado',
      message: `${cleanStyleName} · ${selectedSeed}`,
      variant: 'success',
      duration: 3500,
      force: true,
    });
    onClose();
  };

  const currentPreviewUrl = getDicebearAvatarUrl(activeTab, selectedSeed);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[88dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Encabezado Compacto */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/80 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 text-white flex items-center justify-center shadow-md shadow-cyan-500/20 shrink-0">
              <Sparkles className="w-4.5 h-4.5" />
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-white tracking-tight">
              {isEnglish ? 'Change Avatar' : 'Cambiar Avatar'}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isEnglish ? 'Close' : 'Cerrar'}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido con Scroll */}
        <div className="px-5 py-5 overflow-y-auto space-y-6 flex-1 no-scrollbar">
          {/* Vista Previa Superior Limpia */}
          <div className="py-4 px-5 rounded-2xl bg-slate-950/70 border border-cyan-500/25 flex flex-col items-center text-center space-y-2.5">
            <div className="relative">
              <div className="w-20 h-20 rounded-full ring-3 ring-cyan-400/60 p-1 bg-slate-800 shadow-lg shadow-cyan-500/20 flex items-center justify-center overflow-hidden">
                <img
                  src={currentPreviewUrl}
                  alt={selectedSeed}
                  className="w-full h-full object-contain animate-avatar-float"
                />
              </div>
              <span className="absolute -bottom-1 right-0 px-2 py-0.5 text-[10px] font-extrabold rounded-full bg-cyan-400 text-slate-950 shadow-sm">
                {isEnglish ? 'Live' : 'En vivo'}
              </span>
            </div>

            <p className="text-sm font-extrabold text-white tracking-tight pt-0.5">
              {selectedSeed}
            </p>

            <button
              type="button"
              onClick={handleRandomSeed}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer active:scale-95"
            >
              <Shuffle className="w-3.5 h-3.5 text-cyan-400" />
              <span>{isEnglish ? 'Random' : 'Aleatorio'}</span>
            </button>
          </div>

          {/* Paso 1: Estilo de Avatar (Cuadrícula Espaciada de 2 Columnas) */}
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-cyan-400 mb-3">
              {isEnglish ? '1. Style' : '1. Estilo'}
            </p>
            <div className="grid grid-cols-2 gap-3">
              {Object.entries(DICEBEAR_COLLECTIONS).map(([key, col]) => {
                const isSelected = activeTab === key;
                const cleanName = formatCollectionName(col.name);
                const sampleUrl = `${col.url}?seed=${col.seeds[0]}&radius=50`;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setActiveTab(key);
                      setSelectedSeed(col.seeds[0]);
                    }}
                    className={`flex flex-col items-center justify-center p-3.5 rounded-2xl border text-center transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-cyan-950/45 border-cyan-400 shadow-md shadow-cyan-500/15 ring-1 ring-cyan-400/40'
                        : 'bg-slate-800/45 border-slate-700/60 hover:border-slate-600 hover:bg-slate-800/80'
                    }`}
                  >
                    <div className="w-12 h-12 rounded-full overflow-hidden bg-slate-800 mb-2 border border-slate-700 flex items-center justify-center">
                      <img
                        src={sampleUrl}
                        alt={cleanName}
                        className={`w-full h-full object-contain ${
                          col.isAnimated || isSelected ? 'animate-avatar-float' : ''
                        }`}
                      />
                    </div>
                    <span className="text-xs font-bold text-white leading-tight">
                      {cleanName}
                    </span>
                    {col.isAnimated && (
                      <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        <span>{isEnglish ? 'Animated' : 'Animado'}</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Paso 2: Personaje (Cuadrícula Limpia de 3 Columnas) */}
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-cyan-400 mb-3">
              {isEnglish ? '2. Character' : '2. Personaje'}
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              {currentCollection.seeds.map((seed) => {
                const isSeedActive = selectedSeed === seed;
                const seedUrl = `${currentCollection.url}?seed=${encodeURIComponent(seed)}&radius=50`;
                return (
                  <button
                    key={seed}
                    type="button"
                    onClick={() => handleSelectSeed(seed)}
                    className={`relative flex flex-col items-center p-2.5 rounded-2xl border transition-all cursor-pointer ${
                      isSeedActive
                        ? 'bg-cyan-500/15 border-cyan-400 ring-1 ring-cyan-400/40 shadow-md shadow-cyan-500/15'
                        : 'bg-slate-800/45 border-slate-700/70 hover:border-slate-500 hover:bg-slate-800'
                    }`}
                  >
                    {isSeedActive && (
                      <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-cyan-400 rounded-full text-slate-950 flex items-center justify-center shadow-sm">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                    <div className="w-12 h-12 rounded-full overflow-hidden bg-slate-900/80 mb-2">
                      <img
                        src={seedUrl}
                        alt={seed}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-slate-200 truncate w-full text-center">
                      {seed}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Barra Inferior Fija de Acciones */}
        <div className="px-5 py-4 border-t border-slate-800 flex items-center justify-end gap-3 bg-slate-900/95 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {isEnglish ? 'Cancel' : 'Cancelar'}
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2.5 rounded-xl text-xs font-extrabold bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-500/25 hover:brightness-110 active:scale-95 transition-all inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Check className="w-4 h-4 stroke-[2.5]" />
            <span>{isEnglish ? 'Save Avatar' : 'Guardar Avatar'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ModalSelectorAvatar;
