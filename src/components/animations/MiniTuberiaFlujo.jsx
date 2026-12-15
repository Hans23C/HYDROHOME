import { useRef, useEffect } from 'react';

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

export const MiniTuberiaFlujo = ({ color = '#10B981', isDark = true }) => {
  const canvasRef = useRef(null);
  const phaseRef = useRef(0);
  const animFrameRef = useRef(null);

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
    let stopped = false;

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
        phaseRef.current = (phaseRef.current + (isMobile ? 0.05 : 0.035)) % 1.0;
        const width = canvas.width;
        const height = canvas.height;
        ctx.clearRect(0, 0, width, height);

        // Canal
        ctx.save();
        ctx.beginPath();
        safeRoundRect(ctx, 0, 0, width, height, 6);
        ctx.fillStyle = isDark ? '#132233' : '#E2E8F0';
        ctx.fill();
        ctx.clip();

        // Flujo de fondo con gradiente
        const grad = ctx.createLinearGradient(0, 0, width, 0);
        grad.addColorStop(0, `${color}40`);
        grad.addColorStop(0.5, `${color}CC`);
        grad.addColorStop(1, `${color}60`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        // Gotas en movimiento
        ctx.fillStyle = '#FFFFFF';
        for (let i = 0; i < 5; i++) {
          const t = (i / 5.0 + phaseRef.current) % 1.0;
          const x = t * width;
          ctx.beginPath();
          ctx.arc(x, height / 2, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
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
      if (intersectionObserver) intersectionObserver.disconnect();
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
    };
  }, [color, isDark]);

  return (
    <div className="w-full h-3">
      <canvas ref={canvasRef} width={280} height={12} className="w-full h-full block" />
    </div>
  );
};
