import { useState } from 'react';
import { Target, Minus, Plus, Sparkles, AlertTriangle } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

const DEFAULT_GOAL_LITERS = 300;
const MIN_GOAL_LITERS = 100;
const MAX_GOAL_LITERS = 1500;
const PRESET_GOALS = [200, 300, 450];

const getGoalStorageKey = (systemId) =>
  `hydro_daily_water_goal_${String(systemId || 'default').trim()}`;

const readSavedGoal = (systemId) => {
  try {
    const raw = localStorage.getItem(getGoalStorageKey(systemId));
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= MIN_GOAL_LITERS && parsed <= MAX_GOAL_LITERS) {
      return parsed;
    }
  } catch {
    // Ignorar error de lectura
  }
  return DEFAULT_GOAL_LITERS;
};

export const TarjetaMetaAhorroAgua = ({
  systemId = 'default',
  dailyConsumption = 248,
}) => {
  const { isEnglish } = useLanguage();
  const [goalState, setGoalState] = useState(() => ({
    systemId,
    value: readSavedGoal(systemId),
  }));
  const [showEditor, setShowEditor] = useState(false);

  const goalLiters =
    goalState.systemId === systemId ? goalState.value : readSavedGoal(systemId);

  const updateGoal = (nextValue) => {
    const clamped = Math.max(MIN_GOAL_LITERS, Math.min(MAX_GOAL_LITERS, Math.round(nextValue)));
    setGoalState({ systemId, value: clamped });
    try {
      localStorage.setItem(getGoalStorageKey(systemId), String(clamped));
    } catch {
      // Ignorar error de cuota de almacenamiento
    }
  };

  const consumed = Math.max(0, Math.round(Number(dailyConsumption) || 0));
  const rawRatio = goalLiters > 0 ? consumed / goalLiters : 0;
  const pct = Math.round(rawRatio * 100);
  const barWidth = Math.min(100, pct);
  const diff = goalLiters - consumed;
  const isOver = diff < 0;
  const isWarning = !isOver && pct >= 75;
  const monthlyProjectedSavings = diff > 0 ? diff * 30 : 0;

  const barClass = isOver
    ? 'bg-gradient-to-r from-rose-500 to-red-500'
    : isWarning
    ? 'bg-gradient-to-r from-amber-400 to-orange-500'
    : 'bg-gradient-to-r from-emerald-400 to-cyan-500';

  const badgeClass = isOver
    ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30'
    : isWarning
    ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
    : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30';

  return (
    <div className="liquid-glass p-5 sm:p-6 space-y-4">
      {/* Cabecera */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 dark:bg-emerald-500/20 border border-emerald-400/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Target className="w-5.5 h-5.5" />
          </div>
          <div className="min-w-0">
            <h4 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white truncate">
              {isEnglish ? 'Daily Water Goal' : 'Meta Diaria de Ahorro'}
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate">
              {consumed.toLocaleString()} L / {goalLiters.toLocaleString()} L ({pct}%)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowEditor((prev) => !prev)}
          className="px-3 py-1.5 rounded-xl text-xs font-bold bg-sky-500/12 text-sky-600 dark:text-sky-300 border border-sky-400/25 active:scale-95 transition cursor-pointer shrink-0"
        >
          {showEditor
            ? isEnglish
              ? 'Done'
              : 'Listo'
            : isEnglish
            ? 'Adjust'
            : 'Ajustar'}
        </button>
      </div>

      {/* Barra de progreso */}
      <div className="w-full h-3 rounded-full bg-slate-200 dark:bg-slate-800/90 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barClass}`}
          style={{ width: `${barWidth}%` }}
        />
      </div>

      {/* Estado inteligente y ahorro proyectado */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${badgeClass}`}
        >
          {isOver ? (
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
          )}
          {isOver
            ? isEnglish
              ? `Exceeded by ${Math.abs(diff)} L`
              : `Superada por ${Math.abs(diff)} L`
            : isWarning
            ? isEnglish
              ? `${diff} L left today`
              : `Restan ${diff} L hoy`
            : isEnglish
            ? `Efficient · ${diff} L saved`
            : `Eficiente · ${diff} L disponibles`}
        </span>

        {monthlyProjectedSavings > 0 && (
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
            {isEnglish
              ? `~${monthlyProjectedSavings.toLocaleString()} L/mo saved`
              : `~${monthlyProjectedSavings.toLocaleString()} L/mes ahorrados`}
          </span>
        )}
      </div>

      {/* Editor compacto de meta diaria */}
      {showEditor && (
        <div
          data-no-swipe="true"
          className="pt-3 border-t border-slate-200/80 dark:border-slate-700/60 space-y-3"
        >
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => updateGoal(goalLiters - 25)}
              aria-label={isEnglish ? 'Decrease daily goal' : 'Disminuir meta diaria'}
              className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center justify-center active:scale-95 transition cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>

            <div className="text-center">
              <span className="text-lg font-extrabold text-slate-900 dark:text-white tabular-nums">
                {goalLiters} L
              </span>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {isEnglish ? 'Daily target' : 'Límite diario'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => updateGoal(goalLiters + 25)}
              aria-label={isEnglish ? 'Increase daily goal' : 'Aumentar meta diaria'}
              className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center justify-center active:scale-95 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            {PRESET_GOALS.map((preset) => {
              const active = goalLiters === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => updateGoal(preset)}
                  className={`flex-1 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    active
                      ? 'bg-sky-500 text-white border-sky-500'
                      : 'bg-transparent text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {preset} L
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default TarjetaMetaAhorroAgua;
