import { Bell, BellOff, ChevronLeft, Droplets } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { AvatarUsuario } from '../common/AvatarUsuario';

export const Encabezado = ({
  title,
  showBack = false,
  onBack,
  onOpenNotifications,
  onOpenProfile,
  showBell = true,
  className = '',
}) => {
  const { notifications, notificacionesActivas } = useAuth();
  const { t } = useLanguage();
  const hasUnseen = notificacionesActivas && notifications?.some((n) => n.unseen);

  return (
    <header
      className={`shrink-0 relative left-0 right-0 z-10 w-full m-0 bg-[linear-gradient(135deg,#0B192C_0%,#1E3A8A_100%)] dark:bg-[radial-gradient(circle,#000000_0%,#505DD0_100%)] text-white pl-[max(env(safe-area-inset-left),20px)] pr-[max(env(safe-area-inset-right),20px)] sm:px-6 pt-[max(env(safe-area-inset-top),12px)] pb-9 flex items-center justify-between min-h-[calc(env(safe-area-inset-top,0px)+92px)] select-none transition-colors ${className}`}
    >
      {/* Botón Izquierdo: Back Arrow o Avatar de Usuario */}
      <div className="flex items-center">
        {showBack ? (
          <button
            onClick={onBack}
            className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/10 active:scale-95 transition cursor-pointer text-white"
            title={t('header.back')}
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        ) : (
          <button
            onClick={onOpenProfile}
            className="group flex items-center gap-2 cursor-pointer focus:outline-none"
            title={t('header.viewProfile')}
          >
            <AvatarUsuario size="md" />
          </button>
        )}
      </div>

      {/* Centro: Título de la pantalla o Logo de la Aplicación */}
      <div className="flex-1 flex items-center justify-center text-center px-2">
        {title ? (
          <h1 className="font-extrabold text-base sm:text-lg tracking-tight text-white truncate max-w-[220px] sm:max-w-md">
            {title}
          </h1>
        ) : (
          <div className="flex items-center justify-center cursor-pointer py-1" onClick={onBack}>
            <img
              src="/assets/images/Home_white.png"
              alt="Hydro Home"
              className="h-8 sm:h-9 w-auto max-w-[170px] sm:max-w-[200px] object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]"
              onError={(e) => {
                // Fallback elegante en caso de ruta
                e.currentTarget.style.display = 'none';
                const sibling = e.currentTarget.nextElementSibling;
                if (sibling) sibling.style.display = 'flex';
              }}
            />
            <div className="hidden items-center gap-2">
              <div className="w-7 h-7 rounded-xl bg-[#00C2FF]/20 text-[#00C2FF] flex items-center justify-center shadow-xs">
                <Droplets className="w-4 h-4 fill-current" />
              </div>
              <span className="font-black text-base sm:text-lg tracking-wider text-white">
                HYDRO <span className="text-cyan-200 dark:text-[#00C2FF]">HOME</span>
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Botón Derecho: Campana de Notificaciones (activa con punto rojo o silenciada BellOff) */}
      <div className="flex items-center">
        {showBell ? (
          <button
            onClick={onOpenNotifications}
            className={`relative w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/10 active:scale-95 transition cursor-pointer ${
              notificacionesActivas ? 'text-white' : 'text-white/55'
            }`}
            title={
              notificacionesActivas
                ? t('header.notificationsActive')
                : t('header.notificationsMuted')
            }
            aria-label={
              notificacionesActivas
                ? t('header.notificationsActive')
                : t('header.notificationsMuted')
            }
          >
            {notificacionesActivas ? (
              <>
                <Bell className="w-5.5 h-5.5 fill-white/10" />
                {hasUnseen && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-[#0284C7] dark:ring-[#1E2022] animate-pulse" />
                )}
              </>
            ) : (
              <BellOff className="w-5 h-5" />
            )}
          </button>
        ) : (
          <div className="w-10 h-10" />
        )}
      </div>
    </header>
  );
};

export default Encabezado;
