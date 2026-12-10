import { useState, useMemo, useId } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BellOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const READ_IDS_STORAGE_KEY = 'hydro_notif_read_ids_v3';
const DISMISSED_MOCKS_STORAGE_KEY = 'hydro_notif_dismissed_mocks_v3';

const loadStoredArray = (key) => {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const saveStoredArray = (key, arr) => {
  try {
    localStorage.setItem(key, JSON.stringify(arr));
  } catch {
    // Ignorar error de almacenamiento
  }
};

const detectNotificationType = (item) => {
  const title = String(item.title || '').toLowerCase();
  const message = String(item.message || '').toLowerCase();
  const category = String(item.category || '').toLowerCase();
  const type = String(item.type || '').toLowerCase();
  const combined = `${title} ${message} ${category}`;

  // 1. Nivel bajo / Alerta de cisterna
  if (
    type === 'warning' ||
    type === 'danger' ||
    combined.includes('nivel bajo') ||
    combined.includes('low water') ||
    combined.includes('alerta') ||
    combined.includes('crític')
  ) {
    return 'alerta';
  }

  // 2. Sistema / Dispositivo conectado
  if (
    category === 'hardware' ||
    combined.includes('esp32') ||
    combined.includes('nuevo sistema') ||
    combined.includes('enlazado') ||
    combined.includes('kit ') ||
    combined.includes('linked')
  ) {
    return 'sistema';
  }

  // 3. Mensaje de Kai
  if (
    type === 'message' ||
    combined.includes('kai') ||
    combined.includes('nuevo mensaje') ||
    combined.includes('new message')
  ) {
    return 'kai';
  }

  // 4. Servicio confirmado / Pipa / Promoción
  if (
    type === 'order' ||
    type === 'offer' ||
    combined.includes('servicio') ||
    combined.includes('service') ||
    combined.includes('limpieza') ||
    combined.includes('pipa') ||
    combined.includes('promoci') ||
    combined.includes('ahorro') ||
    combined.includes('offer')
  ) {
    return 'servicio';
  }

  // 5. Bomba / Presión del agua
  if (
    category === 'bomba' ||
    combined.includes('presión') ||
    combined.includes('presion') ||
    combined.includes('bomba') ||
    combined.includes('válvula') ||
    combined.includes('valvula') ||
    combined.includes('bar')
  ) {
    return 'bomba';
  }

  // Predeterminado: Cisterna / Agua
  return 'cisterna';
};

const formatRelativeTime = (rawTime, isEnglish) => {
  if (!rawTime) return isEnglish ? 'Now' : 'Ahora';
  const normalized = String(rawTime).trim();
  if (normalized.toLowerCase() === 'ahora mismo') {
    return isEnglish ? 'Now' : 'Ahora';
  }
  return normalized;
};

/**
 * Ilustraciones SVG vectoriales a color con degradados y profundidad
 */
const IconoNotificacion = ({ tipo }) => {
  const uid = useId().replace(/:/g, '');

  // 1. Nivel Bajo / Cisterna (Gota 3D con nivel de agua bajo e indicador dorado)
  if (tipo === 'alerta' || tipo === 'cisterna') {
    const isLow = tipo === 'alerta';
    return (
      <div
        className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-xs ${
          isLow
            ? 'bg-gradient-to-br from-sky-100 via-cyan-50 to-amber-100 dark:from-sky-500/20 dark:via-cyan-500/15 dark:to-amber-500/25'
            : 'bg-gradient-to-br from-sky-100 to-cyan-100 dark:from-sky-500/20 dark:to-cyan-500/25'
        }`}
      >
        <svg viewBox="0 0 40 40" className="w-8 h-8" aria-hidden="true">
          <defs>
            <linearGradient id={`dropBody-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#BAE6FD" />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>
            <linearGradient id={`waterFill-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0EA5E9" />
              <stop offset="100%" stopColor="#0369A1" />
            </linearGradient>
            <linearGradient id={`goldBadge-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="55%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
            <clipPath id={`dropClip-${uid}`}>
              <path d="M19 5.5C19 5.5 9.5 16.2 9.5 23.4C9.5 28.9 13.75 33.2 19 33.2C24.25 33.2 28.5 28.9 28.5 23.4C28.5 16.2 19 5.5 19 5.5Z" />
            </clipPath>
          </defs>

          {/* Cuerpo translúcido de la gota */}
          <path
            d="M19 5.5C19 5.5 9.5 16.2 9.5 23.4C9.5 28.9 13.75 33.2 19 33.2C24.25 33.2 28.5 28.9 28.5 23.4C28.5 16.2 19 5.5 19 5.5Z"
            fill={`url(#dropBody-${uid})`}
            fillOpacity="0.45"
            stroke="#38BDF8"
            strokeWidth="1.4"
          />

          {/* Nivel de agua interno */}
          <g clipPath={`url(#dropClip-${uid})`}>
            <path
              d={
                isLow
                  ? 'M8 26.2Q13.5 24.4 19 26.2T30 26.2V35H8Z'
                  : 'M8 19.5Q13.5 17.5 19 19.5T30 19.5V35H8Z'
              }
              fill={`url(#waterFill-${uid})`}
            />
            <path
              d={
                isLow
                  ? 'M8 26.2Q13.5 24.4 19 26.2T30 26.2'
                  : 'M8 19.5Q13.5 17.5 19 19.5T30 19.5'
              }
              fill="none"
              stroke="#E0F2FE"
              strokeWidth="1.2"
              strokeOpacity="0.85"
            />
          </g>

          {/* Brillo 3D izquierdo */}
          <path
            d="M13.5 19.5C12.7 21.8 12.6 24.3 13.5 26.3"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeOpacity="0.85"
          />

          {/* Indicador dorado cálido en alertas de nivel bajo */}
          {isLow && (
            <g>
              <circle
                cx="29.5"
                cy="28.5"
                r="6.8"
                fill={`url(#goldBadge-${uid})`}
                stroke="#FFFFFF"
                strokeWidth="1.4"
              />
              <rect x="28.6" y="24.9" width="1.8" height="4.4" rx="0.9" fill="#FFFFFF" />
              <circle cx="29.5" cy="31.2" r="1.05" fill="#FFFFFF" />
            </g>
          )}
        </svg>
      </div>
    );
  }

  // 2. Sistema / Dispositivo Conectado (Hogar inteligente + ondas Wi-Fi verdes/cian)
  if (tipo === 'sistema') {
    return (
      <div className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-xs bg-gradient-to-br from-indigo-100 to-cyan-100 dark:from-indigo-500/20 dark:to-cyan-500/20">
        <svg viewBox="0 0 40 40" className="w-8 h-8" aria-hidden="true">
          <defs>
            <linearGradient id={`roofGrad-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#6366F1" />
              <stop offset="100%" stopColor="#2563EB" />
            </linearGradient>
            <linearGradient id={`houseGrad-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E0E7FF" />
              <stop offset="100%" stopColor="#A5B4FC" />
            </linearGradient>
            <linearGradient id={`wifiGrad-${uid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#10B981" />
              <stop offset="100%" stopColor="#06B6D4" />
            </linearGradient>
          </defs>

          {/* Ondas Wi-Fi verdes/cian sobre el techo */}
          <path
            d="M13 10.5C17 7.2 23 7.2 27 10.5"
            fill="none"
            stroke={`url(#wifiGrad-${uid})`}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M16 13.6C18.3 11.7 21.7 11.7 24 13.6"
            fill="none"
            stroke={`url(#wifiGrad-${uid})`}
            strokeWidth="2.1"
            strokeLinecap="round"
          />

          {/* Cuerpo del hogar */}
          <path
            d="M11 21.5L20 14.5L29 21.5V31.5C29 32.6 28.1 33.5 27 33.5H13C11.9 33.5 11 32.6 11 31.5V21.5Z"
            fill={`url(#houseGrad-${uid})`}
          />

          {/* Techo con degradado azul-índigo */}
          <path
            d="M8.5 22L20 13L31.5 22"
            fill="none"
            stroke={`url(#roofGrad-${uid})`}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Puerta / Ventana luminosa */}
          <rect x="16.8" y="24" width="6.4" height="9.5" rx="2.2" fill="#3B82F6" />
          <circle cx="21.2" cy="28.8" r="0.9" fill="#BAE6FD" />
        </svg>
      </div>
    );
  }

  // 3. Bomba / Presión del Agua (Manómetro + onda de agua azul brillante)
  if (tipo === 'bomba') {
    return (
      <div className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-xs bg-gradient-to-br from-cyan-100 to-teal-100 dark:from-cyan-500/20 dark:to-teal-500/25">
        <svg viewBox="0 0 40 40" className="w-8 h-8" aria-hidden="true">
          <defs>
            <linearGradient id={`gaugeRing-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#06B6D4" />
              <stop offset="100%" stopColor="#0284C7" />
            </linearGradient>
            <linearGradient id={`gaugeArc-${uid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="55%" stopColor="#10B981" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
          </defs>

          {/* Base de tubería inferior */}
          <rect x="7" y="29" width="26" height="5.5" rx="2.75" fill="#0284C7" />
          <path
            d="M11 31.7H29"
            stroke="#7DD3FC"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeDasharray="4 3"
          />
          <rect x="17.5" y="24.5" width="5" height="5.5" fill="#0EA5E9" />

          {/* Carcasa del manómetro */}
          <circle cx="20" cy="16.5" r="10.8" fill={`url(#gaugeRing-${uid})`} />
          <circle cx="20" cy="16.5" r="8.3" fill="#F8FAFC" />

          {/* Escala de colores */}
          <path
            d="M13.8 19.2A6.6 6.6 0 1 1 26.2 19.2"
            fill="none"
            stroke={`url(#gaugeArc-${uid})`}
            strokeWidth="2.4"
            strokeLinecap="round"
          />

          {/* Aguja indicadora */}
          <path
            d="M20 16.5L23.8 12.6"
            stroke="#F97316"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="20" cy="16.5" r="2.1" fill="#0F172A" />
        </svg>
      </div>
    );
  }

  // 4. Mensaje de Kai (Burbuja de chat con el rostro amigable de Kai)
  if (tipo === 'kai') {
    return (
      <div className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-xs bg-gradient-to-br from-violet-100 to-cyan-100 dark:from-violet-500/25 dark:to-cyan-500/20">
        <svg viewBox="0 0 40 40" className="w-8 h-8" aria-hidden="true">
          <defs>
            <linearGradient id={`kaiBubble-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#8B5CF6" />
              <stop offset="55%" stopColor="#6366F1" />
              <stop offset="100%" stopColor="#06B6D4" />
            </linearGradient>
          </defs>

          {/* Burbuja de chat redondeada */}
          <path
            d="M9 14.5C9 10.6 12.2 7.5 16.1 7.5H24.9C28.8 7.5 32 10.6 32 14.5V21.5C32 25.4 28.8 28.5 24.9 28.5H17.6L11.5 33V28.3C10 27.1 9 25.2 9 23V14.5Z"
            fill={`url(#kaiBubble-${uid})`}
          />

          {/* Visor interior del rostro de Kai */}
          <rect x="12.8" y="12.2" width="15.4" height="11.2" rx="5.6" fill="#0F172A" fillOpacity="0.82" />

          {/* Ojos luminosos de Kai */}
          <circle cx="17.5" cy="17.2" r="1.7" fill="#38BDF8" />
          <circle cx="23.5" cy="17.2" r="1.7" fill="#38BDF8" />
          <circle cx="18" cy="16.7" r="0.55" fill="#FFFFFF" />
          <circle cx="24" cy="16.7" r="0.55" fill="#FFFFFF" />

          {/* Sonrisa amigable */}
          <path
            d="M18.3 20.3C19.5 21.4 21.5 21.4 22.7 20.3"
            fill="none"
            stroke="#67E8F9"
            strokeWidth="1.5"
            strokeLinecap="round"
          />

          {/* Destello IA */}
          <path
            d="M32 6L33.1 8.4L35.5 9.5L33.1 10.6L32 13L30.9 10.6L28.5 9.5L30.9 8.4Z"
            fill="#FDE047"
          />
        </svg>
      </div>
    );
  }

  // 5. Servicio Confirmado / Pipa (Escudo verde esmeralda brillante con palomita)
  return (
    <div className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-xs bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-500/20 dark:to-teal-500/25">
      <svg viewBox="0 0 40 40" className="w-8 h-8" aria-hidden="true">
        <defs>
          <linearGradient id={`shieldGrad-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#34D399" />
            <stop offset="55%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
        </defs>

        {/* Escudo 3D verde esmeralda */}
        <path
          d="M20 6L31 10.2V19.6C31 26.4 26.3 31.8 20 34C13.7 31.8 9 26.4 9 19.6V10.2L20 6Z"
          fill={`url(#shieldGrad-${uid})`}
        />

        {/* Reflejo sutil superior */}
        <path
          d="M20 7.6L10.8 11.1V19.4C10.8 22 11.6 24.4 12.9 26.4C14.8 18.8 19.2 14.3 29.2 11.6V11.1L20 7.6Z"
          fill="#FFFFFF"
          fillOpacity="0.16"
        />

        {/* Palomita blanca nítida */}
        <path
          d="M14.8 20.1L18.4 23.7L25.6 16.5"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

export const PantallaNotificaciones = ({
  onBack,
  onNavigateToChat,
  onNavigateToServices,
}) => {
  const {
    notifications,
    notificacionesActivas,
    removeNotification,
    markNotificationsAsSeen,
    activeSystem,
  } = useAuth();
  const { isEnglish, t } = useLanguage();

  const [readIds, setReadIds] = useState(() => loadStoredArray(READ_IDS_STORAGE_KEY));
  const [dismissedMockIds, setDismissedMockIds] = useState(() =>
    loadStoredArray(DISMISSED_MOCKS_STORAGE_KEY)
  );

  const defaultMockNotifs = useMemo(
    () => [
      {
        id: 'mock-1',
        type: 'reminder',
        category: 'nivel',
        title: t('notif.mock.reminderTitle'),
        message: t('notif.mock.reminderMsg', {
          system: activeSystem?.name || 'Casa Principal',
          percent: Math.round((activeSystem?.level || 0.68) * 100),
        }),
        time: isEnglish ? '13 min ago' : 'Hace 13 min',
        defaultUnread: true,
        isMock: true,
      },
      {
        id: 'mock-2',
        type: 'message',
        category: 'kai',
        title: t('notif.mock.messageTitle'),
        message: t('notif.mock.messageMsg'),
        time: isEnglish ? '1h ago' : 'Hace 1 h',
        action: onNavigateToChat,
        defaultUnread: true,
        isMock: true,
      },
      {
        id: 'mock-3',
        type: 'order',
        category: 'servicio',
        title: t('notif.mock.orderTitle'),
        message: t('notif.mock.orderMsg'),
        time: isEnglish ? '1h ago' : 'Hace 1 h',
        defaultUnread: false,
        isMock: true,
      },
      {
        id: 'mock-4',
        type: 'offer',
        category: 'promo',
        title: t('notif.mock.offerTitle'),
        message: t('notif.mock.offerMsg'),
        time: isEnglish ? '1h ago' : 'Hace 1 h',
        defaultUnread: false,
        isMock: true,
      },
    ],
    [activeSystem?.level, activeSystem?.name, isEnglish, onNavigateToChat, t]
  );

  // Lista limpia de avisos activos
  const visibleNotifications = useMemo(() => {
    const readSet = new Set(readIds);
    const dismissedSet = new Set(dismissedMockIds);

    const realItems = (notifications || []).map((item) => ({
      ...item,
      tipoVisual: detectNotificationType(item),
      timeLabel: formatRelativeTime(item.time, isEnglish),
      isMock: false,
      isUnread: item.unseen !== false && !readSet.has(item.id),
    }));

    const mockItems = defaultMockNotifs
      .filter((item) => !dismissedSet.has(item.id))
      .map((item) => ({
        ...item,
        tipoVisual: detectNotificationType(item),
        timeLabel: formatRelativeTime(item.time, isEnglish),
        isUnread: item.defaultUnread && !readSet.has(item.id),
      }));

    return [...realItems, ...mockItems];
  }, [notifications, defaultMockNotifs, readIds, dismissedMockIds, isEnglish]);

  const markSingleRead = (itemId) => {
    if (readIds.includes(itemId)) return;
    const nextRead = [...readIds, itemId];
    setReadIds(nextRead);
    saveStoredArray(READ_IDS_STORAGE_KEY, nextRead);

    const stillUnread = visibleNotifications.some(
      (n) => n.id !== itemId && n.isUnread
    );
    if (!stillUnread) {
      markNotificationsAsSeen?.();
    }
  };

  const handleCardClick = (item) => {
    if (item.isUnread) {
      markSingleRead(item.id);
    }
    if (typeof item.action === 'function') {
      item.action();
    }
  };

  const handleDismissSingle = (e, item) => {
    e.stopPropagation();
    if (item.isMock) {
      const nextDismissed = Array.from(new Set([...dismissedMockIds, item.id]));
      setDismissedMockIds(nextDismissed);
      saveStoredArray(DISMISSED_MOCKS_STORAGE_KEY, nextDismissed);
    } else {
      removeNotification?.(item.id);
    }
  };

  const handleClearAll = () => {
    (notifications || []).forEach((n) => removeNotification?.(n.id));
    const allMockIds = defaultMockNotifs.map((m) => m.id);
    const nextDismissed = Array.from(new Set([...dismissedMockIds, ...allMockIds]));
    setDismissedMockIds(nextDismissed);
    saveStoredArray(DISMISSED_MOCKS_STORAGE_KEY, nextDismissed);
    markNotificationsAsSeen?.();
  };

  const handleRequestWater = (e, item) => {
    e.stopPropagation();
    markSingleRead(item.id);
    if (typeof onNavigateToServices === 'function') {
      onNavigateToServices();
    } else {
      onBack?.();
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-slate-50 dark:bg-[#0B1420] rounded-t-[36px] px-4 sm:px-6 pt-6 pb-[calc(env(safe-area-inset-bottom,0px)+112px)] shadow-xl transition-colors">
      {/* Aviso discreto si el usuario silenció las notificaciones en Mi Perfil */}
      {!notificacionesActivas && (
        <div className="mb-4 px-3.5 py-2.5 rounded-2xl bg-slate-200/75 dark:bg-slate-800/80 border border-slate-300/70 dark:border-slate-700/80 flex items-center gap-2.5 text-xs font-medium text-slate-600 dark:text-slate-300">
          <BellOff className="w-4 h-4 text-cyan-500 shrink-0" />
          <span className="leading-snug">{t('notif.screen.mutedBanner')}</span>
        </div>
      )}

      {/* ============================================================== */}
      {/* 1. CABECERA MINIMALISTA EN UNA SOLA LÍNEA                      */}
      {/* ============================================================== */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
          {isEnglish ? 'Recent' : 'Recientes'}
        </h2>

        {visibleNotifications.length > 0 && (
          <button
            type="button"
            onClick={handleClearAll}
            className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer transition"
          >
            {isEnglish ? 'Clear all' : 'Limpiar todo'}
          </button>
        )}
      </div>

      {/* ============================================================== */}
      {/* 2. LISTA LIMPIA DE TARJETAS O ESTADO VACÍO AMIGABLE            */}
      {/* ============================================================== */}
      <div className="space-y-3 flex-1">
        {visibleNotifications.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-10 rounded-3xl px-6 py-10 bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col items-center justify-center text-center"
          >
            <div className="mb-4">
              <IconoNotificacion tipo="servicio" />
            </div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              {isEnglish ? 'All clear' : 'Todo en orden'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-[240px] leading-relaxed">
              {isEnglish
                ? 'You have no new notifications'
                : 'No tienes notificaciones nuevas'}
            </p>
          </motion.div>
        ) : (
          <AnimatePresence initial={false}>
            {visibleNotifications.map((item) => {
              const showWaterAction = item.tipoVisual === 'alerta';
              const showKaiAction = item.tipoVisual === 'kai' && typeof item.action === 'function';

              return (
                <motion.article
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 24, scale: 0.96 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => handleCardClick(item)}
                  className="rounded-2xl p-4 flex items-start gap-3.5 transition-all bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer"
                >
                  {/* Ilustración SVG a todo color */}
                  <IconoNotificacion tipo={item.tipoVisual} />

                  {/* Contenido jerárquico en 3 líneas claras */}
                  <div className="flex-1 min-w-0">
                    {/* Fila 1: Título + Punto sutil no leído + Hora + Cerrar */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        {item.isUnread && (
                          <span
                            className="w-2 h-2 rounded-full bg-cyan-400 shrink-0 mt-1.5"
                            aria-label={isEnglish ? 'Unread' : 'Sin leer'}
                          />
                        )}
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug break-words">
                          {item.title}
                        </h4>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[11px] text-slate-400 shrink-0 font-medium">
                          {item.timeLabel}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => handleDismissSingle(e, item)}
                          className="w-5 h-5 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer text-sm leading-none"
                          title={t('notif.screen.deleteTooltip')}
                          aria-label={t('notif.screen.deleteTooltip')}
                        >
                          ×
                        </button>
                      </div>
                    </div>

                    {/* Fila 2: Mensaje humano en máximo 2 líneas */}
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-1 line-clamp-2 break-words">
                      {item.message}
                    </p>

                    {/* Fila 3: Acción directa opcional solo cuando es útil */}
                    {showWaterAction && (
                      <button
                        type="button"
                        onClick={(e) => handleRequestWater(e, item)}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer"
                      >
                        <span>
                          {isEnglish ? 'Request potable water →' : 'Pedir agua potable →'}
                        </span>
                      </button>
                    )}

                    {showKaiAction && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCardClick(item);
                        }}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer"
                      >
                        <span>
                          {isEnglish ? 'Open chat with Kai →' : 'Hablar con Kai →'}
                        </span>
                      </button>
                    )}
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
};

export default PantallaNotificaciones;
