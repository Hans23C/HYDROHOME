import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronLeft,
  Power,
  Timer,
  CalendarClock,
  ShieldCheck,
  Plus,
  Trash2,
  X,
  AlertTriangle,
  Droplets,
  Sprout,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { NordToast } from '../nord/NordToast';
import {
  WEEKDAYS_ORDER,
  TIMER_PRESETS_MINUTES,
  formatCountdown,
  formatTime12h,
} from '../../utils/controlBombaStorage';

const DAY_LABELS_ES = {
  1: 'L',
  2: 'M',
  3: 'X',
  4: 'J',
  5: 'V',
  6: 'S',
  0: 'D',
};

const DAY_LABELS_EN = {
  1: 'M',
  2: 'T',
  3: 'W',
  4: 'T',
  5: 'F',
  6: 'S',
  0: 'S',
};

const SwitchToggle = ({ checked, onChange, ariaLabel, activeTone = 'cyan' }) => {
  const activeBg =
    activeTone === 'emerald'
      ? 'bg-emerald-500'
      : 'bg-gradient-to-r from-cyan-500 to-blue-600';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={onChange}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
        checked ? activeBg : 'bg-slate-300 dark:bg-slate-700'
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
          checked ? 'translate-x-4.5' : 'translate-x-1'
        }`}
      />
    </button>
  );
};

export const PanelControlBombaInteligente = ({
  isOpen,
  onClose,
  systemName,
  pumpActive,
  pressure,
  cisternLevel,
  esp32Busy,
  config,
  remainingSeconds,
  blockAlert,
  onTogglePump,
  onStartTimer,
  onCancelTimer,
  onToggleSchedule,
  onAddSchedule,
  onDeleteSchedule,
  onToggleProtection,
}) => {
  const { toasts, removeToast, notificacionesActivas } = useAuth();
  const { isEnglish, t } = useLanguage();
  const dayLabels = isEnglish ? DAY_LABELS_EN : DAY_LABELS_ES;

  const [isAddingSchedule, setIsAddingSchedule] = useState(false);
  const [formPreset, setFormPreset] = useState('fillTank');
  const [formName, setFormName] = useState('');
  const [formTime, setFormTime] = useState('07:00');
  const [formDuration, setFormDuration] = useState(15);
  const [formDays, setFormDays] = useState([1, 2, 3, 4, 5, 6, 0]);

  const scrollContainerRef = useRef(null);
  const addFormRef = useRef(null);
  const nameInputRef = useRef(null);

  const resetForm = useCallback(() => {
    setFormPreset('fillTank');
    setFormName('');
    setFormTime('07:00');
    setFormDuration(15);
    setFormDays([1, 2, 3, 4, 5, 6, 0]);
  }, []);

  const handleClose = useCallback(() => {
    setIsAddingSchedule(false);
    resetForm();
    onClose();
  }, [onClose, resetForm]);

  // Bloquear scroll del documento de fondo mientras el panel está abierto
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  // Tecla Escape: primero cierra el formulario si está abierto; si no, cierra el panel
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      if (isAddingSchedule) {
        setIsAddingSchedule(false);
        resetForm();
      } else {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isAddingSchedule, handleClose, resetForm]);

  // Al abrir el formulario "+ Agregar", desplazarlo suavemente a la vista
  useEffect(() => {
    if (!isAddingSchedule) return undefined;
    const timerId = setTimeout(() => {
      addFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 120);
    return () => clearTimeout(timerId);
  }, [isAddingSchedule]);

  const handleOpenAddForm = () => {
    resetForm();
    setIsAddingSchedule(true);
  };

  const handleSelectPreset = (preset) => {
    setFormPreset(preset);
    setFormName('');
    if (preset === 'irrigation') {
      setFormTime('07:30');
      setFormDuration(10);
      setFormDays([1, 3, 5]);
    } else {
      setFormTime('07:00');
      setFormDuration(15);
      setFormDays([1, 2, 3, 4, 5, 6, 0]);
    }
  };

  const handleToggleDay = (dayNumber) => {
    setFormDays((prev) => {
      if (prev.includes(dayNumber)) {
        if (prev.length === 1) return prev;
        return prev.filter((d) => d !== dayNumber);
      }
      return [...prev, dayNumber];
    });
  };

  const handleSaveSchedule = (event) => {
    event.preventDefault();
    const trimmedName = formName.trim();
    const isUsingPresetName = trimmedName.length === 0;
    const resolvedName = isUsingPresetName
      ? formPreset === 'irrigation'
        ? t('pump.schedules.presetIrrigation')
        : t('pump.schedules.presetFill')
      : trimmedName;
    const validTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(String(formTime || ''))
      ? formTime
      : '07:00';
    const validDuration = TIMER_PRESETS_MINUTES.includes(Number(formDuration))
      ? Number(formDuration)
      : 15;
    const validDays =
      Array.isArray(formDays) && formDays.length > 0
        ? [...formDays]
        : [1, 2, 3, 4, 5, 6, 0];

    onAddSchedule({
      presetKey: isUsingPresetName ? formPreset : null,
      name: resolvedName,
      time: validTime,
      duration: validDuration,
      days: validDays,
    });
    setIsAddingSchedule(false);
    resetForm();
  };

  const getScheduleDisplayName = (schedule) => {
    if (schedule.presetKey === 'fillTank') return t('pump.schedules.presetFill');
    if (schedule.presetKey === 'irrigation') return t('pump.schedules.presetIrrigation');
    return schedule.name;
  };

  const eligibleToasts = Array.isArray(toasts)
    ? notificacionesActivas
      ? toasts
      : toasts.filter((toast) => toast.force)
    : [];
  const activeToast =
    eligibleToasts.length > 0 ? eligibleToasts[eligibleToasts.length - 1] : null;

  const timerDurationSec = (config?.timer?.durationMinutes || 0) * 60;
  const timerProgress =
    timerDurationSec > 0 && remainingSeconds > 0
      ? Math.min(100, Math.max(0, (remainingSeconds / timerDurationSec) * 100))
      : 0;
  const activeTimerMinutes =
    remainingSeconds > 0 ? config?.timer?.durationMinutes : null;
  const isCisternLow = typeof cisternLevel === 'number' && cisternLevel < 0.2;
  const cisternPercent = Math.round((Number(cisternLevel) || 0) * 100);
  const heroPressureLabel = pumpActive
    ? pressure !== null && typeof pressure === 'number'
      ? `${pressure.toFixed(1)} bar`
      : '12V'
    : '0.0 bar';

  const heroStatusTitle = pumpActive
    ? isEnglish
      ? 'Pump Active'
      : 'Bomba Encendida'
    : isEnglish
    ? 'Pump Idle'
    : 'Bomba en Reposo';

  const dynamicNamePlaceholder =
    formPreset === 'irrigation'
      ? t('pump.schedules.presetIrrigation')
      : t('pump.schedules.presetFill');

  const modalContent = (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="smart-pump-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={handleClose}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm sm:p-4"
        >
          <motion.div
            key="smart-pump-sheet"
            role="dialog"
            aria-modal="true"
            aria-label={t('pump.panel.title')}
            initial={{ y: 28, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 24, opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full sm:max-w-[460px] h-[100dvh] sm:h-[min(840px,90dvh)] bg-slate-50 dark:bg-[#07131F] sm:rounded-[36px] sm:border sm:border-slate-200/80 sm:dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Cabecera limpia con botón de regreso y safe-area-top */}
            <div className="shrink-0 bg-white dark:bg-[#0B1726] border-b border-slate-200/80 dark:border-slate-800/80 px-4 sm:px-5 pt-[max(env(safe-area-inset-top,0px),14px)] pb-3 flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleClose}
                aria-label={t('pump.panel.back')}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 transition cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-4.5 h-4.5" />
              </button>
              <div className="min-w-0 flex-1">
                <h2 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white leading-tight truncate">
                  {t('pump.panel.title')}
                </h2>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                  {systemName || 'HydroHome'}
                </p>
              </div>
            </div>

            {/* Notificación flotante visible dentro del panel (evita quedar oculta bajo z-50) */}
            <div
              aria-live="polite"
              className="pointer-events-none absolute top-[calc(env(safe-area-inset-top,0px)+60px)] left-3 right-3 z-30 flex justify-center"
            >
              <AnimatePresence mode="wait">
                {activeToast && (
                  <NordToast
                    key={activeToast.id}
                    {...activeToast}
                    onDismiss={removeToast}
                  />
                )}
              </AnimatePresence>
            </div>

            {/* Contenido principal con scroll táctil contenido y safe-area-bottom */}
            <div
              ref={scrollContainerRef}
              className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y no-scrollbar px-4 sm:px-5 pt-5 pb-[calc(env(safe-area-inset-bottom,0px)+112px)] space-y-5"
            >
              {/* ============================================================ */}
              {/* TARJETA SUPERIOR DE CONTROL ESTILIZADA Y LIGERA               */}
              {/* ============================================================ */}
              <section
                className={`rounded-2xl border p-4 shadow-xs transition-colors ${
                  pumpActive
                    ? 'bg-gradient-to-br from-[#FFF8F0] to-white dark:from-amber-950/25 dark:to-[#0F2234] border-amber-200/80 dark:border-amber-800/40'
                    : 'bg-white dark:bg-[#0F2234] border-slate-200/80 dark:border-slate-800/80'
                }`}
              >
                {/* Encabezado compacto */}
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                        pumpActive
                          ? 'bg-amber-500/15 dark:bg-amber-500/20 text-amber-500'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                      }`}
                    >
                      <Power className="w-5 h-5" />
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white leading-tight truncate">
                        {heroStatusTitle}
                      </p>
                      <p
                        className={`mt-0.5 text-xs font-semibold tabular-nums truncate ${
                          isCisternLow
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-cyan-600 dark:text-cyan-400'
                        }`}
                      >
                        {heroPressureLabel} · {t('home.cistern')} {cisternPercent}%
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                      pumpActive
                        ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        pumpActive ? 'bg-amber-500 animate-pulse' : 'bg-slate-400'
                      }`}
                    />
                    {pumpActive ? t('pump.panel.statusOn') : t('pump.panel.statusOff')}
                  </span>
                </div>

                {/* Botón principal más delgado, elegante y proporcionado */}
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={onTogglePump}
                  disabled={esp32Busy}
                  className={`w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60 ${
                    pumpActive
                      ? 'bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/15 dark:hover:bg-rose-500/25 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-500/35 shadow-sm shadow-rose-500/10'
                      : 'bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-600 hover:to-cyan-600 text-white shadow-md shadow-cyan-500/20'
                  }`}
                >
                  <Power className="w-4 h-4" />
                  <span>
                    {pumpActive ? t('home.turnOffPump') : t('home.turnOnPump')}
                  </span>
                </motion.button>
              </section>

              {/* Aviso breve de protección si se bloqueó un arranque */}
              <AnimatePresence>
                {blockAlert && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    role="alert"
                    className="px-3.5 py-2.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 flex items-center gap-2 text-xs font-semibold"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span className="truncate">{blockAlert}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* ============================================================ */}
              {/* BLOQUE 1: TEMPORIZADOR RÁPIDO ("APAGADO AUTOMÁTICO")          */}
              {/* ============================================================ */}
              <section className="rounded-2xl bg-white dark:bg-[#0F2234] border border-slate-200/80 dark:border-slate-800/80 p-4 shadow-xs space-y-3.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-[#FFF4E6] dark:bg-amber-950/50 text-amber-500 flex items-center justify-center shrink-0">
                    <Timer className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                      {t('pump.timer.title')}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {t('pump.timer.subtitle')}
                    </p>
                  </div>
                </div>

                {/* 4 botones más finos y estilizados */}
                <div className="grid grid-cols-4 gap-2">
                  {TIMER_PRESETS_MINUTES.map((mins) => {
                    const isSelected = activeTimerMinutes === mins;
                    return (
                      <motion.button
                        key={mins}
                        whileTap={{ scale: 0.95 }}
                        type="button"
                        disabled={esp32Busy}
                        onClick={() => onStartTimer(mins)}
                        className={`py-2 px-1.5 rounded-xl text-xs font-semibold transition cursor-pointer disabled:opacity-60 ${
                          isSelected
                            ? 'bg-[#FF5B22] text-white shadow-sm shadow-[#FF5B22]/25'
                            : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-amber-950/30 hover:text-amber-600 dark:hover:text-amber-400'
                        }`}
                      >
                        {t('pump.timer.min', { n: mins })}
                      </motion.button>
                    );
                  })}
                </div>

                {/* Cuenta regresiva clara con botón Cancelar */}
                <AnimatePresence>
                  {remainingSeconds > 0 && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="p-3 rounded-xl bg-[#FFF7ED] dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 space-y-2">
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              <span className="truncate">
                                {config?.timer?.label || t('pump.timer.running')}
                              </span>
                            </div>
                            <p className="font-mono tabular-nums text-2xl font-black text-slate-900 dark:text-white tracking-tight leading-none mt-1">
                              {formatCountdown(remainingSeconds)}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={onCancelTimer}
                            className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900/80 border border-rose-200 dark:border-rose-800/60 text-rose-600 dark:text-rose-400 text-xs font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/40 active:scale-95 transition cursor-pointer shrink-0"
                          >
                            {t('pump.timer.cancel')}
                          </button>
                        </div>

                        <div className="h-1.5 w-full rounded-full bg-amber-200/60 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#FF5B22] to-amber-500 transition-all duration-500"
                            style={{ width: `${timerProgress}%` }}
                          />
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </section>

              {/* ============================================================ */}
              {/* BLOQUE 2: HORARIOS AUTOMÁTICOS ("LLENADO Y RIEGO")            */}
              {/* ============================================================ */}
              <section className="rounded-2xl bg-white dark:bg-[#0F2234] border border-slate-200/80 dark:border-slate-800/80 p-4 shadow-xs space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-[#E6F7FF] dark:bg-sky-950/50 text-sky-500 flex items-center justify-center shrink-0">
                      <CalendarClock className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                        {t('pump.schedules.title')}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {t('pump.schedules.subtitle')}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      isAddingSchedule
                        ? (setIsAddingSchedule(false), resetForm())
                        : handleOpenAddForm()
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition active:scale-95 cursor-pointer shrink-0 ${
                      isAddingSchedule
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        : 'bg-[#FFECE8] dark:bg-[#FF5B22]/20 text-[#FF5B22] dark:text-orange-400 hover:bg-[#FF5B22] hover:text-white'
                    }`}
                  >
                    {isAddingSchedule ? (
                      <X className="w-3.5 h-3.5" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {isAddingSchedule
                        ? t('pump.schedules.cancel')
                        : t('pump.schedules.add')}
                    </span>
                  </button>
                </div>

                {/* Formulario compacto de 3 pasos visuales */}
                <AnimatePresence>
                  {isAddingSchedule && (
                    <motion.form
                      ref={addFormRef}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      onSubmit={handleSaveSchedule}
                      className="overflow-hidden"
                    >
                      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#081523] border border-slate-200 dark:border-slate-800 space-y-3.5">
                        {/* Paso 1: Nombre rápido */}
                        <div className="space-y-2">
                          <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400 block">
                            1. {t('pump.schedules.formName')}
                          </span>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => handleSelectPreset('fillTank')}
                              className={`py-2 px-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer border ${
                                formPreset === 'fillTank' && !formName.trim()
                                  ? 'bg-sky-500/15 border-sky-500 text-sky-700 dark:text-sky-300'
                                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              <Droplets className="w-3.5 h-3.5" />
                              <span>{t('pump.schedules.presetFill')}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSelectPreset('irrigation')}
                              className={`py-2 px-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer border ${
                                formPreset === 'irrigation' && !formName.trim()
                                  ? 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              <Sprout className="w-3.5 h-3.5" />
                              <span>{t('pump.schedules.presetIrrigation')}</span>
                            </button>
                          </div>
                          <input
                            ref={nameInputRef}
                            type="text"
                            autoComplete="off"
                            maxLength={28}
                            value={formName}
                            onChange={(e) => setFormName(e.target.value)}
                            placeholder={dynamicNamePlaceholder}
                            aria-label={t('pump.schedules.formName')}
                            className="w-full px-3 py-2 rounded-xl text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
                          />
                        </div>

                        {/* Paso 2: Hora + Duración (sin recortes en pantallas angostas) */}
                        <div className="space-y-2">
                          <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400 block">
                            2. {t('pump.schedules.formTimeDuration')}
                          </span>
                          <div className="flex flex-col gap-2">
                            <input
                              type="time"
                              required
                              value={formTime}
                              onChange={(e) => setFormTime(e.target.value)}
                              aria-label={t('pump.schedules.formTimeDuration')}
                              className="w-full px-3 py-2 rounded-xl text-xs font-bold font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white dark:[color-scheme:dark] focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
                            />
                            <div className="grid grid-cols-4 gap-1.5">
                              {TIMER_PRESETS_MINUTES.map((mins) => (
                                <button
                                  key={mins}
                                  type="button"
                                  onClick={() => setFormDuration(mins)}
                                  className={`py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                                    formDuration === mins
                                      ? 'bg-sky-500 text-white shadow-xs'
                                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                                  }`}
                                >
                                  {mins} min
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Paso 3: Días */}
                        <div className="space-y-2">
                          <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400 block">
                            3. {t('pump.schedules.formDays')}
                          </span>
                          <div className="grid grid-cols-7 gap-1.5">
                            {WEEKDAYS_ORDER.map((dayNum) => {
                              const active = formDays.includes(dayNum);
                              return (
                                <button
                                  key={dayNum}
                                  type="button"
                                  aria-pressed={active}
                                  onClick={() => handleToggleDay(dayNum)}
                                  className={`h-7 rounded-full text-[11px] font-bold transition cursor-pointer ${
                                    active
                                      ? 'bg-sky-500 text-white shadow-xs'
                                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                                  }`}
                                >
                                  {dayLabels[dayNum]}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setIsAddingSchedule(false);
                              resetForm();
                            }}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition cursor-pointer"
                          >
                            {t('pump.schedules.cancel')}
                          </button>
                          <button
                            type="submit"
                            className="px-3.5 py-1.5 rounded-lg bg-[#FF5B22] hover:bg-[#E64C13] text-white text-xs font-bold shadow-sm shadow-[#FF5B22]/30 active:scale-95 transition cursor-pointer"
                          >
                            {t('pump.schedules.save')}
                          </button>
                        </div>
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>

                {/* Tarjetas de rutinas con dos filas bien distribuidas */}
                {config.schedules.length === 0 ? (
                  <p className="text-xs font-medium text-slate-400 text-center py-3">
                    {t('pump.schedules.empty')}
                  </p>
                ) : (
                  <div className="space-y-3">
                    {config.schedules.map((schedule) => {
                      const displayName = getScheduleDisplayName(schedule);
                      return (
                        <div
                          key={schedule.id}
                          className={`p-3 rounded-xl border transition ${
                            schedule.enabled
                              ? 'bg-sky-50/70 dark:bg-sky-950/25 border-sky-200/80 dark:border-sky-800/50'
                              : 'bg-slate-50/80 dark:bg-[#0A1929] border-slate-200/70 dark:border-slate-800/80'
                          }`}
                        >
                          {/* Fila superior: Nombre + Hora/duración a la izquierda, Switch a la derecha */}
                          <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 dark:text-white leading-tight truncate">
                                {displayName}
                              </p>
                              <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                                {formatTime12h(schedule.time)} · {schedule.duration}m
                              </p>
                            </div>
                            <SwitchToggle
                              checked={schedule.enabled}
                              onChange={() => onToggleSchedule(schedule.id)}
                              ariaLabel={displayName}
                            />
                          </div>

                          {/* Fila inferior: 7 días bien espaciados a la izquierda y eliminar discreto a la derecha */}
                          <div className="mt-2.5 pt-2 border-t border-slate-200/70 dark:border-white/5 flex items-center justify-between gap-2">
                            <div
                              className="flex items-center gap-1.5"
                              aria-label={t('pump.schedules.formDays')}
                            >
                              {WEEKDAYS_ORDER.map((dayNum) => {
                                const isDayActive = schedule.days.includes(dayNum);
                                return (
                                  <span
                                    key={dayNum}
                                    className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center ${
                                      isDayActive
                                        ? schedule.enabled
                                          ? 'bg-sky-500 text-white'
                                          : 'bg-slate-300 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                                        : 'bg-slate-200/60 dark:bg-slate-800/70 text-slate-400 dark:text-slate-600'
                                    }`}
                                  >
                                    {dayLabels[dayNum]}
                                  </span>
                                );
                              })}
                            </div>

                            <button
                              type="button"
                              onClick={() => onDeleteSchedule(schedule.id)}
                              title={t('pump.schedules.delete')}
                              aria-label={t('pump.schedules.delete')}
                              className="p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* ============================================================ */}
              {/* BLOQUE 3: PROTECCIONES DE LA BOMBA ("SEGURIDAD AUTOMÁTICA")   */}
              {/* ============================================================ */}
              <section className="rounded-2xl bg-white dark:bg-[#0F2234] border border-slate-200/80 dark:border-slate-800/80 p-4 shadow-xs space-y-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-500 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                      {t('pump.protections.title')}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {t('pump.protections.subtitle')}
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-slate-200/70 dark:divide-white/5">
                  {/* 1. Cisterna mínima (< 20%) */}
                  <div className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                          {t('pump.protections.minCisternTitle')}
                        </p>
                        {isCisternLow && config.protections.minCistern && (
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {t('pump.protections.minCisternSub')}
                      </p>
                    </div>
                    <SwitchToggle
                      checked={config.protections.minCistern}
                      onChange={() => onToggleProtection('minCistern')}
                      ariaLabel={t('pump.protections.minCisternTitle')}
                      activeTone="emerald"
                    />
                  </div>

                  {/* 2. Corte sin flujo (0 L/min) */}
                  <div className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {t('pump.protections.noFlowTitle')}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {t('pump.protections.noFlowSub')}
                      </p>
                    </div>
                    <SwitchToggle
                      checked={config.protections.noFlowCutoff}
                      onChange={() => onToggleProtection('noFlowCutoff')}
                      ariaLabel={t('pump.protections.noFlowTitle')}
                      activeTone="emerald"
                    />
                  </div>

                  {/* 3. Límite de presión (> 4.2 bar) */}
                  <div className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {t('pump.protections.pressureTitle')}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {t('pump.protections.pressureSub')}
                      </p>
                    </div>
                    <SwitchToggle
                      checked={config.protections.overPressureLimit}
                      onChange={() => onToggleProtection('overPressureLimit')}
                      ariaLabel={t('pump.protections.pressureTitle')}
                      activeTone="emerald"
                    />
                  </div>
                </div>
              </section>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(modalContent, document.body);
};

export default PanelControlBombaInteligente;
