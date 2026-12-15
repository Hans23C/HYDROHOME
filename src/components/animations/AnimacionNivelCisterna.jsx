import { useRef, useEffect, useId } from 'react';
import { useLanguage } from '../../context/LanguageContext';

/**
 * Ilustración SVG 3D de gota/tanque de agua con reflejo especular y ondas internas
 */
const IconoCisterna3D = () => {
  const uid = useId().replace(/:/g, '');

  return (
    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-100 to-cyan-100 dark:from-sky-500/20 dark:to-cyan-600/25 border border-sky-400/30 flex items-center justify-center shrink-0 shadow-xs">
      <svg viewBox="0 0 40 40" className="w-8 h-8" aria-hidden="true">
        <defs>
          <linearGradient id={`cisternDropOuter-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#7DD3FC" />
            <stop offset="50%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
          <linearGradient id={`cisternWaveDeep-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0EA5E9" />
            <stop offset="100%" stopColor="#0369A1" />
          </linearGradient>
          <linearGradient id={`cisternWaveTop-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#BAE6FD" />
            <stop offset="100%" stopColor="#38BDF8" />
          </linearGradient>
          <clipPath id={`cisternClip-${uid}`}>
            <path d="M20 5C20 5 9.5 16.5 9.5 24C9.5 29.8 14.2 34.5 20 34.5C25.8 34.5 30.5 29.8 30.5 24C30.5 16.5 20 5 20 5Z" />
          </clipPath>
        </defs>

        {/* Cuerpo principal 3D de la gota */}
        <path
          d="M20 5C20 5 9.5 16.5 9.5 24C9.5 29.8 14.2 34.5 20 34.5C25.8 34.5 30.5 29.8 30.5 24C30.5 16.5 20 5 20 5Z"
          fill={`url(#cisternDropOuter-${uid})`}
        />

        {/* Ondas internas con profundidad */}
        <g clipPath={`url(#cisternClip-${uid})`}>
          <path
            d="M8 22.5Q14 19.8 20 22.5T32 22.5V36H8Z"
            fill={`url(#cisternWaveTop-${uid})`}
            fillOpacity="0.45"
          />
          <path
            d="M8 25Q14 27.6 20 25T32 25V36H8Z"
            fill={`url(#cisternWaveDeep-${uid})`}
          />
          <path
            d="M8 25Q14 27.6 20 25T32 25"
            fill="none"
            stroke="#E0F2FE"
            strokeWidth="1.2"
            strokeOpacity="0.85"
          />
        </g>

        {/* Reflejo especular 3D */}
        <path
          d="M14.2 19.2C13 21.8 12.9 24.7 14 27.1"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
          strokeOpacity="0.88"
        />
        <circle cx="15.8" cy="15.6" r="1.15" fill="#FFFFFF" fillOpacity="0.85" />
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

export const AnimacionNivelCisterna = ({
  initialLevel = 0.68,
  capacity = 5000,
  title = 'Cisterna Principal',
}) => {
  const { isEnglish, t } = useLanguage();
  const level = Math.max(0.0, Math.min(1.0, Number(initialLevel) || 0));

  const canvasRef = useRef(null);
  const animFrameRef = useRef(null);
  const phaseRef = useRef({ wave: 0, bubble: 0 });

  const getStatusInfo = (val) => {
    if (val >= 0.70) return { text: t('cistern.optimal'), color: '#10B981' };
    if (val >= 0.40) return { text: t('cistern.normal'), color: '#0EA5E9' };
    if (val >= 0.20) return { text: t('cistern.medium'), color: '#F59E0B' };
    return { text: t('cistern.critical'), color: '#EF4444' };
  };

  const status = getStatusInfo(level);
  const currentLiters = Math.round(capacity * level).toLocaleString();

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

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            updateSize();
          })
        : null;
    if (resizeObserver && canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }

    const scheduleNext = () => {
      if (stopped || animFrameRef.current !== null) return;
      if (isVisible && isDocVisible) {
        animFrameRef.current = requestAnimationFrame(render);
      }
    };

    const render = (now = 0) => {
      animFrameRef.current = null;
      if (stopped || !isVisible || !isDocVisible) return;

      if (now - lastFrameTime >= frameInterval || lastFrameTime === 0) {
        lastFrameTime = now;
        const speedFactor = isMobile ? 1.6 : 1;
        phaseRef.current.wave = (phaseRef.current.wave + 0.025 * speedFactor) % (Math.PI * 2);
        phaseRef.current.bubble = (phaseRef.current.bubble + 0.012 * speedFactor) % 1.0;

        const width = canvas.width;
        const height = canvas.height;
        ctx.clearRect(0, 0, width, height);

        const paddingX = 8;
        const paddingY = 12;
        const tankWidth = Math.max(40, width - paddingX * 2);
        const tankHeight = Math.max(40, height - paddingY * 2);
        const radius = 16;

        ctx.save();
        ctx.beginPath();
        safeRoundRect(ctx, paddingX, paddingY, tankWidth, tankHeight, radius);
        ctx.fillStyle = isDarkCached ? '#091624' : '#E2E8F0';
        ctx.fill();
        ctx.clip();

        const waterHeight = tankHeight * level;
        const waterSurfaceY = paddingY + tankHeight - waterHeight;
        const stepX = isMobile ? 8 : 4;

        ctx.beginPath();
        ctx.moveTo(paddingX, waterSurfaceY);
        for (let x = paddingX; x <= paddingX + tankWidth; x += stepX) {
          const nx = (x - paddingX) / tankWidth;
          const y = waterSurfaceY + Math.sin(nx * Math.PI * 2 + phaseRef.current.wave) * 4;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(paddingX + tankWidth, paddingY + tankHeight);
        ctx.lineTo(paddingX, paddingY + tankHeight);
        ctx.closePath();

        const backGrad = ctx.createLinearGradient(0, waterSurfaceY, 0, paddingY + tankHeight);
        backGrad.addColorStop(0, 'rgba(2, 132, 199, 0.45)');
        backGrad.addColorStop(1, 'rgba(7, 89, 133, 0.7)');
        ctx.fillStyle = backGrad;
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(paddingX, waterSurfaceY);
        for (let x = paddingX; x <= paddingX + tankWidth; x += stepX) {
          const nx = (x - paddingX) / tankWidth;
          const y = waterSurfaceY + Math.cos(nx * Math.PI * 2.5 + phaseRef.current.wave + 1.2) * 5;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(paddingX + tankWidth, paddingY + tankHeight);
        ctx.lineTo(paddingX, paddingY + tankHeight);
        ctx.closePath();

        const frontGrad = ctx.createLinearGradient(0, waterSurfaceY, 0, paddingY + tankHeight);
        frontGrad.addColorStop(0, 'rgba(56, 189, 248, 0.85)');
        frontGrad.addColorStop(0.5, 'rgba(14, 165, 233, 0.9)');
        frontGrad.addColorStop(1, 'rgba(3, 105, 161, 0.95)');
        ctx.fillStyle = frontGrad;
        ctx.fill();

        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        const bubbleCount = isMobile ? 5 : 8;
        for (let i = 0; i < bubbleCount; i++) {
          const seed = i * 0.73;
          const cycle = (phaseRef.current.bubble + seed) % 1.0;
          const bx = paddingX + tankWidth * (0.15 + ((i * 0.11) % 0.7));
          const by = paddingY + tankHeight - waterHeight * cycle;
          const wiggleX = bx + Math.sin(cycle * Math.PI * 4 + i) * 3;
          const bRadius = 1.8 + (i % 3) * 0.9;

          if (by >= waterSurfaceY) {
            ctx.beginPath();
            ctx.arc(wiggleX, by, bRadius, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        if (level < 0.25 && level > 0) {
          const streamX = paddingX + tankWidth * 0.5 - 5;
          const streamGrad = ctx.createLinearGradient(0, 0, 0, waterSurfaceY);
          streamGrad.addColorStop(0, 'rgba(56, 189, 248, 0.9)');
          streamGrad.addColorStop(1, 'rgba(255, 255, 255, 0.95)');
          ctx.fillStyle = streamGrad;
          ctx.fillRect(streamX, 0, 10, waterSurfaceY);
        }

        ctx.restore();

        ctx.beginPath();
        safeRoundRect(ctx, paddingX, paddingY, tankWidth, tankHeight, radius);
        ctx.lineWidth = 2;
        ctx.strokeStyle = isDarkCached
          ? 'rgba(56, 189, 248, 0.45)'
          : 'rgba(8, 127, 173, 0.35)';
        ctx.stroke();

        const capWidth = 42;
        const capHeight = 8;
        ctx.beginPath();
        safeRoundRect(ctx, paddingX + tankWidth / 2 - capWidth / 2, paddingY - 5, capWidth, capHeight, 4);
        ctx.fillStyle = '#38BDF8';
        ctx.fill();
      }

      scheduleNext();
    };

    const handleVisibility = () => {
      isDocVisible = !document.hidden;
      if (isDocVisible) {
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
          if (isVisible) {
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

    scheduleNext();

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
  }, [level]);

  return (
    <div className="liquid-glass p-5 sm:p-6 overflow-hidden space-y-4">
      {/* Cabecera amplia */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <IconoCisterna3D />
          <div className="min-w-0">
            <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white truncate">
              {title}
            </h3>
            <p className="text-xs sm:text-sm font-semibold truncate mt-0.5" style={{ color: status.color }}>
              {status.text} · {currentLiters} L {t('cistern.of')} {capacity.toLocaleString()} L
            </p>
          </div>
        </div>

        <span className="font-mono text-3xl sm:text-4xl font-extrabold text-sky-500 dark:text-sky-400 shrink-0 tabular-nums">
          {Math.round(level * 100)}%
        </span>
      </div>

      {/* Tanque de agua a ancho completo */}
      <div className="w-full h-[175px] sm:h-[190px] relative">
        <canvas
          ref={canvasRef}
          width={380}
          height={180}
          className="w-full h-full block"
        />
      </div>

      {/* Línea informativa discreta de telemetría real (sin botones de simulación) */}
      <div className="pt-2.5 border-t border-slate-200/80 dark:border-sky-400/15 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
          <span>
            {isEnglish ? 'Live ESP32 sensor reading' : 'Lectura en tiempo real · ESP32'}
          </span>
        </span>
        <span className="font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          ESP32-NIV-01
        </span>
      </div>
    </div>
  );
};
