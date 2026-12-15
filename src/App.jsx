import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { PantallaIniciarSesion } from './views/PantallaIniciarSesion';
import { Encabezado } from './components/layout/Encabezado';
import { BarraNavegacion } from './components/layout/BarraNavegacion';
import { DialogoCerrarSesion } from './components/modals/DialogoCerrarSesion';
import { NordToastGroup } from './components/nord/NordToastGroup';
import { Monitor } from 'lucide-react';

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

const AppContent = () => {
  const {
    user,
    userSystems,
    isAuthenticated,
    sessionChecked,
    mostrandoAnimacionLogin,
    finalizarAnimacionLogin,
    logout,
    addToast,
    viewMode,
    toggleViewMode,
  } = useAuth();
  const { t } = useLanguage();

  // Pestaña activa principal (0: Inicio, 1: Consumo, 2: Sistemas, 3: Perfil)
  const [activeTab, setActiveTab] = useState(0);

  // Sub-vista activa: null | 'notifications' | 'chat' | 'contact' | 'edit-avatar' | 'add-system' | 'change-password' | 'faq'
  const [subView, setSubView] = useState(null);

  // Máquina de estados de 4 etapas para la experiencia Rive del Asistente IA:
  // 'home' | 'intro_bot' | 'chat' | 'outro_bot'
  const [botStage, setBotStage] = useState('home');

  // Modales globales
  const [isAvatarSelectorOpen, setIsAvatarSelectorOpen] = useState(false);
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);
  const mainRef = useRef(null);
  const prevSystemsCountRef = useRef(userSystems.length);
  const prevUserEmailRef = useRef(user?.email || null);

  // Reiniciar el scroll superior al cambiar de pestaña o sub-vista para evitar encabezados cortados
  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  }, [activeTab, subView]);

  // Desbloqueo automático al pasar de 0 sistemas a >= 1 sistema para el mismo usuario autenticado
  useEffect(() => {
    const currentEmail = user?.email || null;
    const sameUser = Boolean(currentEmail && currentEmail === prevUserEmailRef.current);
    const prevCount = prevSystemsCountRef.current;
    const currentCount = userSystems.length;

    if (isAuthenticated && !mostrandoAnimacionLogin && sameUser && prevCount === 0 && currentCount >= 1) {
      queueMicrotask(() => {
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

  // Abre la experiencia de 4 etapas de Soporte IA iniciando en 'intro_bot'
  const handleOpenSupportBot = () => {
    setBotStage('intro_bot');
    setSubView('chat');
  };

  // Navegación de pestañas (si está dentro del chat, fuerza el paso por la despedida 'outro_bot')
  const handleSelectTab = (tabIndex) => {
    if (subView === 'chat' && botStage === 'chat') {
      setBotStage('outro_bot');
      return;
    }
    setActiveTab(tabIndex);
    setSubView(null);
    setBotStage('home');
  };

  // Volver atrás desde una sub-vista
  const handleBack = () => {
    if (subView === 'chat') {
      if (botStage === 'chat') {
        setBotStage('outro_bot');
        return;
      }
      setBotStage('home');
      setSubView(null);
      return;
    }
    setSubView(null);
  };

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
              onNavigateToHistory={() => {
                setBotStage('home');
                setSubView(null);
                setActiveTab(1);
              }}
              onNavigateHome={() => {
                setBotStage('home');
                setSubView(null);
                setActiveTab(0);
              }}
            />
          );
        case 'contact':
          return (
            <PantallaContactarServicios
              onNavigateToChat={handleOpenSupportBot}
              onNavigateToFaq={() => setSubView('faq')}
              onNavigateHome={() => {
                setSubView(null);
                setActiveTab(0);
              }}
            />
          );
        case 'edit-avatar':
          return (
            <PantallaEditarAvatar
              onBack={handleBack}
              onChangePassword={() => setSubView('change-password')}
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
              onFinish={() => {
                setSubView(null);
                setActiveTab(2);
              }}
            />
          );
        case 'autonomy':
        case 'faq':
          return (
            <PantallaAutonomiaAgua
              onNavigateToServices={() => setSubView('contact')}
              onNavigateHome={() => {
                setSubView(null);
                setActiveTab(0);
              }}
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
            onNavigateToSystems={() => setActiveTab(2)}
            onNavigateToReports={() => setSubView('faq')}
            onNavigateToChat={handleOpenSupportBot}
            onNavigateToServices={() => setSubView('contact')}
          />
        );
      case 1:
        return <PantallaConsumo />;
      case 2:
        return (
          <PantallaMisSistemas
            onSelectSystemAndGoHome={() => setActiveTab(0)}
            onNavigateToAddSystem={() => setSubView('add-system')}
            onNavigateToServices={() => setSubView('contact')}
          />
        );
      case 3:
        return (
          <PantallaPerfil
            onNavigateToEditAvatar={() => setSubView('edit-avatar')}
            onNavigateToSystems={() => setActiveTab(2)}
            onNavigateToContactUs={() => setSubView('contact')}
            onOpenAvatarSelector={() => setIsAvatarSelectorOpen(true)}
            onOpenLogout={() => setIsLogoutOpen(true)}
          />
        );
      default:
        return (
          <PanelInicio
            onNavigateToSystems={() => setActiveTab(2)}
            onNavigateToReports={() => setSubView('faq')}
            onNavigateToChat={handleOpenSupportBot}
            onNavigateToServices={() => setSubView('contact')}
          />
        );
    }
  };

  const isSubViewActive = subView !== null;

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
            onBack={handleBack}
            onOpenNotifications={() => setSubView('notifications')}
            onOpenProfile={() => {
              setSubView(null);
              setActiveTab(3);
            }}
          />

          {/* Sistema de Notificaciones Compacto de Cola Única (debajo del Header, sin tapar Isla Dinámica) */}
          <NordToastGroup insideFrame={true} />

          {/* Único Contenedor con Scroll Vertical (o contenedor fijo para vistas con scroll propio) */}
          <main
            ref={mainRef}
            className={`flex-1 min-h-0 w-full overflow-x-hidden overscroll-y-none bg-white dark:bg-[#0B1726] rounded-t-[28px] -mt-6 relative z-20 no-scrollbar ${
              subView === 'chat' || subView === 'contact'
                ? 'overflow-hidden flex flex-col pb-0'
                : 'overflow-y-auto pb-[env(safe-area-inset-bottom,0px)]'
            }`}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={subView || activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                className={
                  subView === 'chat' || subView === 'contact'
                    ? 'flex-1 min-h-0 h-full w-full min-w-0 flex flex-col'
                    : 'min-h-full w-full min-w-0 flex flex-col'
                }
              >
                {
                  <Suspense fallback={<ViewLoadingFallback />}>
                    {renderCurrentContent()}
                  </Suspense>
                }
              </motion.div>
            </AnimatePresence>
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
            onSelectTab={handleSelectTab}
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
