import { useRef, useEffect, useState, useId } from 'react';
import { Pause, Play, Gauge } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

/**
 * Ilustración SVG a color de tubería hidráulica con corriente de agua y flechas de caudal
 */
const IconoFlujoTuberia = ({ active }) => {
  const uid = useId().replace(/:/g, '');

  return (
    <div
      className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border shadow-xs transition-colors ${
        active
          ? 'bg-gradient-to-br from-cyan-100 to-teal-100 dark:from-cyan-500/20 dark:to-teal-600/25 border-cyan-400/35'
          : 'bg-gradient-to-br from-slate-100 to-cyan-50 dark:from-slate-800/80 dark:to-cyan-950/40 border-slate-300/60 dark:border-slate-700/70'
      }`}
    >
      <svg viewBox="0 0 40 40" className="w-8 h-8" aria-hidden="true">
        <defs>
          <linearGradient id={`pipeWater-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#22D3EE" />
            <stop offset="100%" stopColor="#0D9488" />
          </linearGradient>
          <linearGradient id={`pipeMetal-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="50%" stopColor="#0284C7" />
            <stop offset="100%" stopColor="#0F766E" />
          </linearGradient>
        </defs>

        {/* Cuerpo de la tubería con flujo en tonos cian y turquesa */}
        <rect
          x="7"
          y="13"
          width="26"
          height="14"
          rx="4"
          fill={`url(#pipeWater-${uid})`}
          fillOpacity={active ? '0.95' : '0.45'}
        />

        {/* Brillo superior 3D de la tubería */}
        <path
          d="M9 16.2H31"
          stroke="#ECFEFF"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeOpacity="0.6"
        />

        {/* Bridas izquierda y derecha */}
        <rect x="4" y="10.5" width="4.5" height="19" rx="2.2" fill={`url(#pipeMetal-${uid})`} />
        <rect x="31.5" y="10.5" width="4.5" height="19" rx="2.2" fill={`url(#pipeMetal-${uid})`} />

        {/* Flechas direccionales de caudal en movimiento */}
        <path
          d="M14.5 16.5L18.5 20L14.5 23.5"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity={active ? '0.95' : '0.65'}
        />
        <path
          d="M21.5 16.5L25.5 20L21.5 23.5"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity={active ? '0.95' : '0.4'}
        />
      </svg>
    </div>
  );
};

const safeRoundRect = (ctx, x, y, w, h, r) => {
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  const rad = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
};

export const AnimacionFlujoAgua = ({
  initialFlowing = true,
  pressure = 3.2,
  flowRate = 14.5,
}) => {
  const { t } = useLanguage();
  const [manualToggle, setManualToggle] = useState({ base: initialFlowing, value: null });
  const isFlowing =
    manualToggle.base === initialFlowing && manualToggle.value !== null
      ? manualToggle.value
      : initialFlowing;
  const canvasRef = useRef(null);
  const animFrameRef = useRef(null);
  const phaseRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const isMobile =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)')?.matches || window.innerWidth < 768);
    const frameInterval = isMobile ? 33 : 16;
    let lastFrameTime = 0;
    let isVisible = true;
    let isDocVisible = typeof document === 'undefined' || !document.hidden;
    let isDarkCached = document.documentElement.classList.contains('dark');
    let stopped = false;

    const themeObserver = new MutationObserver(() => {
      isDarkCached = document.documentElement.classList.contains('dark');
      if (!isFlowing) drawFrame();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    const updateSize = () => {
      if (canvas.parentElement) {
        const rect = canvas.parentElement.getBoundingClientRect();
        if (rect.width > 0 && canvas.width !== Math.floor(rect.width)) {
          canvas.width = Math.floor(rect.width);
        }
      }
    };
    updateSize();

    const drawFrame = () => {
      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      const pipeY = height / 2 - 14;
      const pipeH = 28;
      const radius = 14;

      ctx.save();
      ctx.beginPath();
      safeRoundRect(ctx, 4, pipeY, Math.max(20, width - 8), pipeH, radius);
      ctx.fillStyle = isDarkCached ? '#091624' : '#E2E8F0';
      ctx.fill();
      ctx.clip();

      if (isFlowing) {
        const grad = ctx.createLinearGradient(0, pipeY, width, pipeY);
        grad.addColorStop(0, '#0284C7');
        grad.addColorStop(0.5, '#38BDF8');
        grad.addColorStop(1, '#0284C7');
        ctx.fillStyle = grad;
        ctx.fillRect(4, pipeY, width - 8, pipeH);

        const count = isMobile ? 7 : 10;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
        for (let i = 0; i < count; i++) {
          const tVal = (i / count + phaseRef.current) % 1.0;
          const x = 4 + tVal * (width - 8);
          const y = pipeY + pipeH / 2 + Math.sin(tVal * Math.PI * 4 + i) * 4;
          const r = 2.2 + (i % 2) * 1.1;

          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
        ctx.fillRect(4, pipeY, width - 8, pipeH);
      }

      ctx.restore();

      ctx.beginPath();
      safeRoundRect(ctx, 4, pipeY, Math.max(20, width - 8), pipeH, radius);
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = isDarkCached
        ? 'rgba(56, 189, 248, 0.45)'
        : 'rgba(8, 127, 173, 0.4)';
      ctx.stroke();
    };

    const scheduleNext = () => {
      if (stopped || !isFlowing || animFrameRef.current !== null) return;
      if (isVisible && isDocVisible) {
        animFrameRef.current = requestAnimationFrame(render);
      }
    };

    const render = (now = 0) => {
      animFrameRef.current = null;
      if (stopped || !isVisible || !isDocVisible) return;

      if (now - lastFrameTime >= frameInterval || lastFrameTime === 0) {
        lastFrameTime = now;
        if (isFlowing) {
          phaseRef.current = (phaseRef.current + (isMobile ? 0.055 : 0.04)) % 1.0;
        }
        drawFrame();
      }

      if (isFlowing) {
        scheduleNext();
      }
    };

    const handleResize = () => {
      updateSize();
      if (!isFlowing) drawFrame();
    };
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    if (resizeObserver && canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }

    const handleVisibility = () => {
      isDocVisible = !document.hidden;
      if (isDocVisible && isFlowing) {
        lastFrameTime = 0;
        scheduleNext();
      } else if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    let intersectionObserver = null;
    if (typeof IntersectionObserver !== 'undefined') {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          isVisible = Boolean(entries[0]?.isIntersecting);
          if (isVisible && isFlowing) {
            lastFrameTime = 0;
            scheduleNext();
          } else if (animFrameRef.current !== null) {
            cancelAnimationFrame(animFrameRef.current);
            animFrameRef.current = null;
          }
        },
        { threshold: 0.01 }
      );
      intersectionObserver.observe(canvas);
    }

    drawFrame();
    if (isFlowing) scheduleNext();

    return () => {
      stopped = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      themeObserver.disconnect();
      if (intersectionObserver) intersectionObserver.disconnect();
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
      if (resizeObserver) resizeObserver.disconnect();
    };
  }, [isFlowing]);

  return (
    <div className="liquid-glass p-5 sm:p-6 overflow-hidden space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <IconoFlujoTuberia active={isFlowing} />
          <div className="min-w-0">
            <h4 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white truncate">
              {t('flow.title')}
            </h4>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {isFlowing
                ? pressure !== null && pressure !== undefined
                  ? t('flow.activePressure', { pressure: Number(pressure).toFixed(1) })
                  : t('flow.activeNoSensor')
                : t('flow.paused')}
            </p>
          </div>
        </div>

        <button
          onClick={() => setManualToggle({ base: initialFlowing, value: !isFlowing })}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 border transition shrink-0 cursor-pointer ${
            isFlowing
              ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-400/30'
              : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-400/30'
          }`}
        >
          {isFlowing ? (
            <>
              <Pause className="w-4 h-4" /> {t('flow.pause')}
            </>
          ) : (
            <>
              <Play className="w-4 h-4" /> {t('flow.resume')}
            </>
          )}
        </button>
      </div>

      <div className="h-14 w-full">
        <canvas ref={canvasRef} width={450} height={56} className="w-full h-full block" />
      </div>

      <div className="flex items-center justify-between text-xs sm:text-sm pt-3 border-t border-slate-200 dark:border-sky-400/15">
        <span className="font-mono text-sky-600 dark:text-sky-400 font-bold flex items-center gap-1.5">
          <Gauge className="w-4 h-4" />
          {flowRate === null || flowRate === undefined
            ? t('flow.noSensor')
            : isFlowing
            ? `${Number(flowRate).toFixed(1)} L/min`
            : '0.0 L/min'}
        </span>
        <span className="text-slate-500 dark:text-slate-400 font-medium">
          {t('flow.pressureLabel')}{' '}
          <strong className="text-slate-800 dark:text-slate-200">
            {pressure === null || pressure === undefined
              ? t('flow.pressureNoSensor')
              : isFlowing
              ? `${Number(pressure).toFixed(1)} bar`
              : '0.0 bar'}
          </strong>
        </span>
      </div>
    </div>
  );
};
