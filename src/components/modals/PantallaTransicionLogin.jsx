import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import lottie from 'lottie-web/build/player/lottie_light';

const LOGIN_ANIMATION_URL = '/assets/Animaciones/login_loading.json';
const ANIMATION_SPEED = 1.6; // 4.0s a 1.6x = 2.5s exactos de reproducción limpia
const SAFETY_FALLBACK_MS = 2700;

export const PantallaTransicionLogin = ({ onComplete }) => {
  const containerRef = useRef(null);
  const onCompleteRef = useRef(onComplete);
  const completedRef = useRef(false);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    let cancelled = false;
    let animationInstance = null;

    const triggerCompleteOnce = () => {
      if (completedRef.current || cancelled) return;
      completedRef.current = true;
      onCompleteRef.current?.();
    };

    const fallbackTimer = setTimeout(triggerCompleteOnce, SAFETY_FALLBACK_MS);

    const loadLottie = async () => {
      try {
        const response = await fetch(LOGIN_ANIMATION_URL, { cache: 'no-cache' });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const animationData = await response.json();
        if (cancelled || !containerRef.current) return;

        animationInstance = lottie.loadAnimation({
          container: containerRef.current,
          renderer: 'svg',
          loop: false,
          autoplay: true,
          animationData,
        });

        animationInstance.setSpeed(ANIMATION_SPEED);
        animationInstance.addEventListener('complete', triggerCompleteOnce);
      } catch {
        // Si fallara la carga, el fallbackTimer garantiza la entrada limpia a HYDROHOME
      }
    };

    loadLottie();

    return () => {
      cancelled = true;
      clearTimeout(fallbackTimer);
      if (animationInstance) {
        animationInstance.removeEventListener('complete', triggerCompleteOnce);
        animationInstance.destroy();
      }
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.28, ease: 'easeInOut' }}
      role="status"
      aria-live="polite"
      aria-label="Iniciando HYDROHOME"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 px-6 select-none overflow-hidden"
    >
      {/* Resplandor sutil acorde a HYDROHOME (sin blur GPU costoso en Android) */}
      <div
        aria-hidden="true"
        className="absolute w-80 h-80 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(6,182,212,0.22) 0%, rgba(6,182,212,0) 70%)' }}
      />

      {/* Reproductor Lottie de /assets/Animaciones/login_loading.json */}
      <div
        ref={containerRef}
        className="relative z-10 w-56 h-56 sm:w-64 sm:h-64 flex items-center justify-center"
      />

      <p className="relative z-10 text-sm font-semibold text-cyan-300 tracking-wide mt-4">
        Iniciando HYDROHOME...
      </p>
    </motion.div>
  );
};

export default PantallaTransicionLogin;
