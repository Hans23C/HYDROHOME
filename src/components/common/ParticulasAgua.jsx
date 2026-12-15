import { useMemo } from 'react';
import { Particles, ParticlesProvider } from '@tsparticles/react';
import { loadSlim } from '@tsparticles/slim';

/**
 * ParticulasAgua
 * Componente de partículas acuáticas interactivo y optimizado para Hydro Home.
 * Reacciona a toques y gestos en pantalla (dispersión y generación de gotas/burbujas).
 */
export const ParticulasAgua = ({ className = 'absolute inset-0 pointer-events-auto z-0' }) => {
  // Configuración de tsParticles optimizada para celulares Android (sin saturar GPU ni DPR 3x)
  const options = useMemo(() => {
    const isMobile =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)')?.matches || window.innerWidth < 768);

    return {
      fullScreen: { enable: false },
      fpsLimit: isMobile ? 30 : 60,
      detectRetina: !isMobile,
      pauseOnBlur: true,
      pauseOnOutsideViewport: true,
      background: {
        color: { value: 'transparent' },
      },
      particles: {
        number: {
          value: isMobile ? 18 : 34,
          density: {
            enable: true,
            width: 500,
            height: 800,
          },
        },
        color: {
          value: ['#38BDF8', '#06B6D4', '#67E8F9', '#E0F2FE'],
        },
        shape: {
          type: 'circle',
        },
        opacity: {
          value: { min: 0.25, max: 0.72 },
          animation: {
            enable: !isMobile,
            speed: 1.2,
            sync: false,
          },
        },
        size: {
          value: { min: 1.5, max: 4.0 },
          animation: {
            enable: !isMobile,
            speed: 1.5,
            sync: false,
          },
        },
        links: {
          enable: true,
          distance: isMobile ? 75 : 85,
          color: '#38BDF8',
          opacity: 0.22,
          width: 1,
        },
        move: {
          enable: true,
          speed: isMobile ? 0.65 : 0.85,
          direction: 'none',
          random: true,
          straight: false,
          outModes: {
            default: 'out',
          },
        },
      },
      interactivity: {
        detectsOn: 'window',
        events: {
          onClick: {
            enable: true,
            mode: isMobile ? ['bubble'] : ['push', 'bubble'],
          },
          onHover: {
            enable: !isMobile,
            mode: 'repulse',
            parallax: {
              enable: !isMobile,
              force: 25,
              smooth: 10,
            },
          },
          resize: true,
        },
        modes: {
          push: {
            quantity: 3,
          },
          repulse: {
            distance: 90,
            duration: 0.4,
            speed: 1,
          },
          bubble: {
            distance: 130,
            size: 6,
            duration: 0.6,
            opacity: 0.85,
          },
        },
      },
    };
  }, []);

  return (
    <div className={className}>
      <ParticlesProvider init={loadSlim}>
        <Particles
          id="hydro-water-particles"
          options={options}
          className="w-full h-full"
        />
      </ParticlesProvider>
    </div>
  );
};

export default ParticulasAgua;
