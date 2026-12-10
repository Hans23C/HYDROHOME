import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';
import { NordVisuallyHidden } from './NordVisuallyHidden';

const VARIANT_CONFIGS = {
  info: {
    icon: Info,
    border: 'border-cyan-500/35',
    iconBg: 'bg-cyan-500/15 text-cyan-400',
    barColor: 'bg-cyan-400',
  },
  success: {
    icon: CheckCircle2,
    border: 'border-emerald-500/35',
    iconBg: 'bg-emerald-500/15 text-emerald-400',
    barColor: 'bg-emerald-400',
  },
  warning: {
    icon: AlertTriangle,
    border: 'border-amber-500/40',
    iconBg: 'bg-amber-500/15 text-amber-400',
    barColor: 'bg-amber-400',
  },
  danger: {
    icon: AlertCircle,
    border: 'border-rose-500/40',
    iconBg: 'bg-rose-500/15 text-rose-400',
    barColor: 'bg-rose-400',
  },
};

export const NordToast = ({
  id,
  title,
  message,
  variant = 'info',
  actionText,
  onAction,
  duration = 3200,
  onDismiss,
}) => {
  const cfg = VARIANT_CONFIGS[variant] || VARIANT_CONFIGS.info;
  const Icon = cfg.icon;
  const effectiveDuration =
    typeof duration === 'number' && duration > 0 ? duration : 3200;

  const onDismissRef = useRef(onDismiss);
  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    const timer = setTimeout(() => {
      onDismissRef.current?.(id);
    }, effectiveDuration);
    return () => clearTimeout(timer);
  }, [id, effectiveDuration]);

  const handleDragEnd = (_, info) => {
    const swipedUp = info.offset.y < -22 || info.velocity.y < -180;
    const swipedSide = Math.abs(info.offset.x) > 55 || Math.abs(info.velocity.x) > 260;
    if (swipedUp || swipedSide) {
      onDismissRef.current?.(id);
    }
  };

  return (
    <motion.div
      layout
      drag
      dragConstraints={{ top: -60, bottom: 0, left: -120, right: 120 }}
      dragElastic={0.25}
      dragSnapToOrigin
      onDragEnd={handleDragEnd}
      initial={{ opacity: 0, y: -14, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -14, scale: 0.95 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      role="status"
      aria-live="polite"
      className={`pointer-events-auto relative w-full overflow-hidden px-3.5 py-2.5 rounded-2xl backdrop-blur-md bg-slate-900/90 dark:bg-slate-800/95 border ${cfg.border} shadow-lg flex items-center justify-between gap-2.5 text-white select-none touch-pan-y cursor-grab active:cursor-grabbing`}
    >
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <div
          className={`shrink-0 w-7 h-7 rounded-xl flex items-center justify-center ${cfg.iconBg}`}
        >
          <Icon className="w-4 h-4" />
        </div>

        <div className="min-w-0 flex-1">
          {title && (
            <p className="font-bold text-xs sm:text-[13px] text-white truncate leading-tight">
              {title}
            </p>
          )}
          {message && (
            <p className="text-[11px] sm:text-xs text-slate-300 truncate leading-snug mt-0.5">
              {message}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {actionText && onAction && (
          <button
            type="button"
            onClick={() => onAction(id)}
            className="px-2 py-1 rounded-lg bg-cyan-500/20 text-[10px] font-extrabold uppercase tracking-wider text-cyan-300 hover:bg-cyan-500/30 transition cursor-pointer"
          >
            {actionText}
          </button>
        )}

        <button
          type="button"
          onClick={() => onDismiss?.(id)}
          className="shrink-0 w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          title="Cerrar notificación"
        >
          <X className="w-3.5 h-3.5" />
          <NordVisuallyHidden>Cerrar</NordVisuallyHidden>
        </button>
      </div>

      {/* Barra de progreso discreta sincronizada al autocierre (3.2s) */}
      <div
        className={`absolute bottom-0 left-0 h-[2px] ${cfg.barColor} opacity-80`}
        style={{ animation: `shrinkWidth ${effectiveDuration}ms linear forwards` }}
      />
    </motion.div>
  );
};

export default NordToast;
