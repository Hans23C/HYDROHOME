import { useEffect } from 'react';
import { Bell, BellOff, CheckCircle2, MessageSquare, Tag, Droplets, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export const PantallaNotificaciones = ({ onNavigateToChat }) => {
  const {
    notifications,
    notificacionesActivas,
    removeNotification,
    markNotificationsAsSeen,
    activeSystem,
  } = useAuth();
  const { t } = useLanguage();

  useEffect(() => {
    markNotificationsAsSeen?.();
  }, [markNotificationsAsSeen]);

  const defaultMockNotifs = [
    {
      id: 'mock-1',
      type: 'reminder',
      title: t('notif.mock.reminderTitle'),
      message: t('notif.mock.reminderMsg', {
        system: activeSystem?.name || 'Casa Principal',
        percent: Math.round((activeSystem?.level || 0.68) * 100),
      }),
      time: '13 min',
      iconBg: 'bg-[#EBF2FF] dark:bg-blue-950/40 text-blue-600',
      icon: Bell,
    },
    {
      id: 'mock-2',
      type: 'message',
      title: t('notif.mock.messageTitle'),
      message: t('notif.mock.messageMsg'),
      time: '1 h',
      iconBg: 'bg-[#EBF8FF] dark:bg-sky-950/40 text-sky-600',
      icon: MessageSquare,
      action: onNavigateToChat,
    },
    {
      id: 'mock-3',
      type: 'order',
      title: t('notif.mock.orderTitle'),
      message: t('notif.mock.orderMsg'),
      time: '1 h',
      iconBg: 'bg-[#E6FFFB] dark:bg-emerald-950/40 text-emerald-600',
      icon: CheckCircle2,
    },
    {
      id: 'mock-4',
      type: 'offer',
      title: t('notif.mock.offerTitle'),
      message: t('notif.mock.offerMsg'),
      time: '1 h',
      iconBg: 'bg-cyan-50 dark:bg-cyan-950/40 text-cyan-600 dark:text-cyan-400',
      icon: Tag,
    },
  ];

  return (
    <div className="flex-1 flex flex-col bg-white dark:bg-[#0F1722] rounded-t-[36px] p-6 sm:p-8 shadow-xl pb-24">
      {/* Banner cuando las notificaciones están silenciadas */}
      {!notificacionesActivas && (
        <div className="mb-4 px-3.5 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-center gap-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <BellOff className="w-4 h-4 text-cyan-500 shrink-0" />
          <span>{t('notif.screen.mutedBanner')}</span>
        </div>
      )}

      {/* Encabezado de la Sección */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
        <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
          {t('notif.screen.today')}
        </h2>
        <span className="text-xs font-bold text-slate-400">
          {t('notif.screen.count', {
            count: (notifications?.length || 0) + defaultMockNotifs.length,
          })}
        </span>
      </div>

      {/* Lista de Notificaciones Estilizada */}
      <div className="divide-y divide-slate-100 dark:divide-slate-800/60 mt-2">
        {/* Notificaciones Reales Dinámicas del AuthContext */}
        {notifications?.map((item) => (
          <div
            key={item.id}
            className="py-4 flex items-start gap-4 group hover:bg-slate-50 dark:hover:bg-slate-900/40 px-2 rounded-2xl transition"
          >
            <div className="w-12 h-12 rounded-2xl bg-cyan-50 dark:bg-cyan-950/40 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
              <Droplets className="w-6 h-6 fill-current" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                  {item.title}
                </h4>
                <span className="text-[11px] text-slate-400 shrink-0 font-medium">
                  {item.time || t('notif.time.now')}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                {item.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => removeNotification(item.id)}
              className="p-1.5 rounded-lg text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition cursor-pointer"
              title={t('notif.screen.deleteTooltip')}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}

        {/* Notificaciones de Referencia */}
        {defaultMockNotifs.map((n) => {
          const Icon = n.icon;
          return (
            <div
              key={n.id}
              onClick={n.action}
              className={`py-4.5 flex items-start gap-4 px-2 rounded-2xl transition ${
                n.action ? 'cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900/40' : ''
              }`}
            >
              <div
                className={`w-13 h-13 rounded-2xl ${n.iconBg} flex items-center justify-center shrink-0`}
              >
                <Icon className="w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                    {n.title}
                  </h4>
                  <span className="text-[11px] text-slate-400 shrink-0 font-medium">{n.time}</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  {n.message}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PantallaNotificaciones;
