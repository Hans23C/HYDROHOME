import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Droplets,
  Gauge,
  Globe,
  LogOut,
  MapPin,
  Moon,
  Phone,
  ShieldCheck,
  Sparkles,
  Sun,
  Wifi,
  AlertCircle,
  ExternalLink,
  Pencil,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { PantallaNuevoSistemaFlujo } from './PantallaNuevoSistemaFlujo';

const HYDROSYSTEM_WHATSAPP_NUMBER = '527121552205';
const CAPACITY_OPTIONS = ['1,100 L', '2,500 L', '5,000 L', '10,000 L', '20,000 L', 'other'];

const WhatsAppIcon = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.49 0 .14 5.34.14 11.92c0 2.1.55 4.15 1.59 5.95L0 24l6.3-1.65a11.9 11.9 0 0 0 5.75 1.47h.01c6.57 0 11.92-5.34 11.92-11.92 0-3.18-1.24-6.17-3.46-8.42ZM12.06 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.64-.24-.37a9.84 9.84 0 0 1-1.52-5.26c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.9 7c0 5.45-4.44 9.87-9.89 9.87Zm5.42-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.25-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.44-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.87 1.22 3.07.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35Z" />
  </svg>
);

export const PantallaActivacionCuenta = ({ onOpenLogout }) => {
  const { user, isDark, toggleTheme, addToast } = useAuth();
  const { lang, setLanguage, isEnglish, t } = useLanguage();

  // 'choice' | 'link' | 'install'
  const [mode, setMode] = useState('choice');

  // Formulario Opción B: Solicitar Instalación a HydroSystem (WhatsApp)
  const [zone, setZone] = useState('');
  const [street, setStreet] = useState('');
  const [capacityOption, setCapacityOption] = useState('5,000 L');
  const [customCapacity, setCustomCapacity] = useState('');
  const [pumpOption, setPumpOption] = useState(''); // 'own' | 'included'
  const [ductsOption, setDuctsOption] = useState(''); // '1' | '2' | '3' | '4+'
  const [fieldErrors, setFieldErrors] = useState({});
  const [submittedRequest, setSubmittedRequest] = useState(null);

  const zoneInputRef = useRef(null);
  const streetInputRef = useRef(null);
  const customCapacityInputRef = useRef(null);

  const userFullName =
    user?.name?.trim() ||
    `${user?.firstName || ''} ${user?.lastName || ''}`.trim() ||
    'Usuario HYDROHOME';
  const userEmail = user?.email?.trim() || '';

  const ductOptionsList = [
    { id: '1', labelEs: '1 ducto', labelEn: t('activation.duct1') },
    { id: '2', labelEs: '2 ductos', labelEn: t('activation.duct2') },
    { id: '3', labelEs: '3 ductos', labelEn: t('activation.duct3') },
    { id: '4+', labelEs: '4 o más ductos', labelEn: t('activation.duct4Plus') },
  ];

  const clearFieldError = (key) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleToggleLanguage = () => {
    setLanguage(lang === 'es-MX' ? 'en' : 'es-MX');
  };

  const handleRequestInstallation = (e) => {
    e.preventDefault();

    const trimmedZone = zone.trim();
    const trimmedStreet = street.trim();
    const resolvedCapacity =
      capacityOption === 'other' ? customCapacity.trim() : capacityOption;

    const errors = {};
    if (!trimmedZone) errors.zone = t('activation.fieldZoneError');
    if (!trimmedStreet) errors.street = t('activation.fieldStreetError');
    if (!resolvedCapacity) errors.capacity = t('activation.fieldCapacityError');
    if (!pumpOption) errors.pump = t('activation.fieldPumpError');
    if (!ductsOption) errors.ducts = t('activation.fieldDuctsError');

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      if (errors.zone) {
        zoneInputRef.current?.focus();
      } else if (errors.street) {
        streetInputRef.current?.focus();
      } else if (errors.capacity && capacityOption === 'other') {
        customCapacityInputRef.current?.focus();
      }
      return;
    }

    setFieldErrors({});

    const selectedDuct = ductOptionsList.find((d) => d.id === ductsOption);
    const pumpTextEs =
      pumpOption === 'included'
        ? 'Solicito bomba de agua incluida'
        : 'Ya cuento con bomba propia';
    const pumpTextEn =
      pumpOption === 'included'
        ? t('activation.pumpIncluded')
        : t('activation.pumpOwn');
    const ductsTextEs = selectedDuct ? selectedDuct.labelEs : ductsOption;
    const ductsTextEn = selectedDuct ? selectedDuct.labelEn : ductsOption;

    const message = isEnglish
      ? [
          'Hello HydroSystem, I would like to request the installation of the HYDROHOME smart water system.',
          '',
          `• Name: ${userFullName}`,
          `• Email: ${userEmail}`,
          `• Area / Neighborhood: ${trimmedZone}`,
          `• Street and Number: ${trimmedStreet}`,
          `• Tank Capacity: ${resolvedCapacity}`,
          `• Water Pump: ${pumpTextEn}`,
          `• Water Ducts / Outlets: ${ductsTextEn}`,
          '',
          'I look forward to your quote and availability.',
        ].join('\n')
      : [
          'Hola HydroSystem, me gustaría solicitar la instalación del sistema inteligente HYDROHOME.',
          '',
          `• Nombre: ${userFullName}`,
          `• Correo: ${userEmail}`,
          `• Zona / Colonia: ${trimmedZone}`,
          `• Calle y Número: ${trimmedStreet}`,
          `• Capacidad de depósito: ${resolvedCapacity}`,
          `• Bomba de agua: ${pumpTextEs}`,
          `• Ductos de agua a cubrir: ${ductsTextEs}`,
          '',
          'Quedo atento a su cotización y disponibilidad.',
        ].join('\n');

    const whatsappUrl = `https://wa.me/${HYDROSYSTEM_WHATSAPP_NUMBER}?text=${encodeURIComponent(
      message
    )}`;

    try {
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    } catch {
      // Si el navegador bloquea window.open, el enlace directo en la confirmación permite reabrirlo
    }

    setSubmittedRequest({
      zone: trimmedZone,
      street: trimmedStreet,
      capacity: resolvedCapacity,
      pumpLabel: isEnglish ? pumpTextEn : pumpTextEs,
      ductsLabel: isEnglish ? ductsTextEn : ductsTextEs,
      whatsappUrl,
    });

    addToast?.({
      title: t('activation.confirmedTitle'),
      message: `${t('activation.providerName')} (${t('activation.providerPhone')})`,
      variant: 'success',
      duration: 4000,
      force: true,
    });
  };

  const getInputClass = (hasError) =>
    `w-full px-4 py-3.5 rounded-2xl text-sm font-semibold bg-white dark:bg-[#07131F] text-slate-900 dark:text-white placeholder:text-slate-400 border transition focus:outline-none ${
      hasError
        ? 'border-rose-500 ring-2 ring-rose-500/20 focus:border-rose-500'
        : 'border-slate-200 dark:border-slate-700 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20'
    }`;

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-slate-50 dark:bg-[#0B1726] text-slate-800 dark:text-slate-100 overflow-hidden">
      {/* Cabecera fija de Activación: controles seguros + Cerrar Sesión */}
      <header className="shrink-0 bg-gradient-to-br from-[#0E3358] via-[#0B2A4A] to-[#0284C7] dark:from-[#071525] dark:via-[#0B2239] dark:to-[#0E3358] text-white px-4 sm:px-5 pt-[calc(env(safe-area-inset-top,0px)+14px)] pb-9 shadow-lg relative z-10">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {mode !== 'choice' ? (
              <button
                type="button"
                onClick={() => {
                  setMode('choice');
                  setFieldErrors({});
                }}
                className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 flex items-center justify-center transition cursor-pointer active:scale-95 shrink-0"
                title={t('activation.backToOptions')}
                aria-label={t('activation.backToOptions')}
              >
                <ArrowLeft className="w-4.5 h-4.5 text-white" />
              </button>
            ) : (
              <img
                src="/assets/images/Logo_sin_letras_sin_fondo.png"
                alt="HYDROHOME"
                className="w-9 h-9 object-contain shrink-0 drop-shadow-[0_2px_10px_rgba(56,189,248,0.5)]"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/assets/images/Home_white.png';
                }}
              />
            )}

            <div className="min-w-0">
              <span className="block text-sm font-black tracking-wide leading-tight truncate">
                HYDROHOME
              </span>
              <span className="block text-[11px] font-semibold text-cyan-100/80 truncate">
                {userEmail || userFullName}
              </span>
            </div>
          </div>

          {/* Controles rápidos: Idioma, Tema y Cerrar Sesión */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleLanguage}
              className="h-9 px-2.5 rounded-xl bg-white/12 hover:bg-white/22 border border-white/15 text-xs font-extrabold text-white inline-flex items-center gap-1 transition cursor-pointer active:scale-95"
              title={t('profile.language.title')}
              aria-label={t('profile.language.title')}
            >
              <Globe className="w-3.5 h-3.5 text-cyan-200" />
              <span>{lang === 'es-MX' ? 'ES' : 'EN'}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="w-9 h-9 rounded-xl bg-white/12 hover:bg-white/22 border border-white/15 text-white flex items-center justify-center transition cursor-pointer active:scale-95"
              title={isDark ? t('activation.lightMode') : t('activation.darkMode')}
              aria-label={isDark ? t('activation.lightMode') : t('activation.darkMode')}
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-300" />
              ) : (
                <Moon className="w-4 h-4 text-cyan-100" />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenLogout}
              className="h-9 px-3 rounded-xl bg-rose-500/25 hover:bg-rose-500/40 border border-rose-300/35 text-xs font-extrabold text-white inline-flex items-center gap-1.5 transition cursor-pointer active:scale-95"
              title={t('activation.logout')}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden xs:inline sm:inline">{t('activation.logout')}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Contenedor scrollable principal */}
      <main className="flex-1 min-h-0 overflow-y-auto overscroll-y-none bg-slate-50 dark:bg-[#0B1726] rounded-t-[28px] -mt-5 relative z-20 no-scrollbar pb-[calc(env(safe-area-inset-bottom,0px)+28px)]">
        <AnimatePresence mode="wait">
          {/* ============================================================== */}
          {/* VISTA PRINCIPAL DE ACTIVACIÓN (2 CAMINOS DIRECTOS)             */}
          {/* ============================================================== */}
          {mode === 'choice' && (
            <motion.div
              key="activation-choice"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="p-5 sm:p-6 space-y-5 max-w-md mx-auto"
            >
              {/* Encabezado Principal Minimalista y Directo */}
              <div className="pt-1 text-center">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold tracking-wide bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                  <span>{t('activation.badge')}</span>
                </span>

                <h1 className="mt-3 text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
                  {t('activation.greeting', { name: userFullName })}
                </h1>

                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium">
                  {t('activation.subtitle')}
                </p>
              </div>

              {/* TARJETA 1: ENLAZAR EQUIPO EXISTENTE */}
              <section className="rounded-3xl p-5 bg-white dark:bg-[#0F1E33] border border-cyan-500/30 dark:border-cyan-400/25 shadow-md shadow-cyan-950/5 dark:shadow-black/25 space-y-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-500/30 to-blue-600/20 border border-cyan-400/40 shadow-lg shadow-cyan-500/15 flex items-center justify-center shrink-0 relative">
                    <Cpu className="w-6 h-6 text-cyan-600 dark:text-cyan-300" strokeWidth={1.9} />
                    <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 text-white flex items-center justify-center shadow-sm ring-2 ring-white dark:ring-[#0F1E33]">
                      <Wifi className="w-2.5 h-2.5" strokeWidth={2.75} />
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="block text-[10px] font-bold tracking-wider uppercase text-cyan-600 dark:text-cyan-400">
                      {t('activation.optionALabel')}
                    </span>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white leading-snug mt-0.5">
                      {t('activation.optionATitle')}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {t('activation.optionADesc')}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setMode('link')}
                  className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#0E3358] to-[#0284C7] hover:from-[#0B2239] hover:to-[#0369A1] text-white font-bold text-sm shadow-lg shadow-cyan-500/20 active:scale-[0.99] transition cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>{t('activation.optionACta')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </section>

              {/* TARJETA 2: INSTALACIÓN CON PROVEEDOR OFICIAL */}
              <section className="rounded-3xl p-5 bg-white dark:bg-[#0F1E33] border border-emerald-500/30 dark:border-emerald-400/25 shadow-md shadow-emerald-950/5 dark:shadow-black/25 space-y-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500/30 to-teal-600/20 border border-emerald-400/40 shadow-lg shadow-emerald-500/15 flex items-center justify-center shrink-0 relative">
                    <ShieldCheck className="w-6 h-6 text-emerald-600 dark:text-emerald-300" strokeWidth={1.9} />
                    <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 text-white flex items-center justify-center shadow-sm ring-2 ring-white dark:ring-[#0F1E33]">
                      <Sparkles className="w-2.5 h-2.5" strokeWidth={2.5} />
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="block text-[10px] font-bold tracking-wider uppercase text-emerald-600 dark:text-emerald-400">
                      {t('activation.optionBLabel')}
                    </span>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white leading-snug mt-0.5">
                      {t('activation.optionBTitle')}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {t('activation.optionBDesc')}
                    </p>
                  </div>
                </div>

                {/* Tarjeta compacta del proveedor oficial (1 fila limpia) */}
                <div className="px-3.5 py-2.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-500/25 flex items-center justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-1.5 truncate">
                    <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {t('activation.providerName')}
                    </span>
                    <span className="text-slate-400 dark:text-slate-500">·</span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {t('activation.providerBadge')}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white dark:bg-[#07131F] border border-emerald-200 dark:border-emerald-500/30 text-xs font-semibold font-mono text-emerald-700 dark:text-emerald-300 shrink-0">
                    <Phone className="w-3 h-3" />
                    <span>{t('activation.providerPhone')}</span>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setMode('install')}
                  className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-lg shadow-emerald-500/20 active:scale-[0.99] transition cursor-pointer flex items-center justify-center gap-2"
                >
                  <WhatsAppIcon className="w-4.5 h-4.5" />
                  <span>{t('activation.optionBCta')}</span>
                </button>
              </section>
            </motion.div>
          )}

          {/* ============================================================== */}
          {/* OPCIÓN A: FORMULARIO EXISTENTE DE ENLAZAR NUEVO SISTEMA        */}
          {/* ============================================================== */}
          {mode === 'link' && (
            <motion.div
              key="activation-link"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="flex flex-col min-h-full"
            >
              <div className="px-5 pt-5 pb-2 max-w-md w-full mx-auto">
                <button
                  type="button"
                  onClick={() => setMode('choice')}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer mb-2"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{t('activation.backToOptions')}</span>
                </button>
                <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                  {t('activation.linkHeading')}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  {t('activation.linkSubheading')}
                </p>
              </div>

              {/* Reutiliza exactamente el formulario existente de Enlazar / Agregar Nuevo Sistema */}
              <PantallaNuevoSistemaFlujo onFinish={() => setMode('choice')} />
            </motion.div>
          )}

          {/* ============================================================== */}
          {/* OPCIÓN B: SOLICITAR INSTALACIÓN A HYDROSYSTEM POR WHATSAPP     */}
          {/* ============================================================== */}
          {mode === 'install' && (
            <motion.div
              key="activation-install"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="p-5 sm:p-6 space-y-5 max-w-md mx-auto"
            >
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setMode('choice');
                    setFieldErrors({});
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer mb-2"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{t('activation.backToOptions')}</span>
                </button>

                {/* Tarjeta oficial del proveedor autorizado HydroSystem */}
                <div className="p-4 rounded-3xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-lg shadow-emerald-600/20">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20">
                        <ShieldCheck className="w-3 h-3" />
                        <span>{t('activation.providerBadge')}</span>
                      </span>
                      <h2 className="text-xl font-black mt-1.5 tracking-tight">
                        {t('activation.providerName')}
                      </h2>
                    </div>

                    <div className="text-right">
                      <span className="block text-[10px] font-bold text-emerald-100 uppercase tracking-wide">
                        {t('activation.providerPhoneLabel')}
                      </span>
                      <span className="inline-flex items-center gap-1.5 mt-0.5 text-sm font-mono font-black">
                        <Phone className="w-3.5 h-3.5" />
                        <span>{t('activation.providerPhone')}</span>
                      </span>
                      <span className="block text-[10px] font-mono text-emerald-100/80">
                        +52 7121552205
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {submittedRequest ? (
                /* Confirmación visual clara después de enviar por WhatsApp */
                <div className="rounded-3xl p-5 bg-white dark:bg-[#0F1E33] border border-emerald-500/35 shadow-md space-y-4">
                  <div className="flex flex-col items-center text-center pt-1">
                    <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3">
                      <CheckCircle2 className="w-8 h-8" />
                    </div>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white">
                      {t('activation.confirmedTitle')}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                      {t('activation.confirmedDesc')}
                    </p>
                  </div>

                  {/* Resumen de la solicitud enviada */}
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#07131F] border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                    <span className="block text-[10px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                      {t('activation.confirmedSummary')}
                    </span>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400">
                        {t('activation.fieldZoneLabel')}:
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white text-right">
                        {submittedRequest.zone}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400">
                        {t('activation.fieldStreetLabel')}:
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white text-right">
                        {submittedRequest.street}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400">
                        {t('activation.fieldCapacityLabel')}:
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white text-right">
                        {submittedRequest.capacity}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400">
                        {t('activation.fieldPumpLabel')}:
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white text-right">
                        {submittedRequest.pumpLabel}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400">
                        {t('activation.fieldDuctsLabel')}:
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white text-right">
                        {submittedRequest.ductsLabel}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <a
                      href={submittedRequest.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm shadow-lg shadow-emerald-500/20 transition flex items-center justify-center gap-2"
                    >
                      <WhatsAppIcon className="w-4.5 h-4.5" />
                      <span>{t('activation.confirmedReopen')}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>

                    <button
                      type="button"
                      onClick={() => setSubmittedRequest(null)}
                      className="w-full py-3 px-4 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>{t('activation.confirmedEdit')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMode('link')}
                      className="w-full py-3 px-4 rounded-2xl border border-cyan-500/35 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 font-extrabold text-xs transition cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Cpu className="w-3.5 h-3.5" />
                      <span>{t('activation.confirmedHaveKit')}</span>
                    </button>
                  </div>
                </div>
              ) : (
                /* Formulario de solicitud de instalación para HydroSystem */
                <form
                  onSubmit={handleRequestInstallation}
                  noValidate
                  className="rounded-3xl p-5 bg-white dark:bg-[#0F1E33] border border-slate-200 dark:border-slate-800 shadow-md space-y-5"
                >
                  <div>
                    <h3 className="text-base font-black text-slate-900 dark:text-white">
                      {t('activation.formTitle')}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                      {t('activation.formSubtitle')}
                    </p>
                  </div>

                  {/* 1. Municipio / Colonia donde vive */}
                  <div>
                    <label
                      htmlFor="hydro-install-zone"
                      className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      <MapPin className="w-3.5 h-3.5 text-cyan-500" />
                      <span>{t('activation.fieldZoneLabel')}</span>
                    </label>
                    <input
                      ref={zoneInputRef}
                      id="hydro-install-zone"
                      type="text"
                      value={zone}
                      onChange={(e) => {
                        setZone(e.target.value);
                        clearFieldError('zone');
                      }}
                      placeholder={t('activation.fieldZonePlaceholder')}
                      aria-invalid={Boolean(fieldErrors.zone)}
                      className={getInputClass(Boolean(fieldErrors.zone))}
                    />
                    {fieldErrors.zone && (
                      <p
                        role="alert"
                        className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-rose-500 dark:text-rose-400"
                      >
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{fieldErrors.zone}</span>
                      </p>
                    )}
                  </div>

                  {/* 2. Calle y Número */}
                  <div>
                    <label
                      htmlFor="hydro-install-street"
                      className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      {t('activation.fieldStreetLabel')}
                    </label>
                    <input
                      ref={streetInputRef}
                      id="hydro-install-street"
                      type="text"
                      value={street}
                      onChange={(e) => {
                        setStreet(e.target.value);
                        clearFieldError('street');
                      }}
                      placeholder={t('activation.fieldStreetPlaceholder')}
                      aria-invalid={Boolean(fieldErrors.street)}
                      className={getInputClass(Boolean(fieldErrors.street))}
                    />
                    {fieldErrors.street && (
                      <p
                        role="alert"
                        className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-rose-500 dark:text-rose-400"
                      >
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{fieldErrors.street}</span>
                      </p>
                    )}
                  </div>

                  {/* 3. Capacidad de Cisterna / Tinaco */}
                  <div>
                    <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      <Droplets className="w-3.5 h-3.5 text-cyan-500" />
                      <span>{t('activation.fieldCapacityLabel')}</span>
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {CAPACITY_OPTIONS.map((opt) => {
                        const isSelected = capacityOption === opt;
                        const label = opt === 'other' ? t('activation.capacityOther') : opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => {
                              setCapacityOption(opt);
                              clearFieldError('capacity');
                            }}
                            className={`py-2.5 px-2 rounded-xl text-xs font-extrabold border transition cursor-pointer active:scale-95 ${
                              isSelected
                                ? 'bg-cyan-500/15 border-cyan-500 text-cyan-700 dark:text-cyan-300 shadow-xs'
                                : 'bg-slate-50 dark:bg-[#07131F] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-cyan-400/60'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>

                    {capacityOption === 'other' && (
                      <input
                        ref={customCapacityInputRef}
                        type="text"
                        value={customCapacity}
                        onChange={(e) => {
                          setCustomCapacity(e.target.value);
                          clearFieldError('capacity');
                        }}
                        placeholder={t('activation.fieldCapacityOtherPlaceholder')}
                        aria-invalid={Boolean(fieldErrors.capacity)}
                        className={`${getInputClass(Boolean(fieldErrors.capacity))} mt-2.5`}
                      />
                    )}

                    {fieldErrors.capacity && (
                      <p
                        role="alert"
                        className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-rose-500 dark:text-rose-400"
                      >
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{fieldErrors.capacity}</span>
                      </p>
                    )}
                  </div>

                  {/* 4. Bomba de Agua (2 opciones claras) */}
                  <div>
                    <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      <Gauge className="w-3.5 h-3.5 text-cyan-500" />
                      <span>{t('activation.fieldPumpLabel')}</span>
                    </span>
                    <div
                      className={`space-y-2.5 rounded-2xl ${
                        fieldErrors.pump ? 'p-1.5 ring-2 ring-rose-500/30 bg-rose-500/5' : ''
                      }`}
                    >
                      {[
                        {
                          id: 'own',
                          title: t('activation.pumpOwn'),
                          desc: t('activation.pumpOwnDesc'),
                        },
                        {
                          id: 'included',
                          title: t('activation.pumpIncluded'),
                          desc: t('activation.pumpIncludedDesc'),
                        },
                      ].map((opt) => {
                        const isSelected = pumpOption === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setPumpOption(opt.id);
                              clearFieldError('pump');
                            }}
                            className={`w-full p-3.5 rounded-2xl border text-left transition cursor-pointer flex items-start gap-3 ${
                              isSelected
                                ? 'bg-cyan-500/12 border-cyan-500 ring-1 ring-cyan-500/30'
                                : 'bg-slate-50 dark:bg-[#07131F] border-slate-200 dark:border-slate-700 hover:border-cyan-400/50'
                            }`}
                          >
                            <span
                              className={`mt-0.5 w-4.5 h-4.5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                isSelected
                                  ? 'border-cyan-500 bg-cyan-500'
                                  : 'border-slate-400 dark:border-slate-600'
                              }`}
                            >
                              {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </span>
                            <span className="min-w-0">
                              <span className="block text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white leading-tight">
                                {opt.title}
                              </span>
                              <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                                {opt.desc}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {fieldErrors.pump && (
                      <p
                        role="alert"
                        className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-rose-500 dark:text-rose-400"
                      >
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{fieldErrors.pump}</span>
                      </p>
                    )}
                  </div>

                  {/* 5. Cantidad de Ductos / Salidas de Agua a Cubrir */}
                  <div>
                    <span className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      {t('activation.fieldDuctsLabel')}
                    </span>
                    <div
                      className={`grid grid-cols-2 gap-2 rounded-2xl ${
                        fieldErrors.ducts ? 'p-1.5 ring-2 ring-rose-500/30 bg-rose-500/5' : ''
                      }`}
                    >
                      {ductOptionsList.map((opt) => {
                        const isSelected = ductsOption === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setDuctsOption(opt.id);
                              clearFieldError('ducts');
                            }}
                            className={`py-2.5 px-3 rounded-xl text-xs font-extrabold border transition cursor-pointer active:scale-95 ${
                              isSelected
                                ? 'bg-cyan-500/15 border-cyan-500 text-cyan-700 dark:text-cyan-300'
                                : 'bg-slate-50 dark:bg-[#07131F] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-cyan-400/60'
                            }`}
                          >
                            {isEnglish ? opt.labelEn : opt.labelEs}
                          </button>
                        );
                      })}
                    </div>
                    {fieldErrors.ducts && (
                      <p
                        role="alert"
                        className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-rose-500 dark:text-rose-400"
                      >
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{fieldErrors.ducts}</span>
                      </p>
                    )}
                  </div>

                  {/* Botón Solicitar Servicio por WhatsApp */}
                  <button
                    type="submit"
                    className="w-full py-4 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm shadow-lg shadow-emerald-500/25 active:scale-[0.99] transition cursor-pointer flex items-center justify-center gap-2"
                  >
                    <WhatsAppIcon className="w-5 h-5" />
                    <span>{t('activation.submitWhatsapp')}</span>
                  </button>
                </form>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};

export default PantallaActivacionCuenta;
