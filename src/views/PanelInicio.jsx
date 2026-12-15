import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { motion } from 'motion/react';
import {
  Home as HomeIcon,
  Power,
  Hourglass,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { AnimacionNivelCisterna } from '../components/animations/AnimacionNivelCisterna';
import { AnimacionFlujoAgua } from '../components/animations/AnimacionFlujoAgua';
import { TarjetaPresionHidraulica } from '../components/animations/TarjetaPresionHidraulica';
import { TarjetaMetaAhorroAgua } from '../components/home/TarjetaMetaAhorroAgua';
import { AppleEmoji } from '../components/common/AppleEmoji';
import { PanelControlBombaInteligente } from '../components/modals/PanelControlBombaInteligente';
import {
  PROTECTION_THRESHOLDS,
  loadSmartPumpConfig,
  saveSmartPumpConfig,
  formatCountdown,
  formatTime12h,
  getMinuteStamp,
  getNextActiveSchedule,
} from '../utils/controlBombaStorage';

const SALUDOS_MEXICO_SINGULAR = [
  // Norte (Sinaloa, Sonora, Nuevo León, Chihuahua)
  { texto: '¡Qué rollo, plebe!', emoji: '🤙' },
  { texto: '¡Qué onda, compa!', emoji: '🤠' },
  { texto: '¡Qué tranza, pariente!', emoji: '🔥' },
  { texto: '¡Quiúbole, primo!', emoji: '😎' },
  // Centro / CDMX / EdoMéx
  { texto: '¡Qué onda, carnal!', emoji: '✌️' },
  { texto: '¡Qué transita por tus venas!', emoji: '⚡' },
  { texto: '¡Quiúbole, qué tal tu día!', emoji: '☀️' },
  { texto: '¡Qué milagro, qué gusto verte!', emoji: '🙌' },
  // Occidente / Bajío (Jalisco, Michoacán, Guanajuato)
  { texto: '¡Qué onda, mi chavo!', emoji: '😄' },
  { texto: '¡Qué hubo, paisano!', emoji: '🌵' },
  { texto: '¡Cómo andas, valedor!', emoji: '💪' },
  // Sur / Sureste (Yucatán, Veracruz, Oaxaca, Chiapas)
  { texto: '¡Qué onda, mi hermano!', emoji: '🌊' },
  { texto: '¡Hola, qué tal va todo!', emoji: '💧' },
  { texto: '¡Qué onda, amigo!', emoji: '👋' },
  { texto: '¡Buenas, listo para checar tu agua!', emoji: '🚰' },
];

const LAST_SALUDO_KEY = 'hydro_last_saludo_idx_v1';

const seleccionarSaludoSingular = () => {
  let prevIdx = -1;
  try {
    const saved = localStorage.getItem(LAST_SALUDO_KEY);
    if (saved !== null) prevIdx = Number(saved);
  } catch {
    prevIdx = -1;
  }

  let nextIdx = Math.floor(Math.random() * SALUDOS_MEXICO_SINGULAR.length);
  if (SALUDOS_MEXICO_SINGULAR.length > 1 && nextIdx === prevIdx) {
    nextIdx =
      (nextIdx +
        1 +
        Math.floor(Math.random() * (SALUDOS_MEXICO_SINGULAR.length - 1))) %
      SALUDOS_MEXICO_SINGULAR.length;
  }

  try {
    localStorage.setItem(LAST_SALUDO_KEY, String(nextIdx));
  } catch {
    // Ignorar error de almacenamiento
  }

  return SALUDOS_MEXICO_SINGULAR[nextIdx];
};

const EMPTY_TIMER = {
  endAt: null,
  durationMinutes: null,
  source: null,
  label: null,
};

export const PanelInicio = ({
  onNavigateToSystems,
  onNavigateToReports,
  onNavigateToServices,
}) => {
  const {
    activeSystem,
    togglePump: globalTogglePump,
    addToast,
    addNotification,
    activeEsp32Enabled: esp32Enabled,
    esp32Online,
    esp32Busy,
    esp32Data,
    setActiveEsp32Pump,
  } = useAuth();
  const { isEnglish, t } = useLanguage();

  const activeSystemId = activeSystem?.id ?? null;
  const currentSystemId = activeSystemId ?? 'default';

  // Estado local para demostración cuando el ESP32 del sistema activo no está enlazado
  const initialPumpActive = activeSystem?.pumpActive ?? true;
  const [localState, setLocalState] = useState({
    systemId: activeSystemId,
    pumpActive: initialPumpActive,
    pressure: initialPumpActive ? (activeSystem?.pressure > 0 ? activeSystem.pressure : 3.6) : 0.0,
    flowRate: initialPumpActive ? (activeSystem?.flowRate > 0 ? activeSystem.flowRate : 14.5) : 0.0,
  });
  const [isSimulatingLeak, setIsSimulatingLeak] = useState(false);
  const [saludoActual] = useState(() => seleccionarSaludoSingular());
  const [isSmartPumpOpen, setIsSmartPumpOpen] = useState(false);
  const [blockAlert, setBlockAlert] = useState(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [smartPumpStore, setSmartPumpStore] = useState(() => ({
    systemId: currentSystemId,
    config: loadSmartPumpConfig(currentSystemId),
  }));

  const leakTimeoutRef = useRef(null);
  const blockAlertTimeoutRef = useRef(null);
  const noFlowSecondsRef = useRef(0);
  const lowCisternAlertedRef = useRef(new Set());
  const lastMinuteBucketRef = useRef(0);

  useEffect(() => {
    noFlowSecondsRef.current = 0;
  }, [currentSystemId]);

  useEffect(() => {
    return () => {
      if (leakTimeoutRef.current) clearTimeout(leakTimeoutRef.current);
      if (blockAlertTimeoutRef.current) clearTimeout(blockAlertTimeoutRef.current);
    };
  }, []);

  const smartPumpConfig = useMemo(() => {
    if (smartPumpStore.systemId === currentSystemId) {
      return smartPumpStore.config;
    }
    return loadSmartPumpConfig(currentSystemId);
  }, [smartPumpStore, currentSystemId]);

  const updateSmartPumpConfig = useCallback(
    (updater) => {
      setSmartPumpStore((prev) => {
        const baseConfig =
          prev.systemId === currentSystemId
            ? prev.config
            : loadSmartPumpConfig(currentSystemId);
        const nextConfig =
          typeof updater === 'function' ? updater(baseConfig) : updater;
        saveSmartPumpConfig(currentSystemId, nextConfig);
        return {
          systemId: currentSystemId,
          config: nextConfig,
        };
      });
    },
    [currentSystemId]
  );

  const showBlockFeedback = useCallback(
    (message, titleKey = 'home.pump.blockedTitle') => {
      setBlockAlert(message);
      if (blockAlertTimeoutRef.current) clearTimeout(blockAlertTimeoutRef.current);
      blockAlertTimeoutRef.current = setTimeout(() => {
        setBlockAlert(null);
      }, 3600);

      addToast?.({
        title: t(titleKey),
        message,
        variant: 'warning',
        duration: 3500,
        isAlert: true,
        force: true,
      });
    },
    [addToast, t]
  );

  const isLocalMatchingSystem = localState.systemId === activeSystemId;
  const localPumpActive = isLocalMatchingSystem
    ? localState.pumpActive
    : (activeSystem?.pumpActive ?? true);
  const localPressure = !localPumpActive
    ? 0.0
    : isLocalMatchingSystem
    ? localState.pressure
    : activeSystem?.pressure > 0
    ? activeSystem.pressure
    : 3.6;
  const localFlowRate = !localPumpActive
    ? 0.0
    : isLocalMatchingSystem
    ? localState.flowRate
    : activeSystem?.flowRate > 0
    ? activeSystem.flowRate
    : 14.5;

  // Telemetría compartida desde AuthContext (gestionada en Sistemas / Agregar Nuevo Sistema)
  const cisternCapacity = activeSystem?.capacity ?? 10000;
  const cisternLevel =
    esp32Enabled && typeof esp32Data.level === 'number'
      ? esp32Data.level
      : (activeSystem?.level ?? 0.82);
  const pumpActive = esp32Enabled ? esp32Data.pumpActive : localPumpActive;
  const pressure = esp32Enabled ? esp32Data.pressure : localPressure;
  const flowRate = esp32Enabled ? esp32Data.flowRate : localFlowRate;

  const applyPumpState = useCallback(
    async (nextState, { silent = false } = {}) => {
      if (esp32Enabled) {
        const res = await setActiveEsp32Pump(nextState);
        return Boolean(res?.ok);
      }

      setLocalState({
        systemId: activeSystemId,
        pumpActive: nextState,
        pressure: nextState ? 3.6 : 0.0,
        flowRate: nextState ? 14.5 : 0.0,
      });

      if (globalTogglePump && activeSystemId) {
        globalTogglePump(activeSystemId, nextState ? 'on' : 'off');
      }

      if (!silent) {
        addToast?.({
          title: nextState ? t('home.pump.onTitle') : t('home.pump.offTitle'),
          message: nextState ? t('home.pump.onMsg') : t('home.pump.offMsg'),
          variant: nextState ? 'info' : 'warning',
          duration: 3500,
        });
      }

      return true;
    },
    [activeSystemId, addToast, esp32Enabled, globalTogglePump, setActiveEsp32Pump, t]
  );

  const checkStartProtections = useCallback(() => {
    const { protections } = smartPumpConfig;
    if (
      protections.minCistern &&
      typeof cisternLevel === 'number' &&
      cisternLevel < PROTECTION_THRESHOLDS.MIN_CISTERN_LEVEL
    ) {
      return t('home.pump.blockedLowCistern');
    }
    if (
      protections.overPressureLimit &&
      typeof pressure === 'number' &&
      pressure > PROTECTION_THRESHOLDS.MAX_PRESSURE_BAR
    ) {
      return t('home.pump.autoOffOverPressure');
    }
    return null;
  }, [cisternLevel, pressure, smartPumpConfig, t]);

  // Manejador: Encender o Apagar la Bomba Presurizadora (Local o ESP32 Real) con protecciones activas
  const handleTogglePump = useCallback(async () => {
    const nextState = !pumpActive;

    if (nextState) {
      const blockedReason = checkStartProtections();
      if (blockedReason) {
        showBlockFeedback(blockedReason);
        return;
      }
      await applyPumpState(true);
      return;
    }

    if (smartPumpConfig.timer?.endAt) {
      updateSmartPumpConfig((prev) => ({
        ...prev,
        timer: EMPTY_TIMER,
      }));
    }
    await applyPumpState(false);
  }, [
    applyPumpState,
    checkStartProtections,
    pumpActive,
    showBlockFeedback,
    smartPumpConfig.timer?.endAt,
    updateSmartPumpConfig,
  ]);

  // Temporizador Rápido: enciende la bomba y programa apagado automático
  const handleStartTimer = useCallback(
    async (minutes, { source = 'manual', label = null, silentToast = false } = {}) => {
      const blockedReason = checkStartProtections();
      if (blockedReason) {
        showBlockFeedback(blockedReason);
        return false;
      }

      const started = await applyPumpState(true, { silent: true });
      if (!started) return false;

      const endAt = Date.now() + minutes * 60 * 1000;
      setNowMs(Date.now());
      updateSmartPumpConfig((prev) => ({
        ...prev,
        timer: {
          endAt,
          durationMinutes: minutes,
          source,
          label,
        },
      }));

      if (!silentToast) {
        addToast?.({
          title: t('home.pump.timerStartedTitle'),
          message: t('home.pump.timerStartedMsg', { mins: minutes }),
          variant: 'info',
          duration: 3200,
        });
      }

      return true;
    },
    [addToast, applyPumpState, checkStartProtections, showBlockFeedback, t, updateSmartPumpConfig]
  );

  const handleCancelTimer = useCallback(async () => {
    updateSmartPumpConfig((prev) => ({
      ...prev,
      timer: EMPTY_TIMER,
    }));
    await applyPumpState(false, { silent: true });
    addToast?.({
      title: t('home.pump.timerCanceledTitle'),
      message: t('home.pump.timerCanceledMsg'),
      variant: 'warning',
      duration: 3000,
    });
  }, [addToast, applyPumpState, t, updateSmartPumpConfig]);

  // Horarios Automáticos
  const handleToggleSchedule = useCallback(
    (scheduleId) => {
      updateSmartPumpConfig((prev) => ({
        ...prev,
        schedules: prev.schedules.map((item) =>
          item.id === scheduleId ? { ...item, enabled: !item.enabled } : item
        ),
      }));
    },
    [updateSmartPumpConfig]
  );

  const handleAddSchedule = useCallback(
    ({ presetKey, name, time, duration, days }) => {
      const newSchedule = {
        id: `sch-${Date.now()}`,
        presetKey: presetKey || null,
        name,
        time,
        duration,
        days,
        enabled: true,
      };
      updateSmartPumpConfig((prev) => ({
        ...prev,
        schedules: [...prev.schedules, newSchedule],
      }));
      addToast?.({
        title: t('pump.schedules.savedTitle'),
        message: t('pump.schedules.savedMsg', {
          name,
          time: formatTime12h(time),
          mins: duration,
        }),
        variant: 'success',
        duration: 3200,
      });
    },
    [addToast, t, updateSmartPumpConfig]
  );

  const handleDeleteSchedule = useCallback(
    (scheduleId) => {
      updateSmartPumpConfig((prev) => ({
        ...prev,
        schedules: prev.schedules.filter((item) => item.id !== scheduleId),
      }));
    },
    [updateSmartPumpConfig]
  );

  // Protecciones de la Bomba
  const handleToggleProtection = useCallback(
    (key) => {
      setBlockAlert(null);
      updateSmartPumpConfig((prev) => ({
        ...prev,
        protections: {
          ...prev.protections,
          [key]: !prev.protections[key],
        },
      }));
    },
    [updateSmartPumpConfig]
  );

  // Alerta nativa automática cuando la cisterna baja de < 20% (una vez por caída)
  useEffect(() => {
    if (typeof cisternLevel !== 'number' || !Number.isFinite(cisternLevel)) return;
    if (cisternLevel < PROTECTION_THRESHOLDS.MIN_CISTERN_LEVEL) {
      if (!lowCisternAlertedRef.current.has(currentSystemId)) {
        lowCisternAlertedRef.current.add(currentSystemId);
        const percent = Math.round(Math.max(0, cisternLevel) * 100);
        const title = t('notif.lowLevelTitle');
        const message = t('notif.lowLevelMessage', { percent });
        addNotification?.({
          title,
          message,
          category: 'nivel',
          type: 'warning',
          systemName: activeSystem?.name || 'Casa Principal',
        });
        addToast?.({
          title,
          message,
          variant: 'warning',
          duration: 3800,
          isAlert: true,
        });
      }
    } else if (cisternLevel >= 0.22) {
      lowCisternAlertedRef.current.delete(currentSystemId);
    }
  }, [cisternLevel, currentSystemId, activeSystem?.name, addNotification, addToast, t]);

  // Motor en segundo plano (1s): cuenta regresiva, ejecución de horarios y protecciones en vivo
  const runtimeRef = useRef({});
  useEffect(() => {
    runtimeRef.current = {
      pumpActive,
      cisternLevel,
      pressure,
      flowRate,
      smartPumpConfig,
      applyPumpState,
      updateSmartPumpConfig,
      showBlockFeedback,
      addToast,
      t,
    };
  });

  useEffect(() => {
    const intervalId = setInterval(() => {
      const now = Date.now();
      const rt = runtimeRef.current;
      const cfg = rt.smartPumpConfig;
      if (!cfg) return;

      // Optimización de rendimiento: solo disparar re-render cada segundo si hay temporizador activo
      // o cuando cambie el minuto para actualizar "Próximo horario" sin saturar toda la vista Inicio.
      const hasActiveTimer = typeof cfg.timer?.endAt === 'number';
      const minuteBucket = Math.floor(now / 60000);
      if (hasActiveTimer || minuteBucket !== lastMinuteBucketRef.current) {
        lastMinuteBucketRef.current = minuteBucket;
        setNowMs(now);
      }

      // 1. Verificar vencimiento del temporizador
      if (hasActiveTimer && now >= cfg.timer.endAt) {
        rt.updateSmartPumpConfig((prev) => ({
          ...prev,
          timer: EMPTY_TIMER,
        }));
        if (rt.pumpActive) {
          rt.applyPumpState(false, { silent: true });
          rt.addToast?.({
            title: rt.t('home.pump.timerDoneTitle'),
            message: rt.t('home.pump.timerDoneMsg'),
            variant: 'info',
            duration: 3500,
            isAlert: true,
            force: true,
          });
        }
        return;
      }

      // 2. Protecciones activas mientras la bomba está encendida
      if (rt.pumpActive) {
        const { protections } = cfg;

        // 2a. Cisterna mínima (< 20%)
        if (
          protections.minCistern &&
          typeof rt.cisternLevel === 'number' &&
          rt.cisternLevel < PROTECTION_THRESHOLDS.MIN_CISTERN_LEVEL
        ) {
          noFlowSecondsRef.current = 0;
          rt.updateSmartPumpConfig((prev) => ({ ...prev, timer: EMPTY_TIMER }));
          rt.applyPumpState(false, { silent: true });
          rt.showBlockFeedback(
            rt.t('home.pump.autoOffLowCistern'),
            'home.pump.autoOffTitle'
          );
          return;
        }

        // 2b. Límite de presión (> 4.2 bar)
        if (
          protections.overPressureLimit &&
          typeof rt.pressure === 'number' &&
          rt.pressure > PROTECTION_THRESHOLDS.MAX_PRESSURE_BAR
        ) {
          noFlowSecondsRef.current = 0;
          rt.updateSmartPumpConfig((prev) => ({ ...prev, timer: EMPTY_TIMER }));
          rt.applyPumpState(false, { silent: true });
          rt.showBlockFeedback(
            rt.t('home.pump.autoOffOverPressure'),
            'home.pump.autoOffTitle'
          );
          return;
        }

        // 2c. Corte sin flujo (0 L/min durante 30s)
        if (
          protections.noFlowCutoff &&
          typeof rt.flowRate === 'number' &&
          rt.flowRate <= 0.05
        ) {
          noFlowSecondsRef.current += 1;
          if (noFlowSecondsRef.current >= PROTECTION_THRESHOLDS.NO_FLOW_SECONDS) {
            noFlowSecondsRef.current = 0;
            rt.updateSmartPumpConfig((prev) => ({ ...prev, timer: EMPTY_TIMER }));
            rt.applyPumpState(false, { silent: true });
            rt.showBlockFeedback(
              rt.t('home.pump.autoOffNoFlow'),
              'home.pump.autoOffTitle'
            );
            return;
          }
        } else {
          noFlowSecondsRef.current = 0;
        }
      } else {
        noFlowSecondsRef.current = 0;
      }

      // 3. Disparar horarios automáticos activos al minuto exacto
      const nowDate = new Date(now);
      const currentStamp = getMinuteStamp(nowDate);
      if (cfg.lastTriggeredMinute !== currentStamp && Array.isArray(cfg.schedules)) {
        const currentHHMM = `${String(nowDate.getHours()).padStart(2, '0')}:${String(
          nowDate.getMinutes()
        ).padStart(2, '0')}`;
        const currentDay = nowDate.getDay();

        const matched = cfg.schedules.find(
          (sch) =>
            sch.enabled &&
            sch.time === currentHHMM &&
            Array.isArray(sch.days) &&
            sch.days.includes(currentDay)
        );

        if (matched) {
          const displayName =
            matched.presetKey === 'fillTank'
              ? rt.t('pump.schedules.presetFill')
              : matched.presetKey === 'irrigation'
              ? rt.t('pump.schedules.presetIrrigation')
              : matched.name;

          const lowCisternBlocked =
            cfg.protections.minCistern &&
            typeof rt.cisternLevel === 'number' &&
            rt.cisternLevel < PROTECTION_THRESHOLDS.MIN_CISTERN_LEVEL;
          const overPressureBlocked =
            cfg.protections.overPressureLimit &&
            typeof rt.pressure === 'number' &&
            rt.pressure > PROTECTION_THRESHOLDS.MAX_PRESSURE_BAR;

          if (lowCisternBlocked || overPressureBlocked) {
            rt.updateSmartPumpConfig((prev) => ({
              ...prev,
              lastTriggeredMinute: currentStamp,
            }));
            rt.showBlockFeedback(
              lowCisternBlocked
                ? rt.t('home.pump.blockedLowCistern')
                : rt.t('home.pump.autoOffOverPressure'),
              'home.pump.scheduleSkippedTitle'
            );
          } else {
            const endAt = now + matched.duration * 60 * 1000;
            setNowMs(now);
            rt.updateSmartPumpConfig((prev) => ({
              ...prev,
              lastTriggeredMinute: currentStamp,
              timer: {
                endAt,
                durationMinutes: matched.duration,
                source: 'schedule',
                label: displayName,
              },
            }));
            rt.applyPumpState(true, { silent: true });
            rt.addToast?.({
              title: rt.t('home.pump.scheduleStartedTitle'),
              message: rt.t('home.pump.scheduleStartedMsg', {
                name: displayName,
                mins: matched.duration,
              }),
              variant: 'info',
              duration: 3500,
              force: true,
            });
          }
        }
      }
    }, 1000);

    return () => clearInterval(intervalId);
  }, []);

  const timerEndAt = smartPumpConfig.timer?.endAt;
  const remainingSeconds =
    pumpActive && typeof timerEndAt === 'number' && timerEndAt > nowMs
      ? Math.ceil((timerEndAt - nowMs) / 1000)
      : 0;

  const currentMinuteBucket = Math.floor(nowMs / 60000);
  const nextSchedule = useMemo(
    () =>
      getNextActiveSchedule(
        smartPumpConfig.schedules,
        new Date(currentMinuteBucket * 60000)
      ),
    [smartPumpConfig.schedules, currentMinuteBucket]
  );

  const pumpPressureText = pumpActive
    ? pressure !== null && typeof pressure === 'number'
      ? `${pressure.toFixed(1)} bar`
      : '12V'
    : '0.0 bar';

  const pumpStatusSubtitle = (() => {
    if (pumpActive && remainingSeconds > 0) {
      return t('home.pump.offIn', {
        pressure: pumpPressureText,
        time: formatCountdown(remainingSeconds),
      });
    }
    if (pumpActive) {
      return t('home.pump.activeTap', { pressure: pumpPressureText });
    }
    if (nextSchedule) {
      return t('home.pump.nextTap', {
        pressure: pumpPressureText,
        time: nextSchedule.formattedTime,
      });
    }
    return t('home.pump.idleTap', { pressure: pumpPressureText });
  })();

  // Manejador: Simulación de Diagnóstico Acústico de Microfugas (respeta notificacionesActivas)
  const handleTestLeak = () => {
    setIsSimulatingLeak(true);
    addToast?.({
      title: t('home.leak.title'),
      message: t('home.leak.checking'),
      variant: 'info',
      duration: 3000,
      isAlert: true,
    });

    if (leakTimeoutRef.current) clearTimeout(leakTimeoutRef.current);
    leakTimeoutRef.current = setTimeout(() => {
      setIsSimulatingLeak(false);
      addToast?.({
        title: t('home.leak.okTitle'),
        message: t('home.leak.okMsg'),
        variant: 'success',
        duration: 4000,
        isAlert: true,
      });
    }, 1800);
  };

  return (
    <div className="flex-1 flex flex-col bg-white dark:bg-[#07131F] rounded-t-[36px] px-5 sm:px-6 pt-6 pb-[calc(env(safe-area-inset-bottom,0px)+112px)] shadow-xl transition-colors space-y-6 sm:space-y-7 no-scrollbar">
      {/* ============================================================== */}
      {/* 1. SECCIÓN DE BIENVENIDA                                       */}
      {/* ============================================================== */}
      <div className="pt-1">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5 flex-wrap">
          <span>{isEnglish ? 'Welcome back!' : saludoActual.texto}</span>
          <AppleEmoji emoji={saludoActual.emoji} size={30} className="shrink-0" />
        </h2>
        <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 mt-1.5 font-medium leading-snug break-words">
          {t('home.subtitle')}
        </p>
      </div>

      {/* ============================================================== */}
      {/* 2. FILA DE CONTROLES SUPERIORES (2 TARJETAS SIMÉTRICAS)        */}
      {/* ============================================================== */}
      <div className="grid grid-cols-2 gap-4">
        {/* Botón 1: Cambiar Sistema */}
        <motion.button
          whileTap={{ scale: 0.96 }}
          type="button"
          onClick={onNavigateToSystems}
          className="p-4 rounded-2xl bg-[#FFECE8] dark:bg-rose-950/30 border border-transparent dark:border-rose-900/30 flex flex-col items-center justify-center text-center gap-2.5 hover:shadow-md cursor-pointer transition min-w-0"
          title={t('home.switchSystem')}
        >
          <div className="w-11 h-11 rounded-full bg-white dark:bg-rose-900/50 text-[#FF5B22] flex items-center justify-center shadow-xs shrink-0">
            <HomeIcon className="w-5 h-5 fill-[#FF5B22]/15" />
          </div>
          <div className="w-full min-w-0 space-y-1">
            <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 dark:text-slate-100 leading-snug break-words whitespace-normal">
              {t('home.switchSystem')}
            </h4>
            <p className="text-xs text-[#FF5B22] dark:text-rose-400 font-bold leading-snug break-words whitespace-normal">
              {t('home.cistern')} {Math.round(cisternLevel * 100)}%
            </p>
          </div>
        </motion.button>

        {/* Botón 2: Control de Bomba (Acción única: abre directamente el Panel Inteligente) */}
        <motion.button
          whileTap={{ scale: 0.96 }}
          type="button"
          onClick={() => setIsSmartPumpOpen(true)}
          className={`p-4 rounded-2xl border flex flex-col items-center justify-center text-center gap-2.5 hover:shadow-md cursor-pointer transition min-w-0 ${
            pumpActive
              ? 'bg-[#FFF4E6] dark:bg-amber-950/30 border-transparent dark:border-amber-900/30'
              : 'bg-slate-100 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/60'
          }`}
          title={t('home.pump.cardTitle')}
        >
          <div
            className={`w-11 h-11 rounded-full flex items-center justify-center shadow-xs shrink-0 ${
              pumpActive
                ? 'bg-white dark:bg-amber-900/50 text-amber-500'
                : 'bg-white dark:bg-slate-700 text-slate-400'
            }`}
          >
            <Power className="w-5 h-5" />
          </div>
          <div className="w-full min-w-0 space-y-1">
            <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 dark:text-slate-100 leading-snug break-words whitespace-normal">
              {t('home.pump.cardTitle')}
            </h4>
            <p
              className={`text-xs font-bold leading-snug break-words whitespace-normal tabular-nums ${
                pumpActive && remainingSeconds > 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : pumpActive
                  ? 'text-amber-600 dark:text-amber-400'
                  : nextSchedule
                  ? 'text-sky-600 dark:text-sky-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {pumpStatusSubtitle}
            </p>
          </div>
        </motion.button>
      </div>

      {/* ============================================================== */}
      {/* 3. MÓDULOS DE GESTIÓN (3 MÓDULOS DISTRIBUIDOS UNIFORMEMENTE)   */}
      {/* ============================================================== */}
      <div className="pt-2">
        <h3 className="font-black text-base sm:text-lg text-slate-900 dark:text-white mb-4">
          {t('home.modules.title')}
        </h3>

        <div className="grid grid-cols-3 gap-3">
          {/* Módulo 1: Autonomía de Agua */}
          <div
            onClick={onNavigateToReports}
            className="flex flex-col items-center text-center gap-2 cursor-pointer group"
          >
            <div className="w-14 h-14 rounded-full bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border border-cyan-500/25 flex items-center justify-center group-hover:scale-105 transition-transform shadow-xs">
              <Hourglass className="w-6 h-6" />
            </div>
            <span className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 leading-snug break-words whitespace-normal">
              {t('home.modules.autonomy')}
            </span>
          </div>

          {/* Módulo 2: Fugas */}
          <div
            onClick={handleTestLeak}
            className="flex flex-col items-center text-center gap-2 cursor-pointer group"
          >
            <div className="w-14 h-14 rounded-full bg-[#E6F7FF] dark:bg-sky-950/40 text-sky-500 flex items-center justify-center group-hover:scale-105 transition-transform shadow-xs">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <span className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 leading-snug break-words whitespace-normal">
              {isSimulatingLeak ? t('home.modules.testing') : t('home.modules.leaks')}
            </span>
          </div>

          {/* Módulo 3: Servicios de Agua Potable */}
          <div
            onClick={onNavigateToServices}
            className="flex flex-col items-center text-center gap-2 cursor-pointer group"
          >
            <div className="w-14 h-14 rounded-full bg-[#F3EDFF] dark:bg-purple-950/40 text-purple-600 flex items-center justify-center group-hover:scale-105 transition-transform shadow-xs">
              <Truck className="w-6 h-6" />
            </div>
            <span className="text-[11px] sm:text-xs font-semibold text-center leading-tight max-w-[92px] text-slate-700 dark:text-slate-200 break-words whitespace-normal">
              {t('home.modules.waterServices')}
            </span>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 4. GRÁFICAS PRINCIPALES (SIEMPRE VISIBLES - SIN RECUADROS DOBLE)*/}
      {/* ============================================================== */}
      <div className="space-y-6">
        <AnimacionNivelCisterna
          initialLevel={cisternLevel}
          capacity={cisternCapacity}
          title={`${t('home.cistern')} · ${activeSystem?.name || 'Residencia Central Admin'}`}
        />

        <AnimacionFlujoAgua
          initialFlowing={pumpActive}
          pressure={pressure}
          flowRate={flowRate}
        />

        <TarjetaPresionHidraulica
          pumpActive={pumpActive}
          pressure={pressure}
          esp32Enabled={esp32Enabled}
          esp32Online={esp32Online}
          sensorCode="ESP32-PRES-01"
        />

        <TarjetaMetaAhorroAgua
          systemId={activeSystem?.id}
          dailyConsumption={activeSystem?.dailyConsumption ?? 248}
        />
      </div>

      {/* Panel de Control Inteligente de Bomba (Temporizador, Horarios y Protecciones) */}
      <PanelControlBombaInteligente
        isOpen={isSmartPumpOpen}
        onClose={() => setIsSmartPumpOpen(false)}
        systemName={activeSystem?.name}
        pumpActive={pumpActive}
        pressure={pressure}
        cisternLevel={cisternLevel}
        esp32Busy={esp32Busy}
        config={smartPumpConfig}
        remainingSeconds={remainingSeconds}
        blockAlert={blockAlert}
        onTogglePump={handleTogglePump}
        onStartTimer={(mins) => handleStartTimer(mins)}
        onCancelTimer={handleCancelTimer}
        onToggleSchedule={handleToggleSchedule}
        onAddSchedule={handleAddSchedule}
        onDeleteSchedule={handleDeleteSchedule}
        onToggleProtection={handleToggleProtection}
      />
    </div>
  );
};

export default PanelInicio;
