import { useState } from 'react';
import {
  CircleUserRound,
  FileText,
  Globe,
  LogOut,
  ChevronRight,
  Sun,
  Moon,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { AvatarUsuario } from '../components/common/AvatarUsuario';
import { exportarBitacoraPdf } from '../services/registroAguaService';
import confetti from 'canvas-confetti';

export const PantallaPerfil = ({
  onNavigateToEditAvatar,
  onOpenAvatarSelector,
  onOpenLogout,
}) => {
  const {
    user,
    notificacionesActivas,
    toggleNotificacionesActivas,
    isDark,
    toggleTheme,
    addToast,
  } = useAuth();
  const { lang, setLanguage, t } = useLanguage();
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      await exportarBitacoraPdf();
      confetti({ particleCount: 40, spread: 60, origin: { y: 0.3 } });
      addToast({
        title: t('profile.export.toastTitle'),
        message: t('profile.export.toastMessage'),
        variant: 'success',
        duration: 4000,
        force: true,
      });
    } catch (e) {
      console.error(e);
      addToast({
        title: 'Error al exportar PDF',
        message: e?.message || 'No se pudo generar la bitácora PDF.',
        variant: 'danger',
        duration: 4500,
        force: true,
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleSelectLanguage = (nextLang) => {
    if (nextLang === lang) return;
    setLanguage(nextLang);
    addToast({
      title: nextLang === 'es-MX' ? 'Idioma actualizado' : 'Language updated',
      message:
        nextLang === 'es-MX'
          ? 'Idioma actualizado a Español (México)'
          : 'Language updated to English',
      variant: 'success',
      duration: 3000,
      force: true,
    });
  };

  const handleToggleNotifications = () => {
    toggleNotificacionesActivas(!notificacionesActivas, {
      enabledTitle: t('notif.enabledTitle'),
      enabledMessage: t('notif.enabledMessage'),
      disabledTitle: t('notif.disabledTitle'),
      disabledMessage: t('notif.disabledMessage'),
      nativeBody: t('notif.nativeTestBody'),
    });
  };

  return (
    <div className="flex-1 flex flex-col bg-white dark:bg-[#0F1722] rounded-t-[36px] p-6 sm:p-8 pb-[calc(env(safe-area-inset-bottom,0px)+112px)] shadow-xl">
      {/* Información del Perfil Central */}
      <div className="flex flex-col items-center justify-center pt-2 pb-6 border-b border-slate-100 dark:border-slate-800">
        <AvatarUsuario size="xl" />

        <h3 className="font-extrabold text-xl text-slate-900 dark:text-white mt-3">
          {user?.name || 'Admin HydroHome'}
        </h3>
        <p className="text-xs sm:text-sm text-cyan-600 dark:text-cyan-400 font-medium mt-0.5">
          {user?.email || 'admin@hydrohome.io'}
        </p>

        {/* Botón Editar */}
        <button
          type="button"
          onClick={onNavigateToEditAvatar}
          className="mt-3.5 px-6 py-1.5 rounded-full border border-cyan-500/60 text-cyan-600 dark:text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20 text-xs font-bold transition active:scale-95 cursor-pointer shadow-xs"
        >
          {t('profile.edit')}
        </button>
      </div>

      <div className="space-y-6 mt-6">
        {/* ============================================================== */}
        {/* SECCIÓN GENERAL                                                */}
        {/* ============================================================== */}
        <div>
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-cyan-600 dark:text-cyan-400 mb-3">
            {t('profile.section.general')}
          </h4>
          <div className="space-y-1">
            {/* Personalizador de Avatar */}
            <button
              type="button"
              onClick={onOpenAvatarSelector}
              className="w-full py-3 px-2 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-900/40 rounded-2xl transition cursor-pointer group"
            >
              <div className="flex items-center gap-3.5 text-left">
                <CircleUserRound
                  strokeWidth={1.9}
                  className="w-5 h-5 shrink-0 text-cyan-600 dark:text-cyan-400 group-hover:text-cyan-500 transition-colors"
                />
                <div>
                  <h5 className="font-bold text-sm text-slate-800 dark:text-slate-100">
                    {t('profile.avatar.title')}
                  </h5>
                  <p className="text-xs text-slate-400">{t('profile.avatar.subtitle')}</p>
                </div>
              </div>
              <ChevronRight className="w-4.5 h-4.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
            </button>

            {/* Descargar Bitácora PDF */}
            <button
              type="button"
              onClick={handleExport}
              disabled={isExporting}
              aria-busy={isExporting}
              className="w-full py-3 px-2 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-900/40 rounded-2xl transition cursor-pointer group disabled:opacity-65 disabled:cursor-wait"
            >
              <div className="flex items-center gap-3.5 text-left">
                {isExporting ? (
                  <Loader2 className="w-5 h-5 shrink-0 text-cyan-500 animate-spin" />
                ) : (
                  <FileText className="w-5 h-5 shrink-0 text-slate-400 group-hover:text-cyan-500 transition-colors" />
                )}
                <div>
                  <h5 className="font-bold text-sm text-slate-800 dark:text-slate-100">
                    {isExporting
                      ? lang === 'en'
                        ? 'Generating Logbook (.pdf)...'
                        : 'Generando Bitácora (.pdf)...'
                      : t('profile.export.title')}
                  </h5>
                  <p className="text-xs text-slate-400">{t('profile.export.subtitle')}</p>
                </div>
              </div>
              <ChevronRight className="w-4.5 h-4.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
            </button>

            {/* Selector Bilingüe: Idioma / Language */}
            <div className="w-full py-3 px-2 flex flex-col gap-3 rounded-2xl">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5 text-left min-w-0">
                  <Globe className="w-5 h-5 text-cyan-500 shrink-0" />
                  <div className="min-w-0">
                    <h5 className="font-bold text-sm text-slate-800 dark:text-slate-100">
                      {t('profile.language.title')}
                    </h5>
                    <p className="text-xs text-slate-400">
                      {t('profile.language.current')}
                    </p>
                  </div>
                </div>
              </div>

              {/* Segmented Pill Exclusivo: Español (México) / English */}
              <div
                role="radiogroup"
                aria-label={t('profile.language.title')}
                className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-[#132235] border border-slate-200/80 dark:border-slate-800"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={lang === 'es-MX'}
                  onClick={() => handleSelectLanguage('es-MX')}
                  className={`py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    lang === 'es-MX'
                      ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <span aria-hidden="true">🇲🇽</span>
                  <span className="truncate">{t('profile.language.es')}</span>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={lang === 'en'}
                  onClick={() => handleSelectLanguage('en')}
                  className={`py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    lang === 'en'
                      ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <span aria-hidden="true">🇺🇸</span>
                  <span className="truncate">{t('profile.language.en')}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* SECCIÓN NOTIFICACIONES                                         */}
        {/* ============================================================== */}
        <div>
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-cyan-600 dark:text-cyan-400 mb-3">
            {t('profile.section.notifications')}
          </h4>
          <div className="space-y-3">
            {/* Notificaciones Push Switch (Funcional con API Notification + estado global) */}
            <div className="py-2 px-2 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h5 className="font-bold text-sm text-slate-800 dark:text-slate-100">
                  {t('profile.push.title')}
                </h5>
                <p className="text-xs text-slate-400 leading-snug">
                  {t('profile.push.subtitle')}
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={notificacionesActivas}
                aria-label={t('profile.push.title')}
                onClick={handleToggleNotifications}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  notificacionesActivas
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-600'
                    : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    notificacionesActivas ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Modo Oscuro */}
            <div className="py-2 px-2 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h5 className="font-bold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <span>{t('profile.darkMode.title')}</span>
                  {isDark ? (
                    <Moon className="w-3.5 h-3.5 text-sky-400" />
                  ) : (
                    <Sun className="w-3.5 h-3.5 text-amber-500" />
                  )}
                </h5>
                <p className="text-xs text-slate-400">{t('profile.darkMode.subtitle')}</p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={isDark}
                aria-label={t('profile.darkMode.title')}
                onClick={toggleTheme}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  isDark
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-600'
                    : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    isDark ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* SECCIÓN MÁS OPCIONES                                           */}
        {/* ============================================================== */}
        <div>
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-cyan-600 dark:text-cyan-400 mb-3">
            {t('profile.section.more')}
          </h4>
          <div className="space-y-1">
            {/* Cerrar sesión */}
            <button
              type="button"
              onClick={onOpenLogout}
              className="w-full py-3 px-2 flex items-center justify-between hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-2xl transition cursor-pointer group"
            >
              <div className="flex items-center gap-3.5 text-left">
                <LogOut className="w-5 h-5 text-rose-500" />
                <div>
                  <h5 className="font-bold text-sm text-rose-600 dark:text-rose-400">
                    {t('profile.logout.title')}
                  </h5>
                  <p className="text-xs text-slate-400">{t('profile.logout.subtitle')}</p>
                </div>
              </div>
              <ChevronRight className="w-4.5 h-4.5 text-rose-400 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PantallaPerfil;
