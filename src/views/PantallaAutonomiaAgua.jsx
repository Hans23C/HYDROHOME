import { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Hourglass,
  Home,
  Truck,
  Ruler,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Check,
  CalendarClock,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const CAPACITY_STORAGE_KEY = 'hydro_cistern_capacity_map_v1';
const CAPACITY_PRESETS = [1100, 2500, 5000, 10000, 20000];
const SAFETY_RESERVE_PERCENT = 10;

const DAYS_ES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const MONTHS_SHORT_ES = [
  'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
  'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic',
];
const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS_SHORT_EN = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const loadCapacityMap = () => {
  try {
    const raw = localStorage.getItem(CAPACITY_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const saveCapacityMap = (map) => {
  try {
    localStorage.setItem(CAPACITY_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignorar error de almacenamiento
  }
};

const formatEstimatedDate = (daysToAdd, isEnglish) => {
  const target = new Date();
  target.setDate(target.getDate() + Math.max(0, daysToAdd));
  const dayName = isEnglish ? DAYS_EN[target.getDay()] : DAYS_ES[target.getDay()];
  const dayNum = target.getDate();
  const monthShort = isEnglish
    ? MONTHS_SHORT_EN[target.getMonth()]
    : MONTHS_SHORT_ES[target.getMonth()];

  if (isEnglish) {
    return `${dayName}, ${monthShort} ${dayNum}`;
  }
  return `${dayName} ${dayNum} de ${monthShort}`;
};

export const PantallaAutonomiaAgua = ({ onNavigateToServices }) => {
  const {
    activeSystem,
    activeEsp32Enabled,
    esp32Data,
    addToast,
  } = useAuth();
  const { isEnglish } = useLanguage();

  const systemId = activeSystem?.id || 'default-system';
  const systemName = activeSystem?.name || (isEnglish ? 'Main Home' : 'Casa Principal');

  // Capacidad persistida en localStorage por cada vivienda/sistema
  const [capacityMap, setCapacityMap] = useState(() => loadCapacityMap());
  const [isDimensionsOpen, setIsDimensionsOpen] = useState(false);
  const [lengthM, setLengthM] = useState('2.0');
  const [widthM, setWidthM] = useState('2.0');
  const [heightM, setHeightM] = useState('1.5');
  const [dimError, setDimError] = useState('');
  const dimensionsContainerRef = useRef(null);
  const focusTimeoutRef = useRef(null);

  // Al desplegar la calculadora por medidas, desplaza suavemente para que los inputs y el botón queden 100% visibles
  useEffect(() => {
    if (!isDimensionsOpen) return;
    const timer = setTimeout(() => {
      dimensionsContainerRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'end',
      });
    }, 220);
    return () => clearTimeout(timer);
  }, [isDimensionsOpen]);

  useEffect(() => {
    return () => {
      if (focusTimeoutRef.current) clearTimeout(focusTimeoutRef.current);
    };
  }, []);

  const sanitizeDecimalInput = (rawValue) => {
    const cleaned = String(rawValue ?? '').replace(',', '.').replace(/[^0-9.]/g, '');
    const parts = cleaned.split('.');
    if (parts.length <= 1) return cleaned;
    return `${parts[0]}.${parts.slice(1).join('')}`;
  };

  const defaultCapacity =
    Number(activeSystem?.capacity) > 0 ? Number(activeSystem.capacity) : 5000;
  const savedCapacity = Number(capacityMap[systemId]);
  const capacidadTotalLitros =
    Number.isFinite(savedCapacity) && savedCapacity > 0
      ? savedCapacity
      : defaultCapacity;

  // Nivel actual del sensor (ESP32 en vivo si está enlazado, o telemetría del sistema activo)
  const rawLevel =
    activeEsp32Enabled && typeof esp32Data?.level === 'number'
      ? esp32Data.level
      : (activeSystem?.level ?? 0.68);
  const numericLevel = Number(rawLevel);
  const normalizedFraction = Number.isFinite(numericLevel)
    ? numericLevel > 1
      ? numericLevel / 100
      : numericLevel
    : 0;
  const nivelActualPorcentaje = Math.round(
    Math.max(0, Math.min(1, normalizedFraction)) * 100
  );

  // Promedio de consumo diario seguro (>= 1 L/día para evitar división por cero, NaN o negativos)
  const rawDailyConsumption = Number(activeSystem?.dailyConsumption);
  const consumoPromedioDiarioLitros =
    Number.isFinite(rawDailyConsumption) && rawDailyConsumption > 0
      ? Math.max(1, Math.round(rawDailyConsumption))
      : 248;

  // Motor de cálculo exacto con 10% de reserva mínima de fondo para protección de bomba
  const autonomia = useMemo(() => {
    const porcentajeUtil = Math.max(0, nivelActualPorcentaje - SAFETY_RESERVE_PERCENT);
    const litrosUtiles = Math.max(
      0,
      Math.round(capacidadTotalLitros * (porcentajeUtil / 100))
    );
    const rawDays =
      consumoPromedioDiarioLitros > 0
        ? litrosUtiles / consumoPromedioDiarioLitros
        : 0;
    const diasRestantes = Number.isFinite(rawDays)
      ? Math.max(0, Math.floor(rawDays))
      : 0;
    const fechaEstimada = formatEstimatedDate(diasRestantes, isEnglish);

    let status;
    if (diasRestantes > 7) {
      status = {
        key: 'good',
        label: isEnglish ? 'Sufficient Reserve' : 'Reserva Suficiente',
        badgeClass:
          'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
        numberClass: 'text-emerald-600 dark:text-emerald-400',
        barClass: 'from-cyan-400 to-emerald-400',
        Icon: ShieldCheck,
      };
    } else if (diasRestantes >= 3) {
      status = {
        key: 'warn',
        label: isEnglish ? 'Plan refill soon' : 'Planea tu recarga',
        badgeClass:
          'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
        numberClass: 'text-amber-600 dark:text-amber-400',
        barClass: 'from-amber-400 to-orange-400',
        Icon: CalendarClock,
      };
    } else {
      status = {
        key: 'critical',
        label: isEnglish ? 'Critical · Order water' : 'Nivel Crítico',
        badgeClass:
          'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
        numberClass: 'text-rose-600 dark:text-rose-400',
        barClass: 'from-rose-500 to-orange-500',
        Icon: AlertTriangle,
      };
    }

    return {
      porcentajeUtil,
      litrosUtiles,
      diasRestantes,
      fechaEstimada,
      status,
    };
  }, [capacidadTotalLitros, nivelActualPorcentaje, consumoPromedioDiarioLitros, isEnglish]);

  // Vista previa en vivo de la calculadora por medidas (Largo × Ancho × Alto × 1000)
  const previewCalculatedLiters = useMemo(() => {
    const l = parseFloat(String(lengthM).replace(',', '.'));
    const w = parseFloat(String(widthM).replace(',', '.'));
    const h = parseFloat(String(heightM).replace(',', '.'));
    if (!Number.isFinite(l) || !Number.isFinite(w) || !Number.isFinite(h)) return 0;
    if (l <= 0 || w <= 0 || h <= 0) return 0;
    return Math.round(l * w * h * 1000);
  }, [lengthM, widthM, heightM]);

  const applyCapacityLiters = (nextLiters, showFeedback = true) => {
    const clean = Math.max(200, Math.min(200000, Math.round(nextLiters)));
    const nextMap = { ...capacityMap, [systemId]: clean };
    setCapacityMap(nextMap);
    saveCapacityMap(nextMap);
    setDimError('');

    if (showFeedback) {
      addToast?.({
        title: isEnglish ? 'Capacity Updated' : 'Capacidad Actualizada',
        message: isEnglish
          ? `${systemName} calibrated to ${clean.toLocaleString('en-US')} L.`
          : `${systemName} calibrada a ${clean.toLocaleString('es-MX')} L.`,
        variant: 'success',
        duration: 3200,
        force: true,
      });
    }
  };

  const handleInputFocus = (e) => {
    const inputEl = e.currentTarget;
    if (focusTimeoutRef.current) clearTimeout(focusTimeoutRef.current);
    focusTimeoutRef.current = setTimeout(() => {
      inputEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 260);
  };

  const handleApplyDimensions = (e) => {
    e.preventDefault();
    if (previewCalculatedLiters < 200) {
      setDimError(
        isEnglish
          ? 'Enter valid positive measurements in meters (e.g. 2.0 × 2.0 × 1.5).'
          : 'Ingresa medidas válidas en metros (ej. 2.0 × 2.0 × 1.5).'
      );
      return;
    }
    if (previewCalculatedLiters > 200000) {
      setDimError(
        isEnglish
          ? 'Maximum supported capacity is 200,000 L. Check your measurements in meters.'
          : 'La capacidad máxima admitida es 200,000 L. Verifica tus medidas en metros.'
      );
      return;
    }
    setDimError('');
    applyCapacityLiters(previewCalculatedLiters, true);
    setIsDimensionsOpen(false);
  };

  const StatusIcon = autonomia.status.Icon;
  const locale = isEnglish ? 'en-US' : 'es-MX';

  return (
    <div className="flex-1 flex flex-col bg-slate-50 dark:bg-[#07131F] rounded-t-[36px] px-4 sm:px-6 pt-5 pb-[calc(env(safe-area-inset-bottom,0px)+112px)] shadow-xl transition-colors space-y-4">
      {/* ============================================================== */}
      {/* 1. TARJETA PRINCIPAL LIMPIA Y BIEN PROPORCIONADA               */}
      {/* ============================================================== */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24 }}
        className="rounded-3xl p-4 sm:p-5 bg-white dark:bg-[#0D1E31] border border-slate-200/80 dark:border-cyan-500/25 shadow-md relative overflow-hidden"
      >
        {/* Resplandor ambiental discreto */}
        <div
          aria-hidden="true"
          className="absolute -right-10 -top-10 w-32 h-32 rounded-full bg-cyan-400/10 blur-2xl pointer-events-none"
        />

        {/* Fila superior en una sola línea: Vivienda activa (izq) + Estado (der) */}
        <div className="relative z-10 flex items-center justify-between gap-2 mb-5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 max-w-[55%] min-w-0">
            <Home className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
            <span className="truncate">{systemName}</span>
          </span>

          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border shrink-0 whitespace-nowrap ${autonomia.status.badgeClass}`}
          >
            <StatusIcon className="w-3.5 h-3.5 shrink-0" />
            <span>{autonomia.status.label}</span>
          </span>
        </div>

        {/* Bloque central equilibrado con aire visual */}
        <div className="relative z-10 text-center my-4">
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium inline-flex items-center justify-center gap-1.5">
            <Hourglass className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
            <span>
              {isEnglish
                ? 'How many days will the water last?'
                : '¿Para cuántos días alcanza el agua?'}
            </span>
          </p>

          <div
            className={`text-4xl font-extrabold tracking-tight my-1 tabular-nums leading-tight ${autonomia.status.numberClass}`}
          >
            {autonomia.diasRestantes >= 1
              ? `~${autonomia.diasRestantes} ${
                  isEnglish
                    ? autonomia.diasRestantes === 1
                      ? 'day'
                      : 'days'
                    : autonomia.diasRestantes === 1
                    ? 'día'
                    : 'días'
                }`
              : isEnglish
              ? 'Less than 1 day'
              : 'Menos de 1 día'}
          </div>

          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
            {autonomia.diasRestantes >= 1 ? (
              <>
                {isEnglish ? 'Until ' : 'Hasta el '}
                <span className="font-bold text-cyan-600 dark:text-cyan-400">
                  {autonomia.fechaEstimada}
                </span>
              </>
            ) : autonomia.litrosUtiles > 0 ? (
              isEnglish
                ? `~${autonomia.litrosUtiles.toLocaleString(locale)} L usable left (under 24h)`
                : `Te quedan ~${autonomia.litrosUtiles.toLocaleString(locale)} L útiles (menos de 24 h)`
            ) : isEnglish ? (
              'Usable reserve depleted'
            ) : (
              'Reserva útil agotada'
            )}
          </p>
        </div>

        {/* Barra de nivel + nota centrada en una sola línea */}
        <div className="relative z-10 mt-4">
          <div className="flex items-center justify-between text-[11px] font-semibold mb-1.5">
            <span className="text-slate-500 dark:text-slate-400">
              {isEnglish ? 'Current level' : 'Nivel actual'}
            </span>
            <span className="font-mono text-cyan-600 dark:text-cyan-400 font-bold">
              {nivelActualPorcentaje}% · {autonomia.porcentajeUtil}% {isEnglish ? 'usable' : 'útil'}
            </span>
          </div>

          <div className="relative h-3 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${nivelActualPorcentaje}%` }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
              className={`h-full rounded-full bg-gradient-to-r ${autonomia.status.barClass}`}
            />
            <div
              title={isEnglish ? '10% minimum safety reserve' : '10% reserva mínima de seguridad'}
              className="absolute top-0 bottom-0 left-[10%] w-[2px] bg-white/85 dark:bg-slate-950/85"
            />
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center mt-2">
            {isEnglish
              ? 'Includes 10% minimum safety reserve'
              : 'Incluye 10% de reserva mínima de seguridad'}
          </p>
        </div>

        {/* 3 Mini-Tarjetas Inferiores Compactas */}
        <div className="relative z-10 grid grid-cols-3 gap-2.5 mt-5">
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#07131F]/80 border border-slate-200/70 dark:border-slate-800 text-center min-w-0">
            <span className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide truncate">
              {isEnglish ? 'Cistern' : 'Cisterna'}
            </span>
            <span className="block font-mono text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white mt-0.5 tabular-nums whitespace-nowrap">
              {nivelActualPorcentaje}%
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#07131F]/80 border border-slate-200/70 dark:border-slate-800 text-center min-w-0">
            <span className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide truncate">
              {isEnglish ? 'Usable' : 'Útiles hoy'}
            </span>
            <span className="block font-mono text-xs sm:text-sm font-extrabold text-cyan-600 dark:text-cyan-400 mt-0.5 tabular-nums whitespace-nowrap">
              ~{autonomia.litrosUtiles.toLocaleString(locale)} L
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#07131F]/80 border border-slate-200/70 dark:border-slate-800 text-center min-w-0">
            <span className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide truncate">
              {isEnglish ? 'Daily Avg' : 'Consumo'}
            </span>
            <span className="block font-mono text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white mt-0.5 tabular-nums whitespace-nowrap">
              ~{consumoPromedioDiarioLitros.toLocaleString(locale)} L/d
            </span>
          </div>
        </div>
      </motion.section>

      {/* ============================================================== */}
      {/* 2. BOTÓN ESTILIZADO Y COMPACTO: SOLICITAR PIPA DE AGUA         */}
      {/* ============================================================== */}
      <motion.button
        whileTap={{ scale: 0.98 }}
        type="button"
        onClick={onNavigateToServices}
        className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-md shadow-cyan-500/20 flex items-center justify-between gap-3 transition-all cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0 text-left">
          <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
            <Truck className="w-5 h-5 shrink-0" />
          </div>
          <div className="min-w-0">
            <span className="block text-sm font-bold leading-tight">
              {isEnglish ? 'Request Water Delivery' : 'Solicitar Pipa de Agua'}
            </span>
            <span className="block text-[11px] text-cyan-100/90 leading-snug mt-0.5">
              {isEnglish ? 'Schedule delivery for your home' : 'Programar entrega para tu vivienda'}
            </span>
          </div>
        </div>

        <ChevronRight className="w-4 h-4 opacity-90 shrink-0" />
      </motion.button>

      {/* ============================================================== */}
      {/* 3. TARJETA COMPACTA: CAPACIDAD DE CISTERNA                     */}
      {/* ============================================================== */}
      <section className="rounded-3xl p-4 sm:p-5 bg-white dark:bg-[#0D1E31] border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
              {isEnglish ? 'Cistern Capacity' : 'Capacidad de Cisterna'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              {isEnglish ? 'Select your tank size' : 'Selecciona el tamaño de tu depósito'}
            </p>
          </div>
          <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-xl bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 shrink-0">
            {capacidadTotalLitros.toLocaleString(locale)} L
          </span>
        </div>

        {/* Cuadrícula uniforme de Presets */}
        <div className="grid grid-cols-3 gap-2">
          {CAPACITY_PRESETS.map((liters) => {
            const isSelected = capacidadTotalLitros === liters;
            return (
              <button
                key={liters}
                type="button"
                onClick={() => applyCapacityLiters(liters, true)}
                className={`py-2 px-2.5 rounded-xl font-mono text-xs font-semibold border transition cursor-pointer active:scale-95 flex items-center justify-center gap-1 ${
                  isSelected
                    ? 'bg-cyan-500 text-slate-950 border-cyan-400 font-bold shadow-sm shadow-cyan-500/20'
                    : 'bg-slate-50 dark:bg-[#07131F] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-cyan-500/50'
                }`}
              >
                {isSelected && <Check className="w-3.5 h-3.5 stroke-[3] shrink-0" />}
                <span>{liters.toLocaleString(locale)} L</span>
              </button>
            );
          })}
        </div>

        {/* Desplegable discreto: Calcular por medidas (L × A × H) */}
        <div
          ref={dimensionsContainerRef}
          className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 scroll-mb-28"
        >
          <button
            type="button"
            onClick={() => {
              setIsDimensionsOpen((prev) => !prev);
              setDimError('');
            }}
            aria-expanded={isDimensionsOpen}
            className="w-full py-1 px-0.5 flex items-center justify-between gap-2 text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:text-cyan-500 transition cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Ruler className="w-3.5 h-3.5 shrink-0" />
              <span>
                {isEnglish
                  ? 'Calculate by dimensions (L × W × H)'
                  : 'Calcular por medidas (L × A × H)'}
              </span>
            </span>
            {isDimensionsOpen ? (
              <ChevronUp className="w-4 h-4 shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 shrink-0" />
            )}
          </button>

          <AnimatePresence>
            {isDimensionsOpen && (
              <motion.form
                noValidate
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                onSubmit={handleApplyDimensions}
                className="overflow-hidden"
              >
                <div className="pt-3 space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label
                        htmlFor="autonomy-length-m"
                        className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1"
                      >
                        {isEnglish ? 'Length (m)' : 'Largo (m)'}
                      </label>
                      <input
                        id="autonomy-length-m"
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        value={lengthM}
                        onFocus={handleInputFocus}
                        onChange={(e) => {
                          setLengthM(sanitizeDecimalInput(e.target.value));
                          if (dimError) setDimError('');
                        }}
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-[#07131F] border border-slate-200 dark:border-slate-700 text-base sm:text-sm font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                        placeholder="2.0"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="autonomy-width-m"
                        className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1"
                      >
                        {isEnglish ? 'Width (m)' : 'Ancho (m)'}
                      </label>
                      <input
                        id="autonomy-width-m"
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        value={widthM}
                        onFocus={handleInputFocus}
                        onChange={(e) => {
                          setWidthM(sanitizeDecimalInput(e.target.value));
                          if (dimError) setDimError('');
                        }}
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-[#07131F] border border-slate-200 dark:border-slate-700 text-base sm:text-sm font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                        placeholder="2.0"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="autonomy-height-m"
                        className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1"
                      >
                        {isEnglish ? 'Height (m)' : 'Alto (m)'}
                      </label>
                      <input
                        id="autonomy-height-m"
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        value={heightM}
                        onFocus={handleInputFocus}
                        onChange={(e) => {
                          setHeightM(sanitizeDecimalInput(e.target.value));
                          if (dimError) setDimError('');
                        }}
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-[#07131F] border border-slate-200 dark:border-slate-700 text-base sm:text-sm font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                        placeholder="1.5"
                      />
                    </div>
                  </div>

                  {dimError && (
                    <p className="text-xs font-semibold text-rose-500">{dimError}</p>
                  )}

                  <div className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/25">
                    <div>
                      <span className="block text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                        {isEnglish ? 'Calculated volume:' : 'Capacidad calculada:'}
                      </span>
                      <span className="font-mono text-sm font-extrabold text-cyan-700 dark:text-cyan-300 tabular-nums">
                        {previewCalculatedLiters.toLocaleString(locale)} L
                      </span>
                    </div>

                    <button
                      type="submit"
                      className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-sm active:scale-95 transition cursor-pointer shrink-0"
                    >
                      {isEnglish ? 'Apply capacity' : 'Aplicar capacidad'}
                    </button>
                  </div>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </section>
    </div>
  );
};

export default PantallaAutonomiaAgua;
