import { useId } from 'react';
import { motion } from 'motion/react';
import { useLanguage } from '../../context/LanguageContext';

const MAX_PRESSURE_BAR = 5.0;

const clampPressure = (val) => {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(MAX_PRESSURE_BAR, num));
};

/**
 * Ilustración SVG a color de manómetro analógico/digital con carátula iluminada
 */
const IconoManometroColor = ({ ratio }) => {
  const uid = useId().replace(/:/g, '');
  const needleAngle = -115 + ratio * 230;

  return (
    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-100 via-cyan-100 to-emerald-100 dark:from-blue-600/25 dark:via-cyan-500/20 dark:to-emerald-500/25 border border-cyan-400/35 flex items-center justify-center shrink-0 shadow-xs">
      <svg viewBox="0 0 40 40" className="w-8 h-8" aria-hidden="true">
        <defs>
          <linearGradient id={`bezelGrad-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="55%" stopColor="#06B6D4" />
            <stop offset="100%" stopColor="#10B981" />
          </linearGradient>
          <linearGradient id={`dialFace-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#E0F2FE" />
          </linearGradient>
          <linearGradient id={`scaleGrad-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="55%" stopColor="#06B6D4" />
            <stop offset="100%" stopColor="#10B981" />
          </linearGradient>
        </defs>

        {/* Conector inferior del manómetro */}
        <rect x="17" y="31.5" width="6" height="4.5" rx="1.5" fill="#0284C7" />

        {/* Bisel exterior degradado azul rey → cian → esmeralda */}
        <circle cx="20" cy="19" r="14" fill={`url(#bezelGrad-${uid})`} />

        {/* Carátula iluminada */}
        <circle cx="20" cy="19" r="10.8" fill={`url(#dialFace-${uid})`} />

        {/* Arco de escala de color */}
        <path
          d="M12.2 22.8A8.6 8.6 0 1 1 27.8 22.8"
          fill="none"
          stroke={`url(#scaleGrad-${uid})`}
          strokeWidth="2.8"
          strokeLinecap="round"
        />

        {/* Mini pantalla digital inferior */}
        <rect x="15.2" y="23.8" width="9.6" height="3.2" rx="1.2" fill="#0F172A" fillOpacity="0.82" />
        <rect x="17" y="25" width="6" height="0.9" rx="0.45" fill="#38BDF8" />

        {/* Aguja indicadora animada */}
        <motion.g
          initial={false}
          animate={{ rotate: needleAngle }}
          transition={{ type: 'spring', stiffness: 150, damping: 18 }}
          style={{ transformOrigin: '20px 19px' }}
        >
          <line
            x1="20"
            y1="19"
            x2="20"
            y2="11.2"
            stroke="#F97316"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </motion.g>

        {/* Eje central */}
        <circle cx="20" cy="19" r="2.5" fill="#1E3A8A" />
        <circle cx="20" cy="19" r="1" fill="#BAE6FD" />
      </svg>
    </div>
  );
};

export const TarjetaPresionHidraulica = ({
  pumpActive = false,
  pressure = 0.0,
  esp32Enabled = false,
  esp32Online = false,
  sensorCode = 'ESP32-PRES-01',
}) => {
  const { isEnglish } = useLanguage();

  const hasNumericPressure = typeof pressure === 'number' && Number.isFinite(pressure);
  const presionActual = pumpActive && hasNumericPressure ? clampPressure(pressure) : 0.0;
  const ratio = presionActual / MAX_PRESSURE_BAR;
  const percent = Math.round(ratio * 100);

  // Estado claro y humano según lectura real
  const getPressureStatus = () => {
    if (!pumpActive || presionActual <= 0.05) {
      return {
        label: isEnglish ? 'Idle · No active pressure' : 'Reposo · Sin presión activa',
        textClass: 'text-slate-500 dark:text-slate-400',
        valueClass: 'text-slate-800 dark:text-slate-100',
        dotClass: 'bg-sky-400',
        activeZone: 'low',
      };
    }

    if (presionActual < 1.5) {
      return {
        label: isEnglish ? 'Low Pressure' : 'Presión Baja',
        textClass: 'text-amber-600 dark:text-amber-400',
        valueClass: 'text-amber-600 dark:text-amber-400',
        dotClass: 'bg-amber-400',
        activeZone: 'low',
      };
    }

    if (presionActual <= 3.8) {
      return {
        label: isEnglish ? 'Optimal Pressure' : 'Presión Óptima',
        textClass: 'text-emerald-600 dark:text-emerald-400',
        valueClass: 'text-cyan-600 dark:text-cyan-400',
        dotClass: 'bg-emerald-400',
        activeZone: 'optimal',
      };
    }

    return {
      label: isEnglish ? 'High Pressure' : 'Presión Alta',
      textClass: 'text-rose-600 dark:text-rose-400',
      valueClass: 'text-rose-600 dark:text-rose-400',
      dotClass: 'bg-rose-500',
      activeZone: 'high',
    };
  };

  const status = getPressureStatus();
  const connectionText =
    esp32Enabled && !esp32Online
      ? isEnglish
        ? 'Reconnecting'
        : 'Reconectando'
      : isEnglish
      ? 'Online'
      : 'En línea';

  return (
    <div className="liquid-glass p-5 sm:p-6 overflow-hidden space-y-5">
      {/* 1. Encabezado Limpio */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <IconoManometroColor ratio={ratio} />

          <div className="min-w-0">
            <h4 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white truncate leading-tight">
              {isEnglish ? 'Hydraulic Pressure' : 'Presión Hidráulica'}
            </h4>
            <p className={`text-xs sm:text-sm font-semibold truncate mt-0.5 ${status.textClass}`}>
              {status.label}
            </p>
          </div>
        </div>

        {/* Lectura principal limpia (sin PSI secundario) */}
        <div className="flex items-baseline gap-1 shrink-0">
          <span
            className={`font-mono text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums ${status.valueClass}`}
          >
            {presionActual.toFixed(1)}
          </span>
          <span className="font-mono text-xs sm:text-sm font-bold text-slate-500 dark:text-slate-400">
            bar
          </span>
        </div>
      </div>

      {/* 2. Única Barra Horizontal Intuitiva de Estado */}
      <div className="space-y-2.5 pt-1">
        <div className="relative h-3 w-full rounded-full overflow-visible bg-slate-200 dark:bg-slate-800/90">
          {/* Zonas de color: Baja · Óptima · Alta */}
          <div className="absolute inset-0 rounded-full overflow-hidden flex">
            <div className="w-[30%] h-full bg-gradient-to-r from-slate-400/75 to-sky-400/85" />
            <div className="w-[46%] h-full bg-gradient-to-r from-cyan-400 to-emerald-400" />
            <div className="w-[24%] h-full bg-gradient-to-r from-amber-400 to-rose-500" />
          </div>

          {/* Indicador deslizante en tiempo real */}
          <motion.div
            initial={false}
            animate={{ left: `${percent}%` }}
            transition={{ type: 'spring', stiffness: 170, damping: 20 }}
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-white dark:bg-slate-950 border-[3px] border-cyan-500 shadow-md"
          />
        </div>

        {/* 3 Etiquetas claras y directas */}
        <div className="flex items-center justify-between text-xs">
          <span
            className={`font-semibold ${
              status.activeZone === 'low' && pumpActive
                ? 'text-amber-600 dark:text-amber-400 font-bold'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {isEnglish ? 'Low' : 'Baja'}
          </span>

          <span className="font-bold text-emerald-600 dark:text-emerald-400">
            {isEnglish ? 'Optimal' : 'Óptima'}
          </span>

          <span
            className={`font-semibold ${
              status.activeZone === 'high'
                ? 'text-rose-600 dark:text-rose-400 font-bold'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {isEnglish ? 'High' : 'Alta'}
          </span>
        </div>
      </div>

      {/* 3. Pie Compacto en Una Sola Línea */}
      <div className="pt-2.5 border-t border-slate-200/80 dark:border-sky-400/15 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-2 font-mono text-[11px] sm:text-xs font-semibold">
          <span className={`w-2 h-2 rounded-full ${status.dotClass} shrink-0`} />
          <span>
            {sensorCode} · {connectionText}
          </span>
        </span>
      </div>
    </div>
  );
};

export default TarjetaPresionHidraulica;
