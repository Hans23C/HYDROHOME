import { AnimatePresence } from 'motion/react';
import { useAuth } from '../../context/AuthContext';
import { NordToast } from './NordToast';

const MAX_VISIBLE_TOASTS = 1;

export const NordToastGroup = ({ insideFrame = false }) => {
  const { toasts, removeToast, notificacionesActivas } = useAuth();

  // Respeta el interruptor de notificaciones de Mi Perfil (solo permite avisos con force: true)
  const eligibleToasts = Array.isArray(toasts)
    ? notificacionesActivas
      ? toasts
      : toasts.filter((toast) => toast.force)
    : [];

  // Garantiza estrictamente 1 sola notificación visible a la vez (maxVisible = 1)
  const activeToast =
    eligibleToasts.length > 0
      ? eligibleToasts.slice(-MAX_VISIBLE_TOASTS)[0]
      : null;

  const positioningMode = insideFrame ? 'absolute' : 'fixed';

  return (
    <div
      aria-label="Notificaciones del sistema"
      className={`${positioningMode} top-[calc(env(safe-area-inset-top,0px)+68px)] left-3 right-3 mx-auto max-w-md z-40 pointer-events-none flex flex-col items-center`}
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
  );
};

export default NordToastGroup;
