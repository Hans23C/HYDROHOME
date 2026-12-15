import { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { PantallaIniciarSesion } from './views/PantallaIniciarSesion';
import { Encabezado } from './components/layout/Encabezado';
import { BarraNavegacion } from './components/layout/BarraNavegacion';
import { DialogoCerrarSesion } from './components/modals/DialogoCerrarSesion';
import { NordToastGroup } from './components/nord/NordToastGroup';
import { fetchEsp32Status } from './services/esp32Service';
import { Monitor, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';

// Vistas y módulos pesados cargados bajo demanda para arranque instantáneo y menor uso de RAM en Android
const lazyNamed = (loader, exportName) =>
  lazy(() => loader().then((m) => ({ default: m[exportName] })));

const PantallaActivacionCuenta = lazyNamed(
  () => import('./views/PantallaActivacionCuenta'),
  'PantallaActivacionCuenta'
);
const PantallaTransicionLogin = lazyNamed(
  () => import('./components/modals/PantallaTransicionLogin'),
  'PantallaTransicionLogin'
);
const PanelInicio = lazyNamed(() => import('./views/PanelInicio'), 'PanelInicio');
const PantallaConsumo = lazyNamed(() => import('./views/PantallaConsumo'), 'PantallaConsumo');
const PantallaMisSistemas = lazyNamed(
  () => import('./views/PantallaMisSistemas'),
  'PantallaMisSistemas'
);
const PantallaAutonomiaAgua = lazyNamed(
  () => import('./views/PantallaAutonomiaAgua'),
  'PantallaAutonomiaAgua'
);
const PantallaPerfil = lazyNamed(() => import('./views/PantallaPerfil'), 'PantallaPerfil');
const ChatAyudaInteligente = lazyNamed(
  () => import('./views/ChatAyudaInteligente'),
  'ChatAyudaInteligente'
);
const PantallaContactarServicios = lazyNamed(
  () => import('./views/PantallaContactarServicios'),
  'PantallaContactarServicios'
);
const PantallaEditarAvatar = lazyNamed(
  () => import('./views/PantallaEditarAvatar'),
  'PantallaEditarAvatar'
);
const PantallaAgregarSistemaOContrasena = lazyNamed(
  () => import('./views/PantallaAgregarSistemaOContrasena'),
  'PantallaAgregarSistemaOContrasena'
);
const PantallaNuevoSistemaFlujo = lazyNamed(
  () => import('./views/PantallaNuevoSistemaFlujo'),
  'PantallaNuevoSistemaFlujo'
);
const PantallaNotificaciones = lazyNamed(
  () => import('./views/PantallaNotificaciones'),
  'PantallaNotificaciones'
);
const ModalSelectorAvatar = lazyNamed(
  () => import('./components/modals/ModalSelectorAvatar'),
  'ModalSelectorAvatar'
);
const BotonFlotanteSoporteIA = lazyNamed(
  () => import('./components/common/BotonFlotanteSoporteIA'),
  'BotonFlotanteSoporteIA'
);

const ViewLoadingFallback = () => (
  <div className="flex-1 w-full min-h-[260px] flex items-center justify-center">
    <div className="w-7 h-7 rounded-full border-2 border-cyan-500/30 border-t-cyan-400 animate-spin" />
  </div>
);

const MAX_NAV_HISTORY = 20;

const triggerHaptic = (ms = 10) => {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch {
    // Ignorar en dispositivos sin vibración
  }
};

const isInteractiveOrHorizontalScrollTarget = (target, rootEl) => {
  let el = target instanceof Element ? target : target?.parentElement || null;
  while (el && el !== rootEl && el !== document.body) {
    const tag = el.tagName;
    if (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      el.getAttribute('role') === 'slider' ||
      el.dataset?.noSwipe === 'true'
    ) {
      return true;
    }
    if (el.scrollWidth > el.clientWidth + 6) {
      const style = window.getComputedStyle(el);
      if (style.overflowX === 'auto' || style.overflowX === 'scroll') {
        return true;
      }
    }
    el = el.parentElement;
  }
  return false;
};

const AppContent = () => {
  const {
    user,
    userSystems,
    activeSystem,
    activeEsp32Host,
    activeEsp32Enabled,
    isAuthenticated,
    sessionChecked,
    mostrandoAnimacionLogin,
    finalizarAnimacionLogin,
    logout,
    addToast,
    viewMode,
    toggleViewMode,
  } = useAuth();
  const { t, isEnglish } = useLanguage();

  // Pestaña activa principal (0: Inicio, 1: Consumo, 2: Sistemas, 3: Perfil)
  const [activeTab, setActiveTab] = useState(0);

  // Sub-vista activa: null | 'notifications' | 'chat' | 'contact' | 'edit-avatar' | 'add-system' | 'change-password' | 'faq'
  const [subView, setSubView] = useState(null);

  // Dirección de transición lateral (-1: regresando, 1: avanzando, 0: neutro)
  const [navDirection, setNavDirection] = useState(0);

  // Máquina de estados de 4 etapas para la experiencia Rive del Asistente IA:
  // 'home' | 'intro_bot' | 'chat' | 'outro_bot'
  const [botStage, setBotStage] = useState('home');

  // Estado del Pull-to-Refresh
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Modales globales
  const [isAvatarSelectorOpen, setIsAvatarSelectorOpen] = useState(false);
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);

  const mainRef = useRef(null);
  const swipeContentRef = useRef(null);
  const leftEdgePillRef = useRef(null);
  const rightEdgePillRef = useRef(null);
  const pullIndicatorRef = useRef(null);

  // Pila real de historial para volver atrás con gesto lateral o botón físico Atrás
  const navHistoryRef = useRef([]);
  const navStateRef = useRef({ activeTab: 0, subView: null, botStage: 'home' });
  const prevSystemsCountRef = useRef(userSystems.length);
  const prevUserEmailRef = useRef(user?.email || null);

  useEffect(() => {
    navStateRef.current = { activeTab, subView, botStage };
  }, [activeTab, subView, botStage]);

  const pushCurrentToHistory = useCallback(() => {
    const curr = navStateRef.current;
    const stack = navHistoryRef.current;
    const last = stack[stack.length - 1];
    if (!last || last.activeTab !== curr.activeTab || last.subView !== curr.subView) {
      stack.push({ activeTab: curr.activeTab, subView: curr.subView });
      if (stack.length > MAX_NAV_HISTORY) {
        stack.shift();
      }
    }
  }, []);

  const navigateToSubView = useCallback(
    (nextSubView) => {
      const curr = navStateRef.current;
      if (curr.subView === nextSubView) return;
      pushCurrentToHistory();
      setNavDirection(1);
      setSubView(nextSubView);
    },
    [pushCurrentToHistory]
  );

  const navigateToTab = useCallback(
    (tabIndex, { recordHistory = true, direction } = {}) => {
      const curr = navStateRef.current;
      if (curr.subView === 'chat' && curr.botStage === 'chat') {
        setBotStage('outro_bot');
        return;
      }
      if (curr.subView === null && curr.activeTab === tabIndex) return;
      if (recordHistory) {
        pushCurrentToHistory();
      }
      const nextDir =
        typeof direction === 'number'
          ? direction
          : curr.subView !== null
          ? -1
          : tabIndex > curr.activeTab
          ? 1
          : -1;
      setNavDirection(nextDir);
      setActiveTab(tabIndex);
      setSubView(null);
      setBotStage('home');
    },
    [pushCurrentToHistory]
  );

  // Abre la experiencia de 4 etapas de Soporte IA iniciando en 'intro_bot'
  const handleOpenSupportBot = useCallback(() => {
    pushCurrentToHistory();
    setNavDirection(1);
    setBotStage('intro_bot');
    setSubView('chat');
  }, [pushCurrentToHistory]);

  // Volver a la pantalla anterior (sub-vista -> historial -> pestaña previa)
  const handleBack = useCallback(() => {
    const curr = navStateRef.current;

    if (curr.subView === 'chat') {
      if (curr.botStage === 'chat') {
        setBotStage('outro_bot');
        return true;
      }
      setNavDirection(-1);
      setBotStage('home');
      const prev = navHistoryRef.current.pop();
      if (prev) {
        setActiveTab(prev.activeTab);
        setSubView(prev.subView === 'chat' ? null : prev.subView);
      } else {
        setSubView(null);
      }
      return true;
    }

    if (curr.subView !== null) {
      setNavDirection(-1);
      const prev = navHistoryRef.current.pop();
      if (prev && prev.subView !== curr.subView) {
        setActiveTab(prev.activeTab);
        setSubView(prev.subView);
      } else {
        setSubView(null);
      }
      return true;
    }

    // Si estamos en una pestaña principal, regresar al historial previo o a la pestaña izquierda
    while (navHistoryRef.current.length > 0) {
      const prev = navHistoryRef.current.pop();
      if (prev.subView !== null || prev.activeTab !== curr.activeTab) {
        setNavDirection(-1);
        setActiveTab(prev.activeTab);
        setSubView(prev.subView);
        setBotStage('home');
        return true;
      }
    }

    if (curr.activeTab > 0) {
      setNavDirection(-1);
      setActiveTab(curr.activeTab - 1);
      setSubView(null);
      setBotStage('home');
      return true;
    }

    return false;
  }, []);

  // Volver desde la cabecera (comportamiento clásico si se pulsa el botón flecha o el logo)
  const handleHeaderBack = useCallback(() => {
    if (navStateRef.current.subView !== null) {
      handleBack();
    } else if (navStateRef.current.activeTab !== 0) {
      navigateToTab(0, { direction: -1 });
    }
  }, [handleBack, navigateToTab]);

  // Pull-to-Refresh: sincroniza telemetría ESP32 / estado local al instante
  const handlePullRefresh = useCallback(async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    triggerHaptic(12);

    try {
      if (activeEsp32Enabled && activeEsp32Host?.trim()) {
        await fetchEsp32Status(activeEsp32Host);
        addToast({
          title: isEnglish ? 'Sensors synced' : 'Sensores sincronizados',
          message: isEnglish
            ? `Live telemetry updated for "${activeSystem?.name || 'HydroHome'}".`
            : `Telemetría en vivo actualizada para "${activeSystem?.name || 'HydroHome'}".`,
          variant: 'success',
          duration: 2400,
        });
      } else {
        await new Promise((resolve) => setTimeout(resolve, 420));
        addToast({
          title: isEnglish ? 'Data refreshed' : 'Datos actualizados',
          message: isEnglish
            ? `Monitoring "${activeSystem?.name || 'HydroHome'}" is up to date.`
            : `Monitoreo de "${activeSystem?.name || 'HydroHome'}" actualizado al instante.`,
          variant: 'info',
          duration: 2200,
        });
      }
    } catch {
      addToast({
        title: isEnglish ? 'Local mode active' : 'Modo local activo',
        message: isEnglish
          ? 'Could not reach ESP32 right now. Showing latest saved telemetry.'
          : 'No se alcanzó el ESP32 en este momento. Mostrando última telemetría.',
        variant: 'warning',
        duration: 2800,
      });
    } finally {
      setIsRefreshing(false);
    }
  }, [isRefreshing, activeEsp32Enabled, activeEsp32Host, activeSystem, addToast, isEnglish]);

  // Registrar manejador global del botón/gesto físico "Atrás" de Android (MainActivity.java)
  useEffect(() => {
    if (!isAuthenticated || mostrandoAnimacionLogin || userSystems.length === 0) return undefined;
    if (typeof window === 'undefined') return undefined;

    window.__hydroHandleBack = () => {
      if (isLogoutOpen) {
        setIsLogoutOpen(false);
        return true;
      }
      if (isAvatarSelectorOpen) {
        setIsAvatarSelectorOpen(false);
        return true;
      }
      const handled = handleBack();
      if (handled) {
        triggerHaptic(10);
      }
      return handled;
    };

    return () => {
      if (window.__hydroHandleBack) {
        delete window.__hydroHandleBack;
      }
    };
  }, [
    isAuthenticated,
    mostrandoAnimacionLogin,
    userSystems.length,
    isLogoutOpen,
    isAvatarSelectorOpen,
    handleBack,
  ]);

  // Reiniciar el scroll superior al cambiar de pestaña o sub-vista para evitar encabezados cortados
  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  }, [activeTab, subView]);

  // Gestos táctiles fluidos GPU (sin re-renders en touchmove):
  //  - Deslizar a la derecha (→): vuelve a la pantalla anterior sin usar la barra inferior
  //  - Deslizar a la izquierda (←): avanza a la siguiente pestaña principal
  //  - Deslizar hacia abajo desde scrollTop === 0: Pull-to-Refresh de telemetría
  useEffect(() => {
    const mainEl = mainRef.current;
    if (!mainEl || !isAuthenticated || mostrandoAnimacionLogin || userSystems.length === 0) {
      return undefined;
    }

    const gesture = {
      active: false,
      mode: null, // 'swipe' | 'pull' | 'scroll'
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      startTime: 0,
      canGoBack: false,
      canGoForward: false,
      canPull: false,
    };

    const resetVisuals = () => {
      if (swipeContentRef.current) {
        swipeContentRef.current.style.transform = '';
      }
      if (leftEdgePillRef.current) {
        leftEdgePillRef.current.style.opacity = '0';
        leftEdgePillRef.current.style.transform = 'translate3d(-36px, -50%, 0) scale(0.85)';
      }
      if (rightEdgePillRef.current) {
        rightEdgePillRef.current.style.opacity = '0';
        rightEdgePillRef.current.style.transform = 'translate3d(36px, -50%, 0) scale(0.85)';
      }
      if (pullIndicatorRef.current) {
        pullIndicatorRef.current.style.opacity = '0';
        pullIndicatorRef.current.style.transform = 'translate3d(-50%, -44px, 0) scale(0.8)';
      }
    };

    const onTouchStart = (e) => {
      if (!e.touches || e.touches.length !== 1) return;
      if (isInteractiveOrHorizontalScrollTarget(e.target, mainEl)) return;

      const touch = e.touches[0];
      const curr = navStateRef.current;
      gesture.active = true;
      gesture.mode = null;
      gesture.startX = touch.clientX;
      gesture.startY = touch.clientY;
      gesture.lastX = touch.clientX;
      gesture.lastY = touch.clientY;
      gesture.startTime = Date.now();
      gesture.canGoBack =
        curr.subView !== null || navHistoryRef.current.length > 0 || curr.activeTab > 0;
      gesture.canGoForward = curr.subView === null && curr.activeTab < 3;
      gesture.canPull =
        curr.subView !== 'chat' &&
        curr.subView !== 'contact' &&
        mainEl.scrollTop <= 2;
    };

    const onTouchMove = (e) => {
      if (!gesture.active || !e.touches || e.touches.length !== 1) return;
      const touch = e.touches[0];
      const dx = touch.clientX - gesture.startX;
      const dy = touch.clientY - gesture.startY;
      gesture.lastX = touch.clientX;
      gesture.lastY = touch.clientY;

      if (gesture.mode === null) {
        if (Math.abs(dx) < 12 && Math.abs(dy) < 12) return;
        if (Math.abs(dx) > Math.abs(dy) * 1.35) {
          gesture.mode = 'swipe';
        } else if (dy > 14 && gesture.canPull && mainEl.scrollTop <= 2) {
          gesture.mode = 'pull';
        } else {
          gesture.mode = 'scroll';
          return;
        }
      }

      if (gesture.mode === 'swipe') {
        if (dx > 0 && gesture.canGoBack) {
          const progress = Math.min(1, dx / 110);
          const shiftX = Math.min(34, dx * 0.24);
          if (swipeContentRef.current) {
            swipeContentRef.current.style.transform = `translate3d(${shiftX.toFixed(1)}px, 0, 0)`;
          }
          if (leftEdgePillRef.current) {
            leftEdgePillRef.current.style.opacity = String(Math.min(1, progress * 1.25));
            leftEdgePillRef.current.style.transform = `translate3d(${(-36 + progress * 48).toFixed(1)}px, -50%, 0) scale(${(0.85 + progress * 0.15).toFixed(2)})`;
          }
          if (rightEdgePillRef.current) {
            rightEdgePillRef.current.style.opacity = '0';
          }
        } else if (dx < 0 && gesture.canGoForward) {
          const absDx = Math.abs(dx);
          const progress = Math.min(1, absDx / 110);
          const shiftX = -Math.min(34, absDx * 0.24);
          if (swipeContentRef.current) {
            swipeContentRef.current.style.transform = `translate3d(${shiftX.toFixed(1)}px, 0, 0)`;
          }
          if (rightEdgePillRef.current) {
            rightEdgePillRef.current.style.opacity = String(Math.min(1, progress * 1.25));
            rightEdgePillRef.current.style.transform = `translate3d(${(36 - progress * 48).toFixed(1)}px, -50%, 0) scale(${(0.85 + progress * 0.15).toFixed(2)})`;
          }
          if (leftEdgePillRef.current) {
            leftEdgePillRef.current.style.opacity = '0';
          }
        }
      } else if (gesture.mode === 'pull' && dy > 0 && mainEl.scrollTop <= 2) {
        const progress = Math.min(1, dy / 95);
        if (pullIndicatorRef.current) {
          pullIndicatorRef.current.style.opacity = String(Math.min(1, progress * 1.3));
          pullIndicatorRef.current.style.transform = `translate3d(-50%, ${(-44 + progress * 60).toFixed(1)}px, 0) scale(${(0.8 + progress * 0.2).toFixed(2)}) rotate(${Math.round(progress * 220)}deg)`;
        }
      }
    };

    const onTouchEnd = () => {
      if (!gesture.active) return;
      const dx = gesture.lastX - gesture.startX;
      const dy = gesture.lastY - gesture.startY;
      const dt = Math.max(1, Date.now() - gesture.startTime);
      const mode = gesture.mode;
      const canGoBack = gesture.canGoBack;
      const canGoForward = gesture.canGoForward;

      gesture.active = false;
      gesture.mode = null;
      resetVisuals();

      if (mode === 'swipe') {
        const fastSwipe = Math.abs(dx) > 42 && dt < 300;
        if (dx > 0 && canGoBack && (dx > 66 || fastSwipe)) {
          if (handleBack()) {
            triggerHaptic(10);
          }
        } else if (dx < 0 && canGoForward && (Math.abs(dx) > 66 || fastSwipe)) {
          const nextTab = Math.min(3, navStateRef.current.activeTab + 1);
          navigateToTab(nextTab, { direction: 1 });
          triggerHaptic(10);
        }
      } else if (mode === 'pull' && dy > 68 && mainEl.scrollTop <= 2) {
        handlePullRefresh();
      }
    };

    const onTouchCancel = () => {
      gesture.active = false;
      gesture.mode = null;
      resetVisuals();
    };

    mainEl.addEventListener('touchstart', onTouchStart, { passive: true });
    mainEl.addEventListener('touchmove', onTouchMove, { passive: true });
    mainEl.addEventListener('touchend', onTouchEnd, { passive: true });
    mainEl.addEventListener('touchcancel', onTouchCancel, { passive: true });

    return () => {
      mainEl.removeEventListener('touchstart', onTouchStart);
      mainEl.removeEventListener('touchmove', onTouchMove);
      mainEl.removeEventListener('touchend', onTouchEnd);
      mainEl.removeEventListener('touchcancel', onTouchCancel);
    };
  }, [
    isAuthenticated,
    mostrandoAnimacionLogin,
    userSystems.length,
    handleBack,
    navigateToTab,
    handlePullRefresh,
  ]);

  // Desbloqueo automático al pasar de 0 sistemas a >= 1 sistema para el mismo usuario autenticado
  useEffect(() => {
    const currentEmail = user?.email || null;
    const sameUser = Boolean(currentEmail && currentEmail === prevUserEmailRef.current);
    const prevCount = prevSystemsCountRef.current;
    const currentCount = userSystems.length;

    if (isAuthenticated && !mostrandoAnimacionLogin && sameUser && prevCount === 0 && currentCount >= 1) {
      queueMicrotask(() => {
        navHistoryRef.current = [];
        setNavDirection(0);
        setActiveTab(0);
        setSubView(null);
        setBotStage('home');
      });
      addToast({
        title: t('activation.unlockedTitle'),
        message: t('activation.unlockedMsg'),
        variant: 'success',
        duration: 4500,
        force: true,
      });
    }

    prevSystemsCountRef.current = currentCount;
    prevUserEmailRef.current = currentEmail;
  }, [isAuthenticated, mostrandoAnimacionLogin, user, userSystems.length, addToast, t]);

  // 1. Guardián de arranque: mientras se valida hydrohome_session, NO renderizar nunca la interfaz principal ni la barra inferior
  if (!sessionChecked) {
    return <div className="min-h-[100dvh] h-[100dvh] w-full bg-[#050B14]" />;
  }

  // 2. Pantalla de transición post-login con la animación /assets/Animaciones/login_loading.json
  if (isAuthenticated && mostrandoAnimacionLogin) {
    return (
      <Suspense fallback={<div className="min-h-[100dvh] h-[100dvh] w-full bg-slate-950" />}>
        <AnimatePresence mode="wait">
          <PantallaTransicionLogin
            key="post-login-loading"
            onComplete={() => {
              navHistoryRef.current = [];
              setNavDirection(0);
              setActiveTab(0);
              setSubView(null);
              setBotStage('home');
              finalizarAnimacionLogin();
            }}
          />
        </AnimatePresence>
      </Suspense>
    );
  }

  // 3. Guardián estricto: si no hay sesión válida/vigente, renderiza ÚNICAMENTE Login (y toast discreto si expiró)
  if (!isAuthenticated || !user) {
    return (
      <div className="relative min-h-[100dvh] w-full bg-[#050B14]">
        <NordToastGroup insideFrame={false} />
        <AnimatePresence mode="wait">
          <PantallaIniciarSesion
            key="login"
            onLoginSuccess={() => {
              navHistoryRef.current = [];
              setNavDirection(0);
              setActiveTab(0);
              setSubView(null);
              setBotStage('home');
            }}
          />
        </AnimatePresence>
      </div>
    );
  }

  // 4. Pantalla de Activación Obligatoria cuando la cuenta tiene 0 sistemas vinculados (sistemas.length === 0)
  if (userSystems.length === 0) {
    return (
      <div className="min-h-[100dvh] h-[100dvh] w-full overflow-x-hidden overflow-y-hidden flex flex-col font-sans bg-[#141618] text-slate-800 dark:text-slate-100 relative selection:bg-cyan-500 selection:text-white">
        {/* Diálogo de Confirmación de Cierre de Sesión */}
        <DialogoCerrarSesion
          isOpen={isLogoutOpen}
          onClose={() => setIsLogoutOpen(false)}
          onConfirm={() => {
            setIsLogoutOpen(false);
            navHistoryRef.current = [];
            setSubView(null);
            setActiveTab(0);
            setBotStage('home');
            logout();
          }}
        />

        <div className="flex-1 min-h-0 w-full overflow-x-hidden flex flex-col items-center justify-center sm:py-6 px-0 sm:px-4 overflow-y-hidden">
          {/* Barra superior de herramientas en desktop */}
          <div className="w-full max-w-[480px] hidden sm:flex items-center justify-between mb-3 px-4 py-2 rounded-2xl bg-[#1E2022] border border-slate-800 text-xs shadow-md shrink-0">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
              <span className="font-extrabold text-white">HYDROHOME</span>
            </div>

            <button
              onClick={toggleViewMode}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold transition-colors cursor-pointer"
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>{viewMode === 'mobile-frame' ? t('app.fullscreen') : t('app.simulator')}</span>
            </button>
          </div>

          {/* Marco Principal bloqueado exclusivamente en Activación de Cuenta */}
          <div className="w-full sm:max-w-[480px] mx-auto relative flex-1 min-h-0 sm:flex-none sm:h-[min(880px,92dvh)] overflow-x-hidden overflow-y-hidden flex flex-col bg-slate-50 dark:bg-[#0B1726] sm:rounded-[44px] sm:border-[8px] sm:border-[#2A2E33] shadow-[0_25px_70px_rgba(0,0,0,0.85)]">
            <NordToastGroup insideFrame={true} />
            <Suspense fallback={<ViewLoadingFallback />}>
              <PantallaActivacionCuenta onOpenLogout={() => setIsLogoutOpen(true)} />
            </Suspense>
          </div>
        </div>
      </div>
    );
  }

  // Títulos dinámicos de cabecera bilingües (Español México / Inglés)
  const getHeaderTitle = () => {
    if (subView === 'notifications') return t('header.notifications');
    if (subView === 'chat') return t('header.chat');
    if (subView === 'contact') return t('header.services');
    if (subView === 'edit-avatar') return t('header.editProfile');
    if (subView === 'change-password') return t('header.changePassword');
    if (subView === 'add-system') return t('header.addSystem');
    if (subView === 'autonomy' || subView === 'faq') return t('header.autonomy');

    switch (activeTab) {
      case 0:
        return null; // Muestra el logo de Hydro Home
      case 1:
        return t('header.consumption');
      case 2:
        return t('header.systems');
      case 3:
        return t('header.profile');
      default:
        return null;
    }
  };

  const renderCurrentContent = () => {
    // Si hay una sub-vista activa, se renderiza con prioridad
    if (subView) {
      switch (subView) {
        case 'notifications':
          return (
            <PantallaNotificaciones
              onBack={handleBack}
              onNavigateToChat={handleOpenSupportBot}
            />
          );
        case 'chat':
          return (
            <ChatAyudaInteligente
              botStage={botStage}
              setBotStage={setBotStage}
              onBack={handleBack}
              onNavigateToHistory={() => navigateToTab(1, { direction: 1 })}
              onNavigateHome={() => navigateToTab(0, { direction: -1 })}
            />
          );
        case 'contact':
          return (
            <PantallaContactarServicios
              onNavigateToChat={handleOpenSupportBot}
              onNavigateToFaq={() => navigateToSubView('faq')}
              onNavigateHome={() => navigateToTab(0, { direction: -1 })}
            />
          );
        case 'edit-avatar':
          return (
            <PantallaEditarAvatar
              onBack={handleBack}
              onChangePassword={() => navigateToSubView('change-password')}
              onOpenAvatarSelector={() => setIsAvatarSelectorOpen(true)}
            />
          );
        case 'change-password':
          return (
            <PantallaAgregarSistemaOContrasena
              initialMode="password"
              onBack={handleBack}
              onFinish={handleBack}
            />
          );
        case 'add-system':
          return (
            <PantallaNuevoSistemaFlujo
              onFinish={() => navigateToTab(2, { direction: -1 })}
            />
          );
        case 'autonomy':
        case 'faq':
          return (
            <PantallaAutonomiaAgua
              onNavigateToServices={() => navigateToSubView('contact')}
              onNavigateHome={() => navigateToTab(0, { direction: -1 })}
            />
          );
        default:
          break;
      }
    }

    // Si no hay sub-vista, se renderiza la pestaña principal
    switch (activeTab) {
      case 0:
        return (
          <PanelInicio
            onNavigateToSystems={() => navigateToTab(2, { direction: 1 })}
            onNavigateToReports={() => navigateToSubView('faq')}
            onNavigateToChat={handleOpenSupportBot}
            onNavigateToServices={() => navigateToSubView('contact')}
          />
        );
      case 1:
        return <PantallaConsumo />;
      case 2:
        return (
          <PantallaMisSistemas
            onSelectSystemAndGoHome={() => navigateToTab(0, { direction: -1 })}
            onNavigateToAddSystem={() => navigateToSubView('add-system')}
            onNavigateToServices={() => navigateToSubView('contact')}
          />
        );
      case 3:
        return (
          <PantallaPerfil
            onNavigateToEditAvatar={() => navigateToSubView('edit-avatar')}
            onNavigateToSystems={() => navigateToTab(2, { direction: -1 })}
            onNavigateToContactUs={() => navigateToSubView('contact')}
            onOpenAvatarSelector={() => setIsAvatarSelectorOpen(true)}
            onOpenLogout={() => setIsLogoutOpen(true)}
          />
        );
      default:
        return (
          <PanelInicio
            onNavigateToSystems={() => navigateToTab(2, { direction: 1 })}
            onNavigateToReports={() => navigateToSubView('faq')}
            onNavigateToChat={handleOpenSupportBot}
            onNavigateToServices={() => navigateToSubView('contact')}
          />
        );
    }
  };

  const isSubViewActive = subView !== null;
  const enterX = navDirection > 0 ? 28 : navDirection < 0 ? -28 : 0;
  const exitX = navDirection > 0 ? -24 : navDirection < 0 ? 24 : 0;

  return (
    <div className="min-h-[100dvh] h-[100dvh] w-full overflow-x-hidden overflow-y-hidden flex flex-col font-sans bg-[#141618] text-slate-800 dark:text-slate-100 relative selection:bg-cyan-500 selection:text-white">
      {/* Selector de Avatar DiceBear */}
      {isAvatarSelectorOpen && (
        <Suspense fallback={null}>
          <ModalSelectorAvatar
            isOpen={isAvatarSelectorOpen}
            onClose={() => setIsAvatarSelectorOpen(false)}
          />
        </Suspense>
      )}

      {/* Diálogo de Confirmación de Cierre de Sesión */}
      <DialogoCerrarSesion
        isOpen={isLogoutOpen}
        onClose={() => setIsLogoutOpen(false)}
        onConfirm={() => {
          setIsLogoutOpen(false);
          navHistoryRef.current = [];
          setSubView(null);
          setActiveTab(0);
          setBotStage('home');
          logout();
        }}
      />

      {/* ============================================================== */}
      {/* 📱 CONTENEDOR TIPO APLICACIÓN MÓVIL CENTRADO (Móvil / Web)      */}
      {/* ============================================================== */}
      <div className="flex-1 min-h-0 w-full overflow-x-hidden flex flex-col items-center justify-center sm:py-6 px-0 sm:px-4 overflow-y-hidden">
        {/* Barra superior de herramientas en desktop */}
        <div className="w-full max-w-[480px] hidden sm:flex items-center justify-between mb-3 px-4 py-2 rounded-2xl bg-[#1E2022] border border-slate-800 text-xs shadow-md shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
            <span className="font-extrabold text-white">
              HYDROHOME
            </span>
          </div>

          <button
            onClick={toggleViewMode}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold transition-colors cursor-pointer"
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>{viewMode === 'mobile-frame' ? t('app.fullscreen') : t('app.simulator')}</span>
          </button>
        </div>

        {/* Marco Principal del Dispositivo (App Shell min-h-[100dvh] con áreas seguras para Notch / Isla Dinámica) */}
        <div className="w-full sm:max-w-[480px] mx-auto relative flex-1 min-h-0 sm:flex-none sm:h-[min(880px,92dvh)] overflow-x-hidden overflow-y-hidden flex flex-col bg-white dark:bg-[#0B1726] sm:rounded-[44px] sm:border-[8px] sm:border-[#2A2E33] shadow-[0_25px_70px_rgba(0,0,0,0.85)]">
          {/* Cabecera Estilizada Fija en la Cima con Safe Area Top */}
          <Encabezado
            title={getHeaderTitle()}
            showBack={isSubViewActive && !(subView === 'chat' && botStage === 'chat')}
            onBack={handleHeaderBack}
            onOpenNotifications={() => navigateToSubView('notifications')}
            onOpenProfile={() => navigateToTab(3, { direction: 1 })}
          />

          {/* Sistema de Notificaciones Compacto de Cola Única (debajo del Header, sin tapar Isla Dinámica) */}
          <NordToastGroup insideFrame={true} />

          {/* Indicador flotante izquierdo (gesto deslizar derecha -> volver atrás) */}
          <div
            ref={leftEdgePillRef}
            aria-hidden="true"
            className="pointer-events-none fixed sm:absolute left-2 top-1/2 z-40 w-10 h-10 rounded-full bg-sky-500/90 text-white shadow-lg shadow-sky-500/40 flex items-center justify-center will-change-transform"
            style={{ opacity: 0, transform: 'translate3d(-36px, -50%, 0) scale(0.85)' }}
          >
            <ChevronLeft className="w-6 h-6 stroke-[2.6]" />
          </div>

          {/* Indicador flotante derecho (gesto deslizar izquierda -> siguiente pestaña) */}
          <div
            ref={rightEdgePillRef}
            aria-hidden="true"
            className="pointer-events-none fixed sm:absolute right-2 top-1/2 z-40 w-10 h-10 rounded-full bg-cyan-500/90 text-white shadow-lg shadow-cyan-500/40 flex items-center justify-center will-change-transform"
            style={{ opacity: 0, transform: 'translate3d(36px, -50%, 0) scale(0.85)' }}
          >
            <ChevronRight className="w-6 h-6 stroke-[2.6]" />
          </div>

          {/* Indicador flotante superior de Pull-to-Refresh */}
          <div
            ref={pullIndicatorRef}
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[calc(env(safe-area-inset-top,0px)+76px)] z-40 w-9 h-9 rounded-full bg-white dark:bg-[#0F2234] border border-sky-400/50 text-sky-500 shadow-md flex items-center justify-center will-change-transform"
            style={{
              opacity: isRefreshing ? 1 : 0,
              transform: isRefreshing
                ? 'translate3d(-50%, 14px, 0) scale(1)'
                : 'translate3d(-50%, -44px, 0) scale(0.8)',
            }}
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          </div>

          {/* Único Contenedor con Scroll Vertical (o contenedor fijo para vistas con scroll propio) */}
          <main
            ref={mainRef}
            className={`flex-1 min-h-0 w-full overflow-x-hidden overscroll-y-none bg-white dark:bg-[#0B1726] rounded-t-[28px] -mt-6 relative z-20 no-scrollbar ${
              subView === 'chat' || subView === 'contact'
                ? 'overflow-hidden flex flex-col pb-0'
                : 'overflow-y-auto pb-[env(safe-area-inset-bottom,0px)]'
            }`}
          >
            <div
              ref={swipeContentRef}
              className={
                subView === 'chat' || subView === 'contact'
                  ? 'flex-1 min-h-0 h-full w-full min-w-0 flex flex-col will-change-transform'
                  : 'min-h-full w-full min-w-0 flex flex-col will-change-transform'
              }
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={subView || activeTab}
                  initial={{ opacity: 0, x: enterX, y: enterX === 0 ? 8 : 0 }}
                  animate={{ opacity: 1, x: 0, y: 0 }}
                  exit={{ opacity: 0, x: exitX, y: exitX === 0 ? -8 : 0 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  className={
                    subView === 'chat' || subView === 'contact'
                      ? 'flex-1 min-h-0 h-full w-full min-w-0 flex flex-col'
                      : 'min-h-full w-full min-w-0 flex flex-col'
                  }
                >
                  <Suspense fallback={<ViewLoadingFallback />}>
                    {renderCurrentContent()}
                  </Suspense>
                </motion.div>
              </AnimatePresence>
            </div>
          </main>

          {/* Botón Flotante (FAB) Rive de Soporte IA en Inicio (Etapa 1: 'home') */}
          {activeTab === 0 && !isSubViewActive && botStage === 'home' && (
            <Suspense fallback={null}>
              <BotonFlotanteSoporteIA
                activeTab={activeTab}
                subView={subView}
                botStage={botStage}
                onClick={handleOpenSupportBot}
              />
            </Suspense>
          )}

          {/* Barra de Navegación con Notch Elevado */}
          <BarraNavegacion
            activeTab={activeTab}
            onSelectTab={(tabIndex) => navigateToTab(tabIndex)}
            isInsideFrame={true}
          />
        </div>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </LanguageProvider>
  );
}
