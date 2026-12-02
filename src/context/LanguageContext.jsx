/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const LANGUAGE_STORAGE_KEY = 'hydro_language';
export const SUPPORTED_LANGUAGES = ['es-MX', 'en'];

const TRANSLATIONS = {
  'es-MX': {
    // Navegación y Cabecera
    'nav.home': 'Inicio',
    'nav.consumption': 'Consumo',
    'nav.systems': 'Sistemas',
    'nav.profile': 'Perfil',
    'header.notifications': 'Notificaciones',
    'header.chat': 'Soporte Inteligente',
    'header.services': 'Servicios de Agua Potable',
    'header.editProfile': 'Editar Perfil',
    'header.changePassword': 'Cambiar Contraseña',
    'header.addSystem': 'Agregar Nuevo Sistema',
    'header.incidents': 'Bitácora de Incidencias',
    'header.consumption': 'Historial de Consumo',
    'header.systems': 'Mis Sistemas',
    'header.profile': 'Mi Perfil',
    'header.back': 'Volver',
    'header.viewProfile': 'Ver Perfil',
    'header.notificationsActive': 'Notificaciones activas',
    'header.notificationsMuted': 'Notificaciones silenciadas',
    'app.fullscreen': 'Pantalla Completa',
    'app.simulator': 'Modo Simulador',

    // Mi Perfil
    'profile.edit': 'Editar',
    'profile.section.general': 'GENERAL',
    'profile.avatar.title': 'Avatar Hydro Home',
    'profile.avatar.subtitle': 'Elige tu asistente o personaje de perfil',
    'profile.export.title': 'Descargar Bitácora (.pdf)',
    'profile.export.subtitle': 'Reporte ejecutivo con gráficas y lecturas',
    'profile.export.toastTitle': 'Exportación Exitosa',
    'profile.export.toastMessage': 'Bitácora descargada en formato PDF (.pdf).',
    'profile.language.title': 'Idioma',
    'profile.language.current': 'Español (México)',
    'profile.language.es': 'Español (México)',
    'profile.language.en': 'English',
    'profile.language.updatedTitle': 'Idioma actualizado',
    'profile.language.updatedMessage': 'Idioma actualizado a Español (México)',
    'profile.section.notifications': 'NOTIFICACIONES',
    'profile.push.title': 'Notificaciones Push',
    'profile.push.subtitle': 'Alertas de nivel, fugas y resumen diario',
    'profile.darkMode.title': 'Modo Oscuro',
    'profile.darkMode.subtitle': 'Apariencia visual de la app',
    'profile.section.more': 'MÁS OPCIONES',
    'profile.logout.title': 'Cerrar sesión',
    'profile.logout.subtitle': 'Cerrar sesión en este dispositivo',

    // Notificaciones Push (Estado Real)
    'notif.enabledTitle': 'Notificaciones activadas',
    'notif.enabledMessage': 'Notificaciones activadas: recibirás alertas de nivel bajo y fugas',
    'notif.disabledTitle': 'Notificaciones desactivadas',
    'notif.disabledMessage': 'Notificaciones desactivadas: alertas silenciadas',
    'notif.nativeTestBody': 'Alertas de nivel bajo de cisterna y detección de fugas activadas.',
    'notif.lowLevelTitle': 'Alerta de Nivel Bajo',
    'notif.lowLevelMessage': 'Cisterna al {percent}% de capacidad. Considera solicitar un servicio de agua potable.',
    'notif.screen.today': 'Hoy',
    'notif.screen.count': '{count} avisos',
    'notif.screen.mutedBanner': 'Notificaciones silenciadas. Actívalas en Mi Perfil para recibir alertas en tiempo real.',
    'notif.screen.deleteTooltip': 'Eliminar aviso',
    'notif.mock.reminderTitle': 'Recordatorio',
    'notif.mock.reminderMsg': 'Telemetría {system}: Cisterna al {percent}% de capacidad.',
    'notif.mock.messageTitle': 'Tienes un nuevo mensaje',
    'notif.mock.messageMsg': '“Revisé la presión de tu bomba y está calibrada a 3.2 bar en modo automático.”',
    'notif.mock.orderTitle': 'Servicio confirmado',
    'notif.mock.orderMsg': 'Solicitud de Limpieza Anual de Cisterna agendada con éxito para este sábado.',
    'notif.mock.offerTitle': 'Promoción de temporada',
    'notif.mock.offerMsg': '40% de ahorro en mantenimiento preventivo de bombas y sensores antes del 23 de Nov.',
    'notif.time.now': 'Ahora',

    // Panel Inicio
    'home.subtitle': 'Monitoreo predictivo y control de agua en tiempo real',
    'home.switchSystem': 'Cambiar Sistema',
    'home.cistern': 'Cisterna',
    'home.turnOffPump': 'Apagar Bomba',
    'home.turnOnPump': 'Encender Bomba',
    'home.active': 'Activa',
    'home.idle': 'Reposo',
    'home.pump12vIdle': 'Bomba 12V · Reposo',
    'home.esp32.title': 'Conexión Hardware ESP32',
    'home.esp32.onlineReal': 'En línea · Bomba 12V real',
    'home.esp32.onlineSim': 'En línea · Relay real + sensores simulados',
    'home.esp32.reconnecting': 'Reconectando con el ESP32...',
    'home.esp32.localMode': 'Modo local · Ingresa la IP del ESP32',
    'home.esp32.connected': 'Conectado',
    'home.esp32.offline': 'Sin enlace',
    'home.esp32.placeholder': 'Ej. 192.168.1.50 o hydrohome.local',
    'home.esp32.connecting': 'Conectando...',
    'home.esp32.disconnect': 'Desconectar',
    'home.esp32.connect': 'Conectar ESP32',
    'home.esp32.pulse': 'Pulso 3s',
    'home.modules.title': 'Módulos de Gestión',
    'home.modules.incidents': 'Incidencias',
    'home.modules.leaks': 'Fugas',
    'home.modules.testing': 'Probando...',
    'home.modules.waterServices': 'Servicios de Agua Potable',
    'home.leak.title': 'Diagnóstico de Fugas',
    'home.leak.checking': 'Analizando variaciones de presión y estanqueidad en tuberías...',
    'home.leak.okTitle': '✅ Sistema Hermético',
    'home.leak.okMsg': 'No se detectaron fugas en la red de distribución.',

    // Animaciones Inicio
    'cistern.optimal': 'Nivel Óptimo',
    'cistern.normal': 'Nivel Normal',
    'cistern.medium': 'Nivel Medio',
    'cistern.critical': 'Nivel Crítico',
    'cistern.of': 'de',
    'cistern.simulate': 'Simular nivel:',
    'cistern.fill': 'Llenar',
    'cistern.drain': 'Vaciar',
    'flow.title': 'Flujo de Tubería Principal',
    'flow.activePressure': 'Circulación activa · {pressure} bar',
    'flow.activeNoSensor': 'Bomba 12V activa · Sensor pendiente',
    'flow.paused': 'Flujo en pausa',
    'flow.pause': 'Pausar',
    'flow.resume': 'Reanudar',
    'flow.noSensor': 'Flujo: Sin sensor',
    'flow.pressureLabel': 'Presión:',
    'flow.pressureNoSensor': 'Sin sensor',

    // Historial de Consumo
    'consumption.periodTitle': 'Periodo de consulta',
    'consumption.periodSubtitle': 'Elige visualizar por Día, Semana o Mes',
    'consumption.day': 'DÍA',
    'consumption.week': 'SEMANA',
    'consumption.month': 'MES',
    'consumption.chartDay': 'GRÁFICA POR DÍA',
    'consumption.chartWeek': 'GRÁFICA POR SEMANA',
    'consumption.chartMonth': 'GRÁFICA POR MES',
    'consumption.badgeDay': 'POR DÍA',
    'consumption.badgeWeek': 'POR SEMANA',
    'consumption.badgeMonth': 'POR MES',

    // Mis Sistemas
    'systems.title': 'Sistemas y Viviendas',
    'systems.homeSingular': 'vivienda',
    'systems.homePlural': 'viviendas',
    'systems.activeHome': 'Vivienda Activa',
    'systems.linked': 'Enlazada',
    'systems.cistern': 'Cisterna',
    'systems.pressure': 'Presión',
    'systems.valve': 'Válvula',
    'systems.valveOpen': 'Abierta',
    'systems.valveClosed': 'Cerrada',
    'systems.monitoringNow': 'Monitoreando Ahora',
    'systems.selectHome': 'Seleccionar Vivienda',
    'systems.unlinkTooltip': 'Desvincular vivienda',
    'systems.iotTitle': 'Gestión de Dispositivos IoT',
    'systems.quickPair': 'Enlace Rápido IoT',
    'systems.linkNewHome': 'Enlazar Nueva Vivienda',
    'systems.linkDesc': 'Configura un nuevo módulo ESP32 para monitoreo en tiempo real',
    'systems.modalTitle': 'Nuevo Sistema',
    'systems.modalHeading': 'Agrega un Nuevo Sistema',
    'systems.modalAdd': 'Agregar',
    'systems.modalExit': 'Salir',

    // Servicios de Agua Potable
    'services.discounts': 'Descuentos',
    'services.codePrefix': 'Código:',
    'services.codeCopied': '¡Código copiado!',
    'services.prevCoupon': 'Ver cupón anterior',
    'services.nextCoupon': 'Ver siguiente cupón',
    'services.providersTitle': 'Servicios de Agua Potable',
    'services.prevProvider': 'Proveedor anterior',
    'services.nextProvider': 'Siguiente proveedor',
    'services.selected': 'SELECCIONADO',
    'services.activeProvider': 'Servicio activo: {name}',
    'services.rates': 'Tarifas',
    'services.request': 'Solicitar',
    'services.rate.pequena': 'Pequeña',
    'services.rate.mediana': 'Mediana',
    'services.rate.grande': 'Grande',
    'services.badge.FAST': 'RÁPIDO',
    'services.badge.OFICIAL': 'OFICIAL',
    'services.badge.VERIFICADO': 'VERIFICADO',
    'services.coupon.home40': 'Al solicitar 2 servicios de agua potable',
    'services.coupon.new50': 'Nuevos Usuarios',
    'services.coupon.cisterna25': 'En recarga de cisterna de 10,000 LTS',
    'services.coupon.hydro150': 'Bonificación en servicio programado',
    'services.coupon.hogar30': 'Paquete mensual de suministro residencial',
    'services.coupon.home40Discount': '40% DESC.',
    'services.coupon.new50Discount': '10% DESC.',
    'services.coupon.cisterna25Discount': '25% DESC.',
    'services.coupon.hydro150Discount': '$150 MXN',
    'services.coupon.hogar30Discount': '30% DESC.',

    // Incidencias
    'incidents.title': 'Averías en Tuberías',
    'incidents.subtitle': 'Monitoreo de fallas estructurales, caídas de presión y reparaciones en la red hidráulica.',
    'incidents.report': 'Reportar',
    'incidents.all': 'Todos',
    'incidents.active': 'Activos',
    'incidents.repaired': 'Reparados',
    'incidents.emptyTitle': 'Sin incidencias registradas para este filtro',
    'incidents.emptySubtitle': 'La red hidráulica seleccionada no presenta averías en esta categoría.',
    'incidents.statusReview': 'EN REVISIÓN',
    'incidents.statusRepaired': 'REPARADO',
    'incidents.diagnosis': 'Diagnóstico:',
    'incidents.status': 'Estado:',
    'incidents.modalTitle': 'Reportar Avería en Tubería',
    'incidents.damageType': 'Tipo de Avería',
    'incidents.targetSystem': 'Vivienda / Sistema',
    'incidents.techDesc': 'Descripción Técnica',
    'incidents.techDescPlaceholder': 'Describe la ubicación, caída de presión o fuga detectada...',
    'incidents.priority': 'Prioridad',
    'incidents.priorityHigh': 'Alta (Fuga activa / caída de presión)',
    'incidents.priorityMedium': 'Media (Revisión programada)',
    'incidents.submit': 'Registrar Incidencia',

    // Editar Perfil
    'editProfile.customizeAvatar': 'Personalizar Avatar 3D',
    'editProfile.fullName': 'Nombre completo',
    'editProfile.email': 'Correo electrónico',
    'editProfile.phone': 'Teléfono',
    'editProfile.address': 'Dirección actual',
    'editProfile.zipCode': 'Código postal',
    'editProfile.state': 'Estado',
    'editProfile.password': 'Contraseña',
    'editProfile.changePassword': 'Cambiar contraseña',
    'editProfile.saveChanges': 'Guardar cambios',
    'editProfile.savingChanges': 'Guardando cambios...',
    'editProfile.savedTitle': 'Perfil Guardado',
    'editProfile.savedMsg': 'Tus datos de cuenta y titular han sido actualizados con éxito.',

    // Diálogo Cerrar Sesión
    'logout.title': '¿Cerrar Sesión de tu Hogar?',
    'logout.descPrefix': 'Se cerrará la sesión de',
    'logout.descSuffix': 'en este dispositivo. Tus viviendas seguirán protegidas y monitoreadas automáticamente.',
    'logout.accountFallback': 'tu cuenta',
    'logout.badge': 'Telemetría y protección anti-fugas activas 24/7',
    'logout.cancel': 'Cancelar',
    'logout.confirm': 'Cerrar Sesión',
  },

  en: {
    // Navigation & Header
    'nav.home': 'Home',
    'nav.consumption': 'Usage',
    'nav.systems': 'Systems',
    'nav.profile': 'Profile',
    'header.notifications': 'Notifications',
    'header.chat': 'Smart Support',
    'header.services': 'Potable Water Services',
    'header.editProfile': 'Edit Profile',
    'header.changePassword': 'Change Password',
    'header.addSystem': 'Add New System',
    'header.incidents': 'Incident Log',
    'header.consumption': 'Consumption History',
    'header.systems': 'My Systems',
    'header.profile': 'My Profile',
    'header.back': 'Back',
    'header.viewProfile': 'View Profile',
    'header.notificationsActive': 'Notifications enabled',
    'header.notificationsMuted': 'Notifications muted',
    'app.fullscreen': 'Fullscreen',
    'app.simulator': 'Simulator Mode',

    // My Profile
    'profile.edit': 'Edit',
    'profile.section.general': 'GENERAL',
    'profile.avatar.title': 'Hydro Home Avatar',
    'profile.avatar.subtitle': 'Choose your profile character',
    'profile.export.title': 'Download Logbook (.pdf)',
    'profile.export.subtitle': 'Executive report with charts and telemetry',
    'profile.export.toastTitle': 'Export Successful',
    'profile.export.toastMessage': 'Logbook downloaded in PDF (.pdf) format.',
    'profile.language.title': 'Language',
    'profile.language.current': 'English',
    'profile.language.es': 'Español (México)',
    'profile.language.en': 'English',
    'profile.language.updatedTitle': 'Language updated',
    'profile.language.updatedMessage': 'Language updated to English',
    'profile.section.notifications': 'NOTIFICATIONS',
    'profile.push.title': 'Push Notifications',
    'profile.push.subtitle': 'Water level, leak alerts & daily summary',
    'profile.darkMode.title': 'Dark Mode',
    'profile.darkMode.subtitle': 'App visual appearance',
    'profile.section.more': 'MORE OPTIONS',
    'profile.logout.title': 'Log Out',
    'profile.logout.subtitle': 'Sign out on this device',

    // Real Push Notifications
    'notif.enabledTitle': 'Notifications enabled',
    'notif.enabledMessage': 'Notifications enabled: you will receive low-level and leak alerts',
    'notif.disabledTitle': 'Notifications disabled',
    'notif.disabledMessage': 'Notifications disabled: alerts muted',
    'notif.nativeTestBody': 'Low cistern level and leak detection alerts are now active.',
    'notif.lowLevelTitle': 'Low Water Level Alert',
    'notif.lowLevelMessage': 'Cistern at {percent}% capacity. Consider requesting a water delivery.',
    'notif.screen.today': 'Today',
    'notif.screen.count': '{count} alerts',
    'notif.screen.mutedBanner': 'Notifications are muted. Enable them in My Profile to receive real-time alerts.',
    'notif.screen.deleteTooltip': 'Delete alert',
    'notif.mock.reminderTitle': 'Reminder',
    'notif.mock.reminderMsg': '{system} telemetry: Cistern at {percent}% capacity.',
    'notif.mock.messageTitle': 'You have a new message',
    'notif.mock.messageMsg': '“I checked your pump pressure and it is calibrated to 3.2 bar in auto mode.”',
    'notif.mock.orderTitle': 'Service confirmed',
    'notif.mock.orderMsg': 'Annual Cistern Cleaning request successfully scheduled for this Saturday.',
    'notif.mock.offerTitle': 'Seasonal offer',
    'notif.mock.offerMsg': 'Save 40% on preventive pump and sensor maintenance before Nov 23.',
    'notif.time.now': 'Just now',

    // Home Dashboard
    'home.subtitle': 'Real-time predictive water monitoring & control',
    'home.switchSystem': 'Switch System',
    'home.cistern': 'Cistern',
    'home.turnOffPump': 'Turn Off Pump',
    'home.turnOnPump': 'Turn On Pump',
    'home.active': 'Active',
    'home.idle': 'Idle',
    'home.pump12vIdle': '12V Pump · Idle',
    'home.esp32.title': 'ESP32 Hardware Connection',
    'home.esp32.onlineReal': 'Online · Real 12V pump',
    'home.esp32.onlineSim': 'Online · Real relay + simulated sensors',
    'home.esp32.reconnecting': 'Reconnecting to ESP32...',
    'home.esp32.localMode': 'Local mode · Enter ESP32 IP',
    'home.esp32.connected': 'Connected',
    'home.esp32.offline': 'Offline',
    'home.esp32.placeholder': 'e.g. 192.168.1.50 or hydrohome.local',
    'home.esp32.connecting': 'Connecting...',
    'home.esp32.disconnect': 'Disconnect',
    'home.esp32.connect': 'Connect ESP32',
    'home.esp32.pulse': '3s Pulse',
    'home.modules.title': 'Management Modules',
    'home.modules.incidents': 'Incidents',
    'home.modules.leaks': 'Leaks',
    'home.modules.testing': 'Testing...',
    'home.modules.waterServices': 'Potable Water Services',
    'home.leak.title': 'Leak Diagnostics',
    'home.leak.checking': 'Analyzing pressure variations and pipeline tightness...',
    'home.leak.okTitle': '✅ Tight System',
    'home.leak.okMsg': 'No leaks detected in the distribution network.',

    // Home Animations
    'cistern.optimal': 'Optimal Level',
    'cistern.normal': 'Normal Level',
    'cistern.medium': 'Medium Level',
    'cistern.critical': 'Critical Level',
    'cistern.of': 'of',
    'cistern.simulate': 'Simulate level:',
    'cistern.fill': 'Fill',
    'cistern.drain': 'Drain',
    'flow.title': 'Main Pipeline Flow',
    'flow.activePressure': 'Active flow · {pressure} bar',
    'flow.activeNoSensor': '12V pump active · Sensor pending',
    'flow.paused': 'Flow paused',
    'flow.pause': 'Pause',
    'flow.resume': 'Resume',
    'flow.noSensor': 'Flow: No sensor',
    'flow.pressureLabel': 'Pressure:',
    'flow.pressureNoSensor': 'No sensor',

    // Consumption History
    'consumption.periodTitle': 'Query Period',
    'consumption.periodSubtitle': 'Choose to view by Day, Week, or Month',
    'consumption.day': 'DAY',
    'consumption.week': 'WEEK',
    'consumption.month': 'MONTH',
    'consumption.chartDay': 'DAILY CHART',
    'consumption.chartWeek': 'WEEKLY CHART',
    'consumption.chartMonth': 'MONTHLY CHART',
    'consumption.badgeDay': 'DAILY',
    'consumption.badgeWeek': 'WEEKLY',
    'consumption.badgeMonth': 'MONTHLY',

    // My Systems
    'systems.title': 'Systems & Homes',
    'systems.homeSingular': 'home',
    'systems.homePlural': 'homes',
    'systems.activeHome': 'Active Home',
    'systems.linked': 'Linked',
    'systems.cistern': 'Cistern',
    'systems.pressure': 'Pressure',
    'systems.valve': 'Valve',
    'systems.valveOpen': 'Open',
    'systems.valveClosed': 'Closed',
    'systems.monitoringNow': 'Monitoring Now',
    'systems.selectHome': 'Select Home',
    'systems.unlinkTooltip': 'Unlink home',
    'systems.iotTitle': 'IoT Device Management',
    'systems.quickPair': 'Quick IoT Pairing',
    'systems.linkNewHome': 'Link New Home',
    'systems.linkDesc': 'Configure a new ESP32 module for real-time monitoring',
    'systems.modalTitle': 'New System',
    'systems.modalHeading': 'Add a New System',
    'systems.modalAdd': 'Add',
    'systems.modalExit': 'Close',

    // Potable Water Services
    'services.discounts': 'Discounts',
    'services.codePrefix': 'Code:',
    'services.codeCopied': 'Code copied!',
    'services.prevCoupon': 'Previous coupon',
    'services.nextCoupon': 'Next coupon',
    'services.providersTitle': 'Potable Water Services',
    'services.prevProvider': 'Previous provider',
    'services.nextProvider': 'Next provider',
    'services.selected': 'SELECTED',
    'services.activeProvider': 'Active provider: {name}',
    'services.rates': 'Rates',
    'services.request': 'Request',
    'services.rate.pequena': 'Small',
    'services.rate.mediana': 'Medium',
    'services.rate.grande': 'Large',
    'services.badge.FAST': 'FAST',
    'services.badge.OFICIAL': 'OFFICIAL',
    'services.badge.VERIFICADO': 'VERIFIED',
    'services.coupon.home40': 'When ordering 2 potable water deliveries',
    'services.coupon.new50': 'New Users',
    'services.coupon.cisterna25': 'On 10,000 LTS cistern refills',
    'services.coupon.hydro150': 'Bonus on scheduled water service',
    'services.coupon.hogar30': 'Monthly residential supply package',
    'services.coupon.home40Discount': '40% OFF',
    'services.coupon.new50Discount': '10% OFF',
    'services.coupon.cisterna25Discount': '25% OFF',
    'services.coupon.hydro150Discount': '$150 MXN',
    'services.coupon.hogar30Discount': '30% OFF',

    // Incidents
    'incidents.title': 'Pipe Incidents',
    'incidents.subtitle': 'Monitoring of structural failures, pressure drops, and hydraulic network repairs.',
    'incidents.report': 'Report',
    'incidents.all': 'All',
    'incidents.active': 'Active',
    'incidents.repaired': 'Repaired',
    'incidents.emptyTitle': 'No incidents recorded for this filter',
    'incidents.emptySubtitle': 'The selected hydraulic network has no issues in this category.',
    'incidents.statusReview': 'IN REVIEW',
    'incidents.statusRepaired': 'REPAIRED',
    'incidents.diagnosis': 'Diagnosis:',
    'incidents.status': 'Status:',
    'incidents.modalTitle': 'Report Pipe Failure',
    'incidents.damageType': 'Failure Type',
    'incidents.targetSystem': 'Home / System',
    'incidents.techDesc': 'Technical Description',
    'incidents.techDescPlaceholder': 'Describe the location, pressure drop, or detected leak...',
    'incidents.priority': 'Priority',
    'incidents.priorityHigh': 'High (Active leak / pressure drop)',
    'incidents.priorityMedium': 'Medium (Scheduled inspection)',
    'incidents.submit': 'Submit Incident',

    // Edit Profile
    'editProfile.customizeAvatar': 'Customize 3D Avatar',
    'editProfile.fullName': 'Full Name',
    'editProfile.email': 'Email Address',
    'editProfile.phone': 'Phone Number',
    'editProfile.address': 'Current Address',
    'editProfile.zipCode': 'Zip Code',
    'editProfile.state': 'State',
    'editProfile.password': 'Password',
    'editProfile.changePassword': 'Change Password',
    'editProfile.saveChanges': 'Save Changes',
    'editProfile.savingChanges': 'Saving Changes...',
    'editProfile.savedTitle': 'Profile Saved',
    'editProfile.savedMsg': 'Your account details have been successfully updated.',

    // Logout Dialog
    'logout.title': 'Log Out of Your Home?',
    'logout.descPrefix': 'You will sign out of',
    'logout.descSuffix': 'on this device. Your homes will remain automatically protected and monitored.',
    'logout.accountFallback': 'your account',
    'logout.badge': '24/7 active telemetry and anti-leak protection',
    'logout.cancel': 'Cancel',
    'logout.confirm': 'Log Out',
  },
};

const LanguageContext = createContext(null);

const getInitialLanguage = () => {
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved && SUPPORTED_LANGUAGES.includes(saved)) {
      return saved;
    }
  } catch {
    // Ignorar error de acceso a localStorage
  }
  return 'es-MX';
};

export const LanguageProvider = ({ children }) => {
  const [lang, setLangState] = useState(getInitialLanguage);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch {
      // Ignorar error de almacenamiento
    }
  }, [lang]);

  const setLanguage = useCallback((nextLang) => {
    if (!SUPPORTED_LANGUAGES.includes(nextLang)) return;
    setLangState(nextLang);
  }, []);

  const t = useCallback(
    (key, params) => {
      const dict = TRANSLATIONS[lang] || TRANSLATIONS['es-MX'];
      let text = dict[key] ?? TRANSLATIONS['es-MX'][key] ?? key;

      if (params && typeof text === 'string') {
        Object.entries(params).forEach(([k, v]) => {
          text = text.replaceAll(`{${k}}`, String(v));
        });
      }

      return text;
    },
    [lang]
  );

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLanguage,
        isSpanish: lang === 'es-MX',
        isEnglish: lang === 'en',
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage debe ser usado dentro de un LanguageProvider');
  }
  return context;
};

export default LanguageContext;
