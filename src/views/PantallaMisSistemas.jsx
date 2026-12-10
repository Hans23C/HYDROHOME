import { useState, useEffect, useMemo, useRef } from 'react';
import {
  Plus,
  Trash2,
  ArrowRight,
  Activity,
  Wifi,
  Radio,
  Home,
  Cpu,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { fetchEsp32Status } from '../services/esp32Service';

const MAX_SAMPLES = 14;

const INITIAL_STANDBY_WAVE = [34, 38, 35, 42, 37, 40, 36, 44, 39, 37, 41, 38, 40, 36];
const INITIAL_CONNECTED_WAVE = [96, 97, 98, 97, 99, 98, 97, 98, 99, 98, 97, 98, 99, 98];

// Construye un trazado SVG suave (curvas cúbicas) a partir de coordenadas normalizadas
const buildSmoothPath = (points) => {
  if (!points.length) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
};

const GraficaEstabilidadEsp32 = ({
  systemName,
  linkedIp,
  isConnected,
  isEnabled,
  wifiRssi,
  isEnglish,
}) => {
  const [liveSamples, setLiveSamples] = useState(() =>
    INITIAL_CONNECTED_WAVE.map((stability) => ({
      stability,
      latencyMs: 24,
      ok: true,
    }))
  );
  const [standbyWave, setStandbyWave] = useState(INITIAL_STANDBY_WAVE);

  const inFlightRef = useRef(false);

  // Muestreo en tiempo real: mide latencia HTTP real al ESP32 si está conectado o mantiene señal de monitoreo en espera
  useEffect(() => {
    let cancelled = false;

    const tick = async () => {
      if (isEnabled && isConnected && linkedIp?.trim()) {
        if (inFlightRef.current) return;
        inFlightRef.current = true;
        const startedAt = performance.now();
        try {
          const data = await fetchEsp32Status(linkedIp);
          if (cancelled) return;
          const elapsed = Math.max(8, Math.round(performance.now() - startedAt));
          const rssiBonus =
            typeof data?.wifiRssi === 'number'
              ? Math.max(0, Math.min(100, Math.round(((data.wifiRssi + 95) / 55) * 100)))
              : 98;
          const latencyScore = Math.max(82, Math.min(100, Math.round(102 - elapsed / 18)));
          const stability = Math.max(70, Math.min(100, Math.round(rssiBonus * 0.45 + latencyScore * 0.55)));

          setLiveSamples((prev) => [
            ...prev.slice(-(MAX_SAMPLES - 1)),
            { stability, latencyMs: elapsed, ok: true },
          ]);
        } catch {
          if (cancelled) return;
          setLiveSamples((prev) => [
            ...prev.slice(-(MAX_SAMPLES - 1)),
            { stability: Math.max(35, (prev[prev.length - 1]?.stability ?? 80) - 25), latencyMs: 0, ok: false },
          ]);
        } finally {
          inFlightRef.current = false;
        }
        return;
      }

      // Modo monitoreo en espera: mantiene viva la gráfica con pulsos suaves de diagnóstico
      setStandbyWave((prev) => {
        const last = prev[prev.length - 1] ?? 38;
        const delta = Math.round((Math.random() - 0.5) * 10);
        const next = Math.max(26, Math.min(54, last + delta));
        return [...prev.slice(-(MAX_SAMPLES - 1)), next];
      });
    };

    const intervalId = setInterval(tick, 2500);
    return () => {
      cancelled = true;
      inFlightRef.current = false;
      clearInterval(intervalId);
    };
  }, [isEnabled, isConnected, linkedIp]);

  const seriesValues = useMemo(() => {
    if (isConnected) {
      return liveSamples.map((s) => s.stability);
    }
    return standbyWave;
  }, [isConnected, liveSamples, standbyWave]);

  const latestSample = liveSamples[liveSamples.length - 1] || {
    stability: 98,
    latencyMs: 24,
    ok: true,
  };

  const packetsOkPercent = useMemo(() => {
    if (!isConnected) return 0;
    if (!liveSamples.length) return 100;
    const okCount = liveSamples.filter((s) => s.ok).length;
    return Math.round((okCount / liveSamples.length) * 100);
  }, [isConnected, liveSamples]);

  const displayStability = isConnected ? latestSample.stability : 0;
  const displayLatency = isConnected
    ? `${latestSample.latencyMs > 0 ? latestSample.latencyMs : 24} ms`
    : '-- ms';
  const displayPacketsOk = isConnected ? `${packetsOkPercent}%` : '0%';

  // Coordenadas del SVG responsivo (viewBox 320 x 116)
  const svgWidth = 320;
  const svgHeight = 116;
  const padX = 10;
  const padTop = 14;
  const padBottom = 14;
  const plotW = svgWidth - padX * 2;
  const plotH = svgHeight - padTop - padBottom;

  const points = useMemo(() => {
    const count = seriesValues.length;
    return seriesValues.map((val, idx) => {
      const clamped = Math.max(0, Math.min(100, val));
      const x = padX + (count > 1 ? (idx / (count - 1)) * plotW : plotW / 2);
      const y = padTop + plotH - (clamped / 100) * plotH;
      return { x, y, val: clamped };
    });
  }, [seriesValues, plotW, plotH]);

  const linePath = useMemo(() => buildSmoothPath(points), [points]);
  const areaPath = useMemo(() => {
    if (!points.length) return '';
    const first = points[0];
    const last = points[points.length - 1];
    const baselineY = padTop + plotH;
    return `${linePath} L ${last.x.toFixed(2)} ${baselineY} L ${first.x.toFixed(2)} ${baselineY} Z`;
  }, [linePath, points, plotH]);

  const lastPoint = points[points.length - 1] || { x: svgWidth - padX, y: svgHeight / 2 };
  const strokeGradientId = isConnected ? 'esp32LineConnected' : 'esp32LineStandby';
  const areaGradientId = isConnected ? 'esp32AreaConnected' : 'esp32AreaStandby';

  return (
    <div className="mt-7">
      <div className="flex items-center justify-between gap-2 pb-3">
        <h3 className="font-black text-sm sm:text-base text-slate-900 dark:text-white">
          {isEnglish ? 'ESP32 Connection Stability' : 'Estabilidad de Conexión ESP32'}
        </h3>
        {systemName && (
          <span className="text-[11px] font-bold text-cyan-600 dark:text-cyan-400 truncate max-w-[170px]">
            {systemName}
          </span>
        )}
      </div>

      <div className="p-4 sm:p-5 rounded-3xl bg-slate-50 dark:bg-[#0D1E31] border border-slate-200 dark:border-cyan-500/20 shadow-sm space-y-4">
        {/* Encabezado de la tarjeta */}
        <div className="flex items-start justify-between gap-2.5 flex-wrap">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                isConnected
                  ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-500 dark:text-emerald-400'
                  : 'bg-cyan-500/15 border-cyan-400/25 text-cyan-500 dark:text-cyan-400'
              }`}
            >
              <Activity className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white leading-tight truncate">
                {isEnglish ? 'ESP32 Connection Stability' : 'Estabilidad de Conexión ESP32'}
              </h4>
              <p className="text-[11px] font-mono font-semibold text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {isEnglish ? 'Linked IP:' : 'IP vinculada:'} {linkedIp || 'Sin IP'}
                {isConnected && wifiRssi !== null ? ` · ${wifiRssi} dBm` : ''}
              </p>
            </div>
          </div>

          {/* Badge dinámico de estado */}
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-extrabold px-2.5 py-1 rounded-full border shrink-0 ${
              isConnected
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                : 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400 animate-pulse'
              }`}
            />
            <span>
              {isConnected
                ? `${isEnglish ? 'Stable' : 'Estable'} · ${displayStability}%`
                : isEnglish
                ? 'Standby · Monitoring mode'
                : 'En espera · Modo monitoreo'}
            </span>
          </span>
        </div>

        {/* Gráfica SVG de línea / área suave en tiempo real */}
        <div className="relative rounded-2xl bg-white dark:bg-[#07131F] border border-slate-200/80 dark:border-cyan-500/15 p-3 overflow-hidden">
          <div className="flex items-center justify-between text-[10px] font-mono font-bold text-slate-400 dark:text-slate-500 mb-1 px-0.5">
            <span>100%</span>
            <span className="inline-flex items-center gap-1 text-cyan-600 dark:text-cyan-400">
              <Radio className="w-3 h-3" />
              <span>{isConnected ? (isEnglish ? 'Live telemetry' : 'Telemetría en vivo') : (isEnglish ? 'Signal watch' : 'Escucha de señal')}</span>
            </span>
          </div>

          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full h-28 sm:h-32 overflow-visible block"
            role="img"
            aria-label={
              isEnglish
                ? `ESP32 stability chart: ${displayStability}%`
                : `Gráfica de estabilidad ESP32: ${displayStability}%`
            }
          >
            <defs>
              <linearGradient id="esp32LineConnected" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#06B6D4" />
                <stop offset="60%" stopColor="#14B8A6" />
                <stop offset="100%" stopColor="#10B981" />
              </linearGradient>
              <linearGradient id="esp32AreaConnected" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#10B981" stopOpacity="0.34" />
                <stop offset="65%" stopColor="#06B6D4" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#06B6D4" stopOpacity="0" />
              </linearGradient>

              <linearGradient id="esp32LineStandby" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#0EA5E9" />
                <stop offset="100%" stopColor="#38BDF8" />
              </linearGradient>
              <linearGradient id="esp32AreaStandby" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Cuadrícula horizontal sutil punteada */}
            {[0, 0.5, 1].map((ratio) => {
              const y = padTop + plotH * ratio;
              return (
                <line
                  key={ratio}
                  x1={padX}
                  x2={svgWidth - padX}
                  y1={y}
                  y2={y}
                  stroke="currentColor"
                  strokeDasharray="3 4"
                  strokeWidth="1"
                  className="text-slate-200 dark:text-slate-800"
                />
              );
            })}

            {/* Área degradada translúcida */}
            {areaPath && <path d={areaPath} fill={`url(#${areaGradientId})`} />}

            {/* Línea principal suave */}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke={`url(#${strokeGradientId})`}
                strokeWidth="2.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Punto brillante en el último dato */}
            <circle
              cx={lastPoint.x}
              cy={lastPoint.y}
              r="7"
              fill={isConnected ? '#10B981' : '#38BDF8'}
              fillOpacity="0.24"
            />
            <circle
              cx={lastPoint.x}
              cy={lastPoint.y}
              r="3.8"
              fill={isConnected ? '#34D399' : '#38BDF8'}
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
          </svg>

          <div className="flex items-center justify-between text-[10px] font-mono font-semibold text-slate-400 dark:text-slate-500 mt-1 px-0.5">
            <span>-30s</span>
            <span>-15s</span>
            <span>{isEnglish ? 'Now' : 'Ahora'}</span>
          </div>
        </div>

        {/* 3 Métricas Compactas Debajo de la Gráfica */}
        <div className="grid grid-cols-3 gap-2">
          <div className="p-2.5 rounded-2xl bg-white dark:bg-[#07131F] border border-slate-200/80 dark:border-slate-800 text-center">
            <span className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 truncate">
              {isEnglish ? 'Stability' : 'Estabilidad'}
            </span>
            <span
              className={`block text-sm sm:text-base font-black font-mono mt-0.5 ${
                isConnected
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {displayStability}%
            </span>
          </div>

          <div className="p-2.5 rounded-2xl bg-white dark:bg-[#07131F] border border-slate-200/80 dark:border-slate-800 text-center">
            <span className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 truncate">
              {isEnglish ? 'Latency (Ping)' : 'Latencia (Ping)'}
            </span>
            <span className="block text-sm sm:text-base font-black font-mono text-cyan-600 dark:text-cyan-400 mt-0.5">
              {displayLatency}
            </span>
          </div>

          <div className="p-2.5 rounded-2xl bg-white dark:bg-[#07131F] border border-slate-200/80 dark:border-slate-800 text-center">
            <span className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 truncate">
              {isEnglish ? 'Packets OK' : 'Paquetes OK'}
            </span>
            <span
              className={`block text-sm sm:text-base font-black font-mono mt-0.5 ${
                isConnected
                  ? 'text-sky-600 dark:text-sky-400'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {displayPacketsOk}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const PantallaMisSistemas = ({
  onSelectSystemAndGoHome,
  onNavigateToAddSystem,
}) => {
  const {
    userSystems,
    activeSystem,
    activeSystemId,
    switchSystem,
    unlinkSystem,
    activeEsp32Host,
    activeEsp32Enabled,
    esp32Online,
    esp32Data,
  } = useAuth();
  const { isEnglish, t } = useLanguage();
  const [isNewSystemSheetOpen, setIsNewSystemSheetOpen] = useState(false);

  const handleSelectSystem = (systemId) => {
    switchSystem(systemId);
    onSelectSystemAndGoHome?.();
  };

  return (
    <div className="flex-1 flex flex-col bg-white dark:bg-[#0B1726] rounded-t-[36px] p-5 sm:p-7 pb-[calc(env(safe-area-inset-bottom,0px)+112px)] shadow-xl">
      {/* ============================================================== */}
      {/* 1. ACCESO RÁPIDO COMPACTO: ENLAZAR NUEVA VIVIENDA              */}
      {/* ============================================================== */}
      <div className="mb-6">
        <div className="rounded-2xl p-4 bg-gradient-to-r from-sky-50 via-cyan-50 to-indigo-50 dark:from-blue-600/25 dark:via-cyan-500/20 dark:to-indigo-600/25 border border-cyan-400/45 dark:border-cyan-400/35 flex items-center justify-between gap-3 shadow-md shadow-cyan-500/10 relative overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute -right-6 -top-6 w-20 h-20 rounded-full bg-cyan-400/15 blur-xl pointer-events-none"
          />

          <div className="relative z-10 flex items-center gap-3 min-w-0 flex-1">
            <div className="w-11 h-11 rounded-xl bg-cyan-500/20 border border-cyan-400/30 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
              <Home className="w-5 h-5" strokeWidth={2.2} />
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white leading-tight">
                {t('systems.linkNewHome')}
              </h3>
              <p className="text-xs text-slate-600 dark:text-cyan-100/80 font-medium mt-0.5 leading-snug">
                {isEnglish ? 'Set up a new ESP32 module' : 'Configura un nuevo módulo ESP32'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsNewSystemSheetOpen(true)}
            className="relative z-10 px-3.5 py-2 rounded-xl bg-white dark:bg-cyan-400 text-[#0E3358] dark:text-slate-950 font-extrabold text-xs shadow-sm hover:bg-cyan-50 dark:hover:bg-cyan-300 active:scale-95 transition cursor-pointer inline-flex items-center gap-1.5 shrink-0 border border-cyan-200 dark:border-transparent"
          >
            <Plus className="w-3.5 h-3.5 stroke-[3]" />
            <span>{isEnglish ? 'Add' : 'Agregar'}</span>
          </button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 2. SECCIÓN SISTEMAS Y VIVIENDAS AGREGADAS                      */}
      {/* ============================================================== */}
      <div>
        <div className="flex items-center justify-between pb-3">
          <h3 className="font-black text-sm sm:text-base text-slate-900 dark:text-white">
            {t('systems.title')}
          </h3>
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
            {userSystems.length}{' '}
            {userSystems.length === 1 ? t('systems.homeSingular') : t('systems.homePlural')}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {userSystems.map((sys, idx) => {
            const isActive = sys.id === activeSystemId;
            const isEven = idx % 2 === 0;
            const isSysEsp32Online = isActive && activeEsp32Enabled && esp32Online;
            const rawDisplayLevel =
              isSysEsp32Online && typeof esp32Data.level === 'number'
                ? esp32Data.level
                : sys.level;
            const displayLevel = Number.isFinite(Number(rawDisplayLevel))
              ? Number(rawDisplayLevel) > 1
                ? Number(rawDisplayLevel) / 100
                : Math.max(0, Math.min(1, Number(rawDisplayLevel)))
              : 0;
            const rawDisplayPressure =
              isSysEsp32Online && typeof esp32Data.pressure === 'number'
                ? esp32Data.pressure
                : sys.pressure;
            const displayPressure = Number.isFinite(Number(rawDisplayPressure))
              ? Number(rawDisplayPressure).toFixed(1)
              : '0.0';

            return (
              <div
                key={sys.id}
                className={`p-5 rounded-3xl text-white flex flex-col justify-between gap-3 shadow-lg relative overflow-hidden transition-all border ${
                  isEven
                    ? 'bg-gradient-to-br from-[#0B2239] via-[#0E3358] to-[#0284C7] border-cyan-400/20 shadow-cyan-950/30'
                    : 'bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0E7490] border-cyan-500/20 shadow-slate-950/40'
                } ${isActive ? 'ring-2 ring-cyan-400 shadow-cyan-500/25' : ''}`}
              >
                {/* Parte Superior: Nombre y Código / IP ESP32 */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full backdrop-blur-md uppercase tracking-wider ${
                          isActive
                            ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/30'
                            : 'bg-white/15 text-white/90'
                        }`}
                      >
                        {isActive ? t('systems.activeHome') : t('systems.linked')}
                      </span>

                      {isSysEsp32Online && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-cyan-400/20 text-cyan-200 border border-cyan-300/30">
                          <Wifi className="w-2.5 h-2.5" />
                          <span>ESP32</span>
                        </span>
                      )}
                    </div>
                    <h4 className="text-xl font-black mt-1.5 leading-tight">{sys.name}</h4>
                    <p className="text-xs text-slate-200/80 font-medium mt-0.5 truncate max-w-[200px]">
                      {sys.address}
                    </p>
                  </div>

                  <span className="font-mono text-[11px] font-black bg-black/25 border border-white/10 px-2.5 py-1 rounded-xl shrink-0">
                    {sys.esp32Ip || sys.deviceId || `ESP32-${idx + 1}`}
                  </span>
                </div>

                {/* Métricas de Telemetría */}
                <div className="grid grid-cols-3 gap-2 bg-black/25 backdrop-blur-xs p-2.5 rounded-2xl text-center text-xs border border-white/10">
                  <div>
                    <span className="block text-[10px] text-slate-300">{t('systems.cistern')}</span>
                    <span className="font-extrabold">{Math.round(displayLevel * 100)}%</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-300">{t('systems.pressure')}</span>
                    <span className="font-extrabold">{displayPressure} bar</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-300">{t('systems.valve')}</span>
                    <span className="font-extrabold">
                      {sys.valveOpen ? t('systems.valveOpen') : t('systems.valveClosed')}
                    </span>
                  </div>
                </div>

                {/* Acciones */}
                <div className="flex items-center justify-between gap-2 pt-1">
                  {userSystems.length > 1 && !isActive && (
                    <button
                      type="button"
                      onClick={() => unlinkSystem(sys.id)}
                      className="p-2 rounded-xl bg-white/10 hover:bg-rose-500 text-white transition cursor-pointer"
                      title={t('systems.unlinkTooltip')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleSelectSystem(sys.id)}
                    className="flex-1 ml-auto py-2 px-4 rounded-xl bg-white text-slate-900 font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-sm hover:bg-cyan-50 transition active:scale-95 cursor-pointer"
                  >
                    <span>{isActive ? t('systems.monitoringNow') : t('systems.selectHome')}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-cyan-600" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ============================================================== */}
      {/* 3. GRÁFICA EN TIEMPO REAL DE ESTABILIDAD DE CONEXIÓN ESP32     */}
      {/* ============================================================== */}
      <GraficaEstabilidadEsp32
        key={activeSystem?.id || 'default'}
        systemName={activeSystem?.name}
        linkedIp={activeSystem?.esp32Ip || activeEsp32Host}
        isConnected={activeEsp32Enabled && esp32Online}
        isEnabled={activeEsp32Enabled}
        wifiRssi={esp32Data?.wifiRssi ?? null}
        isEnglish={isEnglish}
      />

      {/* Bottom Sheet / Modal Inicial: Nuevo Sistema */}
      {isNewSystemSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs"
          onClick={() => setIsNewSystemSheetOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white dark:bg-[#0E1A29] border-t sm:border border-slate-200 dark:border-slate-800 rounded-t-[32px] sm:rounded-[32px] p-6 pb-[calc(env(safe-area-inset-bottom,0px)+28px)] shadow-2xl text-center"
          >
            {/* Indicador superior estilo Bottom Sheet */}
            <div className="w-12 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto mb-5" />

            <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white pb-4 border-b border-slate-100 dark:border-slate-800">
              {t('systems.modalTitle')}
            </h3>

            {/* Ícono representativo vectorial IoT ESP32 (sin imágenes externas rotas ni desactualizadas) */}
            <div className="my-6 flex justify-center">
              <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-cyan-500/15 via-sky-500/15 to-blue-600/20 border border-cyan-500/30 flex items-center justify-center shadow-lg shadow-cyan-500/10">
                <div className="relative flex items-center justify-center">
                  <Cpu className="w-12 h-12 text-cyan-500 dark:text-cyan-400" strokeWidth={1.8} />
                  <span className="absolute -top-1.5 -right-2 w-6 h-6 rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 text-white flex items-center justify-center shadow-md">
                    <Wifi className="w-3.5 h-3.5" strokeWidth={2.5} />
                  </span>
                </div>
              </div>
            </div>

            <p className="text-base sm:text-lg font-black text-slate-900 dark:text-white mb-6">
              {t('systems.modalHeading')}
            </p>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => {
                  setIsNewSystemSheetOpen(false);
                  onNavigateToAddSystem?.();
                }}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#0E3358] to-[#0284C7] hover:from-[#0B2239] hover:to-[#0369A1] text-white font-black text-sm shadow-lg shadow-cyan-500/25 active:scale-[0.99] transition cursor-pointer"
              >
                {t('systems.modalAdd')}
              </button>

              <button
                type="button"
                onClick={() => setIsNewSystemSheetOpen(false)}
                className="w-full py-3.5 rounded-2xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-black text-sm active:scale-[0.99] transition cursor-pointer"
              >
                {t('systems.modalExit')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PantallaMisSistemas;
