import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

export const HYDROHOME_CHANNEL_ID = 'hydrohome_alertas';

let canalInicializado = false;
let ultimoEnvio = { clave: '', timestamp: 0 };

const esPlataformaNativa = () => {
  try {
    return Boolean(Capacitor?.isNativePlatform?.());
  } catch {
    return false;
  }
};

const generarIdNotificacion = () => {
  const base = Date.now() % 2000000000;
  const jitter = Math.floor(Math.random() * 999);
  return Math.max(1, Math.floor((base + jitter) % 2147483647));
};

const formatearTituloHydroHome = (titulo) => {
  const limpio = String(titulo || 'Alerta del sistema').trim();
  if (/^hydro\s*home\b/i.test(limpio)) {
    return limpio;
  }
  return `HYDROHOME · ${limpio}`;
};

/**
 * Crea el canal de notificaciones de alta prioridad (Heads-up) en Android 8+
 */
export const crearCanalHydroHome = async () => {
  if (!esPlataformaNativa() || canalInicializado) return true;

  try {
    if (Capacitor.getPlatform() === 'android') {
      await LocalNotifications.createChannel({
        id: HYDROHOME_CHANNEL_ID,
        name: 'Alertas HYDROHOME',
        description:
          'Notificaciones de nivel de cisterna, presión, fugas y estado del ESP32',
        importance: 5,
        visibility: 1,
        vibration: true,
        lights: true,
        lightColor: '#0284C7',
      });
    }
    canalInicializado = true;
    return true;
  } catch {
    return false;
  }
};

/**
 * Solicita permisos nativos de notificación en Android 13+ (POST_NOTIFICATIONS) o navegador web
 */
export const solicitarPermisoNotificacionesNativas = async () => {
  if (esPlataformaNativa()) {
    try {
      await crearCanalHydroHome();
      const actual = await LocalNotifications.checkPermissions();
      if (actual?.display === 'granted') {
        return true;
      }
      const solicitado = await LocalNotifications.requestPermissions();
      return solicitado?.display === 'granted';
    } catch {
      return false;
    }
  }

  // Respaldo seguro en navegador web
  if (typeof window !== 'undefined' && 'Notification' in window) {
    try {
      let permission = Notification.permission;
      if (permission === 'default') {
        permission = await Notification.requestPermission();
      }
      return permission === 'granted';
    } catch {
      return false;
    }
  }

  return false;
};

/**
 * Envía una notificación nativa real al teléfono (barra de estado, bandeja y pantalla de bloqueo)
 */
export const enviarNotificacionTelefono = async ({
  titulo,
  mensaje,
  extra = {},
  id,
} = {}) => {
  const tituloFinal = formatearTituloHydroHome(titulo);
  const cuerpoFinal = String(mensaje || '').trim();
  if (!cuerpoFinal && !tituloFinal) return false;

  // Deduplicación breve (1.5s) para evitar notificaciones duplicadas si un evento dispara toast + registro
  const clave = `${tituloFinal}::${cuerpoFinal}`;
  const ahora = Date.now();
  if (ultimoEnvio.clave === clave && ahora - ultimoEnvio.timestamp < 1500) {
    return true;
  }
  ultimoEnvio = { clave, timestamp: ahora };

  // 1. Entorno nativo Android / iOS (Capacitor APK)
  if (esPlataformaNativa()) {
    try {
      await crearCanalHydroHome();
      const estado = await LocalNotifications.checkPermissions();
      let permitido = estado?.display === 'granted';

      if (!permitido && estado?.display !== 'denied') {
        const res = await LocalNotifications.requestPermissions();
        permitido = res?.display === 'granted';
      }

      if (!permitido) return false;

      await LocalNotifications.schedule({
        notifications: [
          {
            id: typeof id === 'number' && id > 0 ? id : generarIdNotificacion(),
            title: tituloFinal,
            body: cuerpoFinal,
            channelId: HYDROHOME_CHANNEL_ID,
            smallIcon: 'ic_stat_hydrohome',
            largeIcon: 'logo_hydrohome_notif',
            iconColor: '#0284C7',
            foreground: true,
            autoCancel: true,
            extra,
          },
        ],
      });

      return true;
    } catch {
      return false;
    }
  }

  // 2. Entorno navegador web (respaldo seguro sin lanzar errores)
  if (typeof window !== 'undefined' && 'Notification' in window) {
    if (Notification.permission !== 'granted') return false;
    try {
      new Notification(tituloFinal, {
        body: cuerpoFinal,
        icon: '/assets/images/app-icon-192.png',
      });
      return true;
    } catch {
      return false;
    }
  }

  return false;
};

export default {
  HYDROHOME_CHANNEL_ID,
  crearCanalHydroHome,
  solicitarPermisoNotificacionesNativas,
  enviarNotificacionTelefono,
};
