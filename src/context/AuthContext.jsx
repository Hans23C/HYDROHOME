import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  getSavedEsp32Host,
  saveEsp32Host,
  getSavedEsp32Enabled,
  saveEsp32Enabled,
  fetchEsp32Status,
  setEsp32Pump,
  testEsp32PumpPulse,
  triggerEsp32Welcome,
} from '../services/esp32Service';
import {
  crearCanalHydroHome,
  solicitarPermisoNotificacionesNativas,
  enviarNotificacionTelefono,
} from '../utils/notificacionesNativas';

export const HYDROHOME_SESSION_KEY = 'hydrohome_session';
export const SESSION_DURATION_MS = 2 * 60 * 1000; // 120,000 ms (2 minutos exactos)

const getUserSystemsStorageKey = (email) =>
  `hydrohome_sistemas_${String(email || '').trim().toLowerCase()}`;

const savePersistedUserSystems = (email, systems) => {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !Array.isArray(systems)) return;
  try {
    localStorage.setItem(getUserSystemsStorageKey(cleanEmail), JSON.stringify(systems));
  } catch {
    // Ignorar error de almacenamiento
  }
};

const readPersistedUserSystems = (account) => {
  const cleanEmail = String(account?.email || '').trim().toLowerCase();
  if (!cleanEmail) return [];

  try {
    const raw = localStorage.getItem(getUserSystemsStorageKey(cleanEmail));
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // Ignorar error de lectura
  }

  if (Array.isArray(account?.systems)) {
    return account.systems;
  }

  if (account?.role === 'admin' || cleanEmail === 'admin@hydrohome.io') {
    return INITIAL_ADMIN_SYSTEMS;
  }
  if (account?.role === 'usuario_prueba' || cleanEmail === 'prueba@hydrohome.io') {
    return INITIAL_DEMO_SYSTEMS;
  }

  return [];
};

const RESIDUAL_SESSION_KEYS = [
  HYDROHOME_SESSION_KEY,
  'session_token',
  'user_email',
  'user_name',
  'hydro_session_user',
  'hydro_app_stage',
  'hydro_active_tab',
];

export const limpiarClavesSesion = () => {
  try {
    RESIDUAL_SESSION_KEYS.forEach((key) => {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    });
  } catch {
    // Ignorar error de acceso a almacenamiento
  }
};

export const leerSesionVigente = () => {
  try {
    const raw = localStorage.getItem(HYDROHOME_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      typeof parsed.usuario !== 'string' ||
      !parsed.usuario.trim() ||
      typeof parsed.loginAt !== 'number' ||
      typeof parsed.expiresAt !== 'number' ||
      !Number.isFinite(parsed.loginAt) ||
      !Number.isFinite(parsed.expiresAt) ||
      parsed.expiresAt <= parsed.loginAt
    ) {
      return null;
    }
    if (Date.now() >= parsed.expiresAt) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
};

export const guardarSesionConExpiracion = (usuario) => {
  const loginAt = Date.now();
  const expiresAt = loginAt + SESSION_DURATION_MS;
  const sessionData = {
    usuario,
    loginAt,
    expiresAt,
  };
  try {
    localStorage.setItem(HYDROHOME_SESSION_KEY, JSON.stringify(sessionData));
  } catch {
    // Ignorar error de almacenamiento
  }
  return sessionData;
};

const EMPTY_ESP32_DATA = {
  mode: 'local',
  pumpActive: false,
  pressure: null,
  flowRate: null,
  level: null,
  pumpUptimeSec: 0,
  wifiRssi: null,
  lcdEnabled: false,
  deviceId: null,
  ip: null,
};

const AuthContext = createContext();

export const DICEBEAR_COLLECTIONS = {
  'pixelbot': {
    name: 'Pixel Bot (Animado)',
    url: 'https://api.dicebear.com/10.x/pixelbot/svg',
    description: 'Robots pixelados cibernéticos con animación flotante',
    seeds: ['PixelHero', 'CyberAqua', 'HydroDroid', 'ByteValve', 'RoboFlow', 'PixelTech'],
    isAnimated: true,
  },
  'initial-face': {
    name: 'Initial Face (Animado)',
    url: 'https://api.dicebear.com/10.x/initial-face/svg',
    description: 'Rostros geométricos expresivos y modernos en movimiento',
    seeds: ['FaceGlow', 'AquaFace', 'HydroEcho', 'SmartSense', 'SafeFace', 'PureWater'],
    isAnimated: true,
  },
  'voxel-bot': {
    name: 'Voxel Bot',
    url: 'https://api.dicebear.com/10.x/voxel-bot/svg',
    description: 'Robots en 3D volumétrico de alta tecnología',
    seeds: ['HydroHome', 'AquaBot', 'SmartHome', 'EcoWater', 'WaterSafe', 'HomeValve'],
  },
  'clay': {
    name: 'Clay 3D',
    url: 'https://api.dicebear.com/10.x/clay/svg',
    description: 'Personajes amigables moldeados en arcilla 3D',
    seeds: ['CarlosHome', 'AnaWater', 'HomeOwner', 'FamilyEco', 'LucasWater', 'ValleCasa'],
  },
  'gaze': {
    name: 'Gaze',
    url: 'https://api.dicebear.com/10.x/gaze/svg',
    description: 'Miradas abstractas y arte vectorial contemporáneo',
    seeds: ['OceanGaze', 'AquaEye', 'DeepWater', 'FlowVision', 'GazeMaster', 'TelemetryEye'],
  },
  'constellation': {
    name: 'Constellation',
    url: 'https://api.dicebear.com/10.x/constellation/svg',
    description: 'Constelaciones geométricas y mapas estelares',
    seeds: ['Aquarius', 'Hydra', 'Pegasus', 'Cygnus', 'Orion', 'Centaurus'],
  },
};

export const getDicebearAvatarUrl = (style = 'clay', seed = 'HydroHome') => {
  const collection = DICEBEAR_COLLECTIONS[style] || DICEBEAR_COLLECTIONS['clay'];
  return `${collection.url}?seed=${encodeURIComponent(seed || 'HydroHome')}&radius=50`;
};

// Sistemas de demostración iniciales para usuarios residenciales
export const INITIAL_DEMO_SYSTEMS = [
  {
    id: 'sys-01',
    name: 'Casa Principal',
    address: 'Av. Jacarandas #124, Jardines del Valle',
    capacity: 5000, // Litros
    level: 0.68, // 68%
    pumpActive: true,
    pumpMode: 'auto', // 'auto' | 'manual' | 'off'
    pressure: 3.2, // bar
    flowRate: 14.5, // L/min
    valveOpen: true, // Válvula general (Modo Vacaciones)
    dailyConsumption: 248, // Litros hoy
    leakDetected: false,
    deviceId: 'ESP32-HYDRO-8492',
    status: 'online',
    isPrimary: true,
  },
  {
    id: 'sys-02',
    name: 'Casa de Campo / Vacacional',
    address: 'Paseo del Lago #8, Valle de Bravo',
    capacity: 10000, // Litros
    level: 0.85, // 85%
    pumpActive: false,
    pumpMode: 'auto',
    pressure: 2.8,
    flowRate: 0.0,
    valveOpen: false, // Válvula cerrada (Modo Vacaciones activo)
    dailyConsumption: 42,
    leakDetected: false,
    deviceId: 'ESP32-HYDRO-9120',
    status: 'online',
    isPrimary: false,
  },
];

// Sistemas iniciales para la cuenta de Administrador
export const INITIAL_ADMIN_SYSTEMS = [
  {
    id: 'sys-admin-01',
    name: 'Residencia Central Admin',
    address: 'Blvd. Bosques de las Lomas #402, Torre A',
    capacity: 10000,
    level: 0.82,
    pumpActive: true,
    pumpMode: 'auto',
    pressure: 3.6,
    flowRate: 18.2,
    valveOpen: true,
    dailyConsumption: 310,
    leakDetected: false,
    deviceId: 'ESP32-MASTER-0001',
    status: 'online',
    isPrimary: true,
  },
  ...INITIAL_DEMO_SYSTEMS,
];

// Cuentas preconfiguradas: Cuenta de Prueba y Cuenta de Administrador
export const DEFAULT_PRECONFIGURED_ACCOUNTS = [
  {
    id: 'user-prueba-1',
    firstName: 'Familia',
    lastName: 'Vásquez (Cuenta de Prueba)',
    email: 'prueba@hydrohome.io',
    password: 'Prueba#2024',
    role: 'usuario_prueba',
    roleLabel: 'Titular Residencial · Cuenta de Prueba',
    avatarStyle: 'clay',
    avatarSeed: 'CarlosHome',
    systems: INITIAL_DEMO_SYSTEMS,
    activeSystemId: 'sys-01',
  },
  {
    id: 'user-admin-1',
    firstName: 'Admin',
    lastName: 'HydroHome',
    email: 'admin@hydrohome.io',
    password: 'Admin#2024',
    role: 'admin',
    roleLabel: 'Administrador del Sistema Hydro Home',
    avatarStyle: 'voxel-bot',
    avatarSeed: 'HydroHome',
    systems: INITIAL_ADMIN_SYSTEMS,
    activeSystemId: 'sys-admin-01',
  },
];

export const AuthProvider = ({ children }) => {
  // 1. Usuarios registrados en localStorage (garantizando siempre Cuenta de Prueba y Admin)
  const [registeredAccounts, setRegisteredAccounts] = useState(() => {
    try {
      const stored = localStorage.getItem('hydro_registered_accounts');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Asegurar que las dos cuentas oficiales existan en la lista
          const merged = [...parsed];
          DEFAULT_PRECONFIGURED_ACCOUNTS.forEach((defAcc) => {
            const exists = merged.some(
              (a) => a.email.toLowerCase() === defAcc.email.toLowerCase()
            );
            if (!exists) {
              merged.push(defAcc);
            }
          });
          return merged;
        }
      }
    } catch (e) {
      console.error(e);
    }
    return DEFAULT_PRECONFIGURED_ACCOUNTS;
  });

  // Guardar cuentas actualizadas en localStorage de forma segura
  useEffect(() => {
    try {
      localStorage.setItem('hydro_registered_accounts', JSON.stringify(registeredAccounts));
    } catch {
      // Ignorar si el almacenamiento del dispositivo está lleno o restringido
    }
  }, [registeredAccounts]);

  // 2. Guardián estricto de autenticación: SIEMPRE inicia en false hasta verificar hydrohome_session
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [user, setUser] = useState(null);
  const [sessionExpiresAt, setSessionExpiresAt] = useState(null);
  const [mostrandoAnimacionLogin, setMostrandoAnimacionLogin] = useState(false);

  // 3. Sistemas vinculados a la cuenta actual (inicia vacío hasta restaurar o iniciar sesión)
  const [userSystems, setUserSystems] = useState([]);

  // ID del sistema activo (null cuando no hay sistemas enlazados)
  const [activeSystemId, setActiveSystemId] = useState(null);

  const registeredAccountsRef = useRef(registeredAccounts);
  const isAuthenticatedRef = useRef(isAuthenticated);
  const pendingWelcomeToastRef = useRef(null);

  useEffect(() => {
    registeredAccountsRef.current = registeredAccounts;
  }, [registeredAccounts]);

  useEffect(() => {
    isAuthenticatedRef.current = isAuthenticated;
  }, [isAuthenticated]);

  // Verificación inicial estricta al arrancar la app (nunca entra sin hydrohome_session vigente)
  useEffect(() => {
    let cancelled = false;

    queueMicrotask(() => {
      if (cancelled) return;
      const sesion = leerSesionVigente();
      if (!sesion) {
        limpiarClavesSesion();
        setUser(null);
        setIsAuthenticated(false);
        setSessionExpiresAt(null);
        setSessionChecked(true);
        return;
      }

      const found = registeredAccountsRef.current.find(
        (a) => a.email.toLowerCase() === sesion.usuario.trim().toLowerCase()
      );

      if (!found) {
        limpiarClavesSesion();
        setUser(null);
        setIsAuthenticated(false);
        setSessionExpiresAt(null);
        setSessionChecked(true);
        return;
      }

      const restoredSystems = readPersistedUserSystems(found);
      const restoredActiveSystemId =
        restoredSystems.length > 0
          ? restoredSystems.some((s) => s.id === found.activeSystemId)
            ? found.activeSystemId
            : restoredSystems[0].id
          : null;

      const restoredUser = {
        token: `token_${sesion.loginAt}`,
        id: found.id,
        name: `${found.firstName} ${found.lastName}`.trim(),
        firstName: found.firstName,
        lastName: found.lastName,
        email: found.email,
        role: found.role || 'titular',
        roleLabel: found.roleLabel || 'Titular de Cuenta Residencial',
        avatarStyle: found.avatarStyle || 'clay',
        avatarSeed: found.avatarSeed || found.firstName,
        activeSystemId: restoredActiveSystemId,
      };

      setUser(restoredUser);
      setUserSystems(restoredSystems);
      setActiveSystemId(restoredActiveSystemId);
      setSessionExpiresAt(sesion.expiresAt);
      setIsAuthenticated(true);
      setSessionChecked(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const activeSystem = userSystems.find((s) => s.id === activeSystemId) || userSystems[0] || null;

  // =========================================================================
  // CONEXIÓN HARDWARE ESP32 POR IP LOCAL (COMPARTIDA ENTRE SISTEMAS E INICIO)
  // =========================================================================
  const activeEsp32Host = activeSystem?.esp32Ip ?? getSavedEsp32Host();
  const activeEsp32Enabled =
    typeof activeSystem?.esp32Enabled === 'boolean'
      ? activeSystem.esp32Enabled
      : getSavedEsp32Enabled();

  const [esp32Online, setEsp32Online] = useState(false);
  const [esp32Busy, setEsp32Busy] = useState(false);
  const [esp32Data, setEsp32Data] = useState(EMPTY_ESP32_DATA);

  const applyEsp32Telemetry = useCallback((data) => {
    if (!data) return;
    setEsp32Online(true);
    setEsp32Data((prev) => ({
      mode: data.mode || (data.simulated ? 'simulated' : 'real'),
      pumpActive: typeof data.pumpActive === 'boolean' ? data.pumpActive : prev.pumpActive,
      pressure:
        data.pressure === null
          ? null
          : typeof data.pressure === 'number'
          ? data.pressure
          : prev.pressure,
      flowRate:
        data.flowRate === null
          ? null
          : typeof data.flowRate === 'number'
          ? data.flowRate
          : prev.flowRate,
      level:
        data.level === null
          ? null
          : typeof data.level === 'number'
          ? data.level
          : prev.level,
      pumpUptimeSec: typeof data.pumpUptimeSec === 'number' ? data.pumpUptimeSec : 0,
      wifiRssi: typeof data.wifiRssi === 'number' ? data.wifiRssi : null,
      lcdEnabled: Boolean(data.lcdEnabled),
      deviceId: data.deviceId || prev.deviceId,
      ip: data.ip || prev.ip,
    }));
  }, []);

  // Polling global de estado desde el ESP32 del sistema activo cada 2 segundos
  const canPollEsp32 = Boolean(userSystems.length > 0 && activeEsp32Enabled && activeEsp32Host?.trim());

  useEffect(() => {
    if (!canPollEsp32) {
      return;
    }

    let cancelled = false;
    const syncFromEsp32 = async () => {
      try {
        const data = await fetchEsp32Status(activeEsp32Host);
        if (cancelled) return;
        applyEsp32Telemetry(data);
      } catch {
        if (!cancelled) setEsp32Online(false);
      }
    };

    syncFromEsp32();
    const intervalId = setInterval(syncFromEsp32, 2000);
    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [canPollEsp32, activeEsp32Host, applyEsp32Telemetry]);

  const effectiveEsp32Online = canPollEsp32 ? esp32Online : false;
  const effectiveEsp32Data = canPollEsp32 ? esp32Data : EMPTY_ESP32_DATA;

  // Sincronizar cambios de sistemas con localStorage por usuario (hydrohome_sistemas_<email>) y `registeredAccounts`
  useEffect(() => {
    if (!user?.email || !sessionChecked) return;
    savePersistedUserSystems(user.email, userSystems);
    setRegisteredAccounts((prev) =>
      prev.map((acc) => {
        if (acc.email.toLowerCase() === user.email.toLowerCase()) {
          return {
            ...acc,
            systems: userSystems,
            activeSystemId,
          };
        }
        return acc;
      })
    );
  }, [userSystems, activeSystemId, user, sessionChecked]);

  // 4. Modo Oscuro / Claro
  const [themeMode, setThemeMode] = useState(() => {
    try {
      return localStorage.getItem('hydro_theme_mode') || 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    if (themeMode === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    }
    try {
      localStorage.setItem('hydro_theme_mode', themeMode);
    } catch {
      // Ignorar error de almacenamiento
    }
  }, [themeMode]);

  const toggleTheme = () => {
    setThemeMode((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // 5. Modo de visualización: 'desktop' o 'mobile-frame'
  const [viewMode, setViewMode] = useState(() => {
    try {
      return localStorage.getItem('hydro_view_mode') || 'desktop';
    } catch {
      return 'desktop';
    }
  });

  const toggleViewMode = () => {
    setViewMode((prev) => {
      const next = prev === 'desktop' ? 'mobile-frame' : 'desktop';
      try {
        localStorage.setItem('hydro_view_mode', next);
      } catch {
        // Ignorar error de almacenamiento
      }
      return next;
    });
  };

  const [notificacionesActivas, setNotificacionesActivas] = useState(() => {
    try {
      const stored = localStorage.getItem('hydro_notifications_enabled');
      if (stored !== null) return stored !== 'false';
      const legacy = localStorage.getItem('hydro_sound_alerts');
      return legacy !== 'false';
    } catch {
      return true;
    }
  });

  const [soundAlerts, setSoundAlerts] = useState(() => {
    try {
      const stored = localStorage.getItem('hydro_notifications_enabled');
      if (stored !== null) return stored !== 'false';
      return localStorage.getItem('hydro_sound_alerts') !== 'false';
    } catch {
      return true;
    }
  });

  const [syncInterval, setSyncInterval] = useState(() => {
    try {
      return localStorage.getItem('hydro_sync_interval') || '30 seg';
    } catch {
      return '30 seg';
    }
  });

  // 6. MOTOR DE NOTIFICACIONES RESIDENCIALES DE 12 SEGUNDOS
  const [notifications, setNotifications] = useState(() => {
    try {
      const stored = localStorage.getItem('hydro_home_notifications');
      if (stored) return JSON.parse(stored);
    } catch (e) {
      console.error(e);
    }
    return [
      {
        id: 'notif-1',
        title: 'Cisterna al 68% · Nivel Normal',
        message: 'Reserva suficiente para 36 horas continuas de uso doméstico.',
        category: 'nivel',
        type: 'info',
        time: 'Hace 5 min',
        unseen: true,
        systemName: 'Casa Principal',
      },
      {
        id: 'notif-2',
        title: 'Válvula de Entrada en Servicio',
        message: 'Flujo doméstico estable a 3.2 bar sin fluctuaciones de presión.',
        category: 'bomba',
        type: 'success',
        time: 'Hace 20 min',
        unseen: true,
        systemName: 'Casa Principal',
      },
      {
        id: 'notif-3',
        title: 'Cero Fugas Detectadas',
        message: 'El detector nocturno Smart Leak no registró goteos en grifos o sanitarios.',
        category: 'fuga',
        type: 'success',
        time: 'Hace 1 hora',
        unseen: true,
        systemName: 'Casa Principal',
      },
    ];
  });

  useEffect(() => {
    try {
      localStorage.setItem('hydro_home_notifications', JSON.stringify(notifications));
    } catch {
      // Ignorar error de almacenamiento
    }
  }, [notifications]);

  // Alerta destacada para el banner flotante de 12 segundos
  const [showNotificationBanner, setShowNotificationBanner] = useState(() => notificacionesActivas);

  // Sistema de Toasts estilo Nordhealth
  const [toasts, setToasts] = useState([]);

  // Inicializar canal de notificaciones nativas Android y solicitar permisos tras estabilizar la Activity
  useEffect(() => {
    if (!notificacionesActivas) return;
    let active = true;
    const timer = setTimeout(() => {
      (async () => {
        try {
          await crearCanalHydroHome();
          if (active) {
            await solicitarPermisoNotificacionesNativas();
          }
        } catch {
          // Ignorar en entornos sin soporte nativo
        }
      })();
    }, 1200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [notificacionesActivas]);

  const sendNativeNotification = useCallback((title, body, extra = {}) => {
    enviarNotificacionTelefono({
      titulo: title,
      mensaje: body,
      extra,
    });
  }, []);

  // =========================================================================
  // FUNCIONES DE CONTROL DE USUARIO & AUTENTICACIÓN
  // =========================================================================

  // Crear Cuenta (Registro de nuevo usuario: inicia estrictamente con 0 sistemas vinculados [])
  const registerUser = ({ firstName, lastName, email, password }) => {
    const cleanEmail = email.trim().toLowerCase();
    const existing = registeredAccounts.find((a) => a.email.toLowerCase() === cleanEmail);
    if (existing) {
      throw new Error('Ya existe una cuenta registrada con este correo electrónico.');
    }

    const newAccount = {
      id: `user-${Date.now()}`,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: cleanEmail,
      password,
      role: 'titular',
      roleLabel: 'Titular de Cuenta Residencial',
      avatarStyle: 'clay',
      avatarSeed: firstName.trim(),
      systems: [],
      activeSystemId: null,
    };

    savePersistedUserSystems(cleanEmail, []);
    setRegisteredAccounts((prev) => [...prev, newAccount]);

    limpiarClavesSesion();
    const token = `token_${Date.now()}`;
    const sessionUserObj = {
      token,
      id: newAccount.id,
      name: `${newAccount.firstName} ${newAccount.lastName}`.trim(),
      firstName: newAccount.firstName,
      lastName: newAccount.lastName,
      email: cleanEmail,
      role: newAccount.role,
      roleLabel: newAccount.roleLabel,
      avatarStyle: newAccount.avatarStyle,
      avatarSeed: newAccount.avatarSeed,
      activeSystemId: null,
    };

    pendingWelcomeToastRef.current = {
      title: '¡Cuenta Creada Exitosamente!',
      message: `Bienvenido a Hydro Home, ${firstName.trim()}. Activa tu cuenta enlazando tu equipo o solicitando instalación.`,
      variant: 'success',
      duration: 5000,
    };

    setUser(sessionUserObj);
    setUserSystems([]);
    setActiveSystemId(null);
    setIsAuthenticated(true);
    setMostrandoAnimacionLogin(true);
    setShowNotificationBanner(false);
  };

  // Iniciar Sesión (valida credenciales y dispara la animación post-login)
  const login = (email, password) => {
    const cleanEmail = email.trim().toLowerCase();
    const found = registeredAccounts.find(
      (a) => a.email.toLowerCase() === cleanEmail && a.password === password
    );

    if (!found) {
      throw new Error('Correo o contraseña incorrectos. Verifica tus datos o usa una cuenta de acceso rápido.');
    }

    limpiarClavesSesion();
    const token = `token_${Date.now()}`;
    const nextSystems = readPersistedUserSystems(found);
    const nextActiveSystemId =
      nextSystems.length > 0
        ? nextSystems.some((s) => s.id === found.activeSystemId)
          ? found.activeSystemId
          : nextSystems[0].id
        : null;

    const sessionUserObj = {
      token,
      id: found.id,
      name: `${found.firstName} ${found.lastName}`.trim(),
      firstName: found.firstName,
      lastName: found.lastName,
      email: cleanEmail,
      role: found.role || 'titular',
      roleLabel: found.roleLabel || 'Titular de Cuenta Residencial',
      avatarStyle: found.avatarStyle || 'clay',
      avatarSeed: found.avatarSeed || found.firstName,
      activeSystemId: nextActiveSystemId,
    };

    pendingWelcomeToastRef.current = {
      title: found.role === 'admin' ? 'Sesión de Administrador Activa' : 'Sesión Iniciada',
      message:
        nextSystems.length === 0
          ? `Hola de nuevo, ${found.firstName}. Enlaza tu equipo o solicita instalación para activar HYDROHOME.`
          : `Hola de nuevo, ${found.firstName}. Monitoreando "${nextSystems[0]?.name || 'Casa'}".`,
      variant: 'info',
      duration: 5000,
    };

    setUser(sessionUserObj);
    setUserSystems(nextSystems);
    setActiveSystemId(nextActiveSystemId);
    setIsAuthenticated(true);
    setMostrandoAnimacionLogin(true);

    // REGLA CLAVE: Si hay notificaciones que no fueron atendidas/vistas y hay sistemas enlazados, se muestran por 12s
    const hasUnseenNotifs = notifications.some((n) => n.unseen);
    if (nextSystems.length > 0 && hasUnseenNotifs && notificacionesActivas) {
      setShowNotificationBanner(true);
    } else {
      setShowNotificationBanner(false);
    }
  };

  // Cerrar Sesión manual (elimina por completo hydrohome_session y claves residuales)
  const logout = useCallback(() => {
    limpiarClavesSesion();
    pendingWelcomeToastRef.current = null;
    setUser(null);
    setUserSystems([]);
    setActiveSystemId(null);
    setIsAuthenticated(false);
    setSessionExpiresAt(null);
    setMostrandoAnimacionLogin(false);
  }, []);

  // =========================================================================
  // GESTIÓN MULTISISTEMA (Viviendas múltiples bajo la misma cuenta)
  // =========================================================================

  const syncSessionActiveSystem = (nextSystemId) => {
    setUser((prev) => {
      if (!prev) return prev;
      return { ...prev, activeSystemId: nextSystemId };
    });
  };

  const switchSystem = (systemId) => {
    const target = userSystems.find((s) => s.id === systemId);
    if (target) {
      setActiveSystemId(systemId);
      syncSessionActiveSystem(systemId);
      addToast({
        title: 'Sistema Conectado',
        message: `Ahora estás monitoreando: ${target.name}`,
        variant: 'info',
        duration: 5000,
      });
    }
  };

  const linkNewSystem = ({
    name,
    address,
    estado = '',
    municipio = '',
    codigoPostal = '',
    capacity = 5000,
    deviceId,
    esp32Ip = '',
    esp32Enabled = false,
    esp32Telemetry = null,
    category = 'personal',
    silent = false,
  }) => {
    const cleanIp = String(esp32Ip || '').trim();
    const cleanAddress = String(address || '').trim() || 'Ubicación registrada';
    const cleanEstado = String(estado || '').trim();
    const cleanMunicipio = String(municipio || '').trim();
    const cleanCp = String(codigoPostal || '').trim();
    const newSysId = `sys-${Date.now()}`;
    const newSystem = {
      id: newSysId,
      name: name.trim() || `Vivienda ${userSystems.length + 1}`,
      address: cleanAddress,
      direccion: cleanAddress,
      estado: cleanEstado,
      municipio: cleanMunicipio,
      codigoPostal: cleanCp,
      capacity: Number(capacity) || 5000,
      category,
      level: typeof esp32Telemetry?.level === 'number' ? esp32Telemetry.level : 0.75,
      pumpActive: typeof esp32Telemetry?.pumpActive === 'boolean' ? esp32Telemetry.pumpActive : true,
      pumpMode: 'auto',
      pressure: typeof esp32Telemetry?.pressure === 'number' ? esp32Telemetry.pressure : 3.1,
      flowRate: typeof esp32Telemetry?.flowRate === 'number' ? esp32Telemetry.flowRate : 0.0,
      valveOpen: true,
      dailyConsumption: 65,
      leakDetected: false,
      deviceId:
        deviceId?.trim() ||
        esp32Telemetry?.deviceId ||
        (cleanIp ? `ESP32-${cleanIp}` : `ESP32-HYDRO-${Math.floor(1000 + Math.random() * 9000)}`),
      esp32Ip: cleanIp || getSavedEsp32Host(),
      esp32Enabled: Boolean(esp32Enabled && cleanIp),
      status: 'online',
      isPrimary: userSystems.length === 0,
    };

    try {
      localStorage.setItem('hydro_direccion_entrega', cleanAddress);
      localStorage.setItem(
        'hydro_ubicacion_entrega',
        JSON.stringify({
          direccion: cleanAddress,
          estado: cleanEstado,
          municipio: cleanMunicipio,
          codigoPostal: cleanCp,
        })
      );
    } catch {
      // Ignorar error de almacenamiento
    }

    if (cleanIp) {
      saveEsp32Host(cleanIp);
      saveEsp32Enabled(Boolean(esp32Enabled));
    }

    if (esp32Telemetry && esp32Enabled) {
      applyEsp32Telemetry(esp32Telemetry);
    }

    setUserSystems((prev) => {
      const next = [...prev, newSystem];
      if (user?.email) {
        savePersistedUserSystems(user.email, next);
      }
      return next;
    });
    setActiveSystemId(newSysId);
    syncSessionActiveSystem(newSysId);

    addNotification({
      title: `Nuevo Sistema Enlazado: ${newSystem.name}`,
      message: `Kit ESP32 (${cleanIp || newSystem.deviceId}) sincronizado con éxito.`,
      category: 'nivel',
      type: 'success',
      systemName: newSystem.name,
    });

    if (!silent) {
      addToast({
        title: '¡Vivienda Enlazada con Éxito!',
        message: `El sistema "${newSystem.name}" ya está sincronizado y activo.`,
        variant: 'success',
        duration: 5000,
      });
    }

    return newSystem;
  };

  const updateSystemEsp32Ip = (systemId, rawHost) => {
    const cleanHost = String(rawHost || '').trim();
    setUserSystems((prev) =>
      prev.map((sys) =>
        sys.id === systemId ? { ...sys, esp32Ip: cleanHost } : sys
      )
    );
    if (systemId === activeSystem?.id && cleanHost) {
      saveEsp32Host(cleanHost);
    }
  };

  const connectSystemEsp32 = async (systemId, rawHost) => {
    const targetId = systemId || activeSystem?.id;
    const cleanHost = String(rawHost ?? activeEsp32Host ?? '').trim();

    if (!cleanHost) {
      addToast({
        title: 'IP requerida',
        message: 'Escribe la IP del ESP32 (ej. 192.168.1.50 o hydrohome.local).',
        variant: 'warning',
        duration: 3500,
        force: true,
      });
      return { ok: false };
    }

    saveEsp32Host(cleanHost);
    setEsp32Busy(true);
    try {
      const data = await fetchEsp32Status(cleanHost);
      saveEsp32Enabled(true);
      setUserSystems((prev) =>
        prev.map((sys) =>
          sys.id === targetId
            ? {
                ...sys,
                esp32Ip: cleanHost,
                esp32Enabled: true,
                deviceId: data.deviceId || sys.deviceId,
              }
            : sys
        )
      );
      if (targetId && targetId !== activeSystemId) {
        setActiveSystemId(targetId);
        syncSessionActiveSystem(targetId);
      }
      applyEsp32Telemetry(data);

      addToast({
        title: 'ESP32 Conectado',
        message: `Enlazado con ${data.deviceId || 'HydroHome ESP32'} (${data.ip || cleanHost}).`,
        variant: 'success',
        duration: 4000,
        force: true,
      });
      return { ok: true, data };
    } catch {
      saveEsp32Enabled(false);
      setUserSystems((prev) =>
        prev.map((sys) =>
          sys.id === targetId
            ? { ...sys, esp32Ip: cleanHost, esp32Enabled: false }
            : sys
        )
      );
      setEsp32Online(false);
      addToast({
        title: 'No se pudo conectar al ESP32',
        message: `Verifica que el ESP32 y tu dispositivo estén en el mismo Wi-Fi (${cleanHost}).`,
        variant: 'warning',
        duration: 4500,
        force: true,
      });
      return { ok: false };
    } finally {
      setEsp32Busy(false);
    }
  };

  const disconnectSystemEsp32 = (systemId) => {
    const targetId = systemId || activeSystem?.id;
    saveEsp32Enabled(false);
    setUserSystems((prev) =>
      prev.map((sys) =>
        sys.id === targetId ? { ...sys, esp32Enabled: false } : sys
      )
    );
    setEsp32Online(false);
    setEsp32Data(EMPTY_ESP32_DATA);
    addToast({
      title: 'ESP32 Desconectado',
      message: 'La app volvió al modo de demostración local.',
      variant: 'info',
      duration: 3000,
      force: true,
    });
  };

  const setActiveEsp32Pump = async (nextState) => {
    if (!activeEsp32Enabled || !activeEsp32Host?.trim()) return { ok: false };
    setEsp32Busy(true);
    try {
      const data = await setEsp32Pump(activeEsp32Host, nextState);
      applyEsp32Telemetry(data);
      const confirmedState = typeof data.pumpActive === 'boolean' ? data.pumpActive : nextState;

      if (activeSystem?.id) {
        togglePump(activeSystem.id, confirmedState ? 'auto' : 'off');
      }

      addToast({
        title: confirmedState ? 'Bomba 12V Encendida' : 'Bomba 12V Apagada',
        message: confirmedState
          ? data.pressure !== null && typeof data.pressure === 'number'
            ? `Relay activado · Presión ${data.pressure.toFixed(1)} bar.`
            : 'Relay 12V activado desde la app.'
          : 'Relay desactivado · Bomba en reposo.',
        variant: confirmedState ? 'info' : 'warning',
        duration: 3500,
      });
      return { ok: true, data };
    } catch {
      setEsp32Online(false);
      addToast({
        title: 'Error de conexión ESP32',
        message: 'No se pudo cambiar el estado del relay. Revisa la red Wi-Fi.',
        variant: 'warning',
        duration: 4000,
        force: true,
      });
      return { ok: false };
    } finally {
      setEsp32Busy(false);
    }
  };

  const pulseActiveEsp32Pump = async () => {
    if (!activeEsp32Enabled || !activeEsp32Host?.trim() || esp32Busy) return;
    setEsp32Busy(true);
    try {
      const data = await testEsp32PumpPulse(activeEsp32Host, 3000);
      applyEsp32Telemetry(data);
      addToast({
        title: 'Pulso de prueba 3s iniciado',
        message: 'Relay 12V activado por 3 segundos. Se apagará automáticamente.',
        variant: 'info',
        duration: 3500,
        force: true,
      });
    } catch {
      setEsp32Online(false);
      addToast({
        title: 'Error al enviar pulso',
        message: 'No hubo respuesta del ESP32. Revisa la conexión Wi-Fi.',
        variant: 'warning',
        duration: 3500,
        force: true,
      });
    } finally {
      setEsp32Busy(false);
    }
  };

  const sendActiveEsp32WelcomeLcd = async () => {
    if (!activeEsp32Enabled || !activeEsp32Host?.trim()) return;
    try {
      await triggerEsp32Welcome(activeEsp32Host);
      addToast({
        title: 'Mensaje enviado al LCD',
        message: 'Mostrando "Bienvenidos A HYDROHOME" en la pantalla.',
        variant: 'info',
        duration: 3000,
        force: true,
      });
    } catch {
      addToast({
        title: 'Sin respuesta del ESP32',
        message: 'No se pudo actualizar el LCD.',
        variant: 'warning',
        duration: 3000,
        force: true,
      });
    }
  };

  const unlinkSystem = (systemId) => {
    const remaining = userSystems.filter((s) => s.id !== systemId);
    const nextActiveId = remaining[0]?.id || null;
    if (user?.email) {
      savePersistedUserSystems(user.email, remaining);
    }
    setUserSystems(remaining);
    setActiveSystemId(nextActiveId);
    syncSessionActiveSystem(nextActiveId);

    addToast({
      title: 'Sistema Desvinculado',
      message:
        remaining.length === 0
          ? 'Tu cuenta quedó sin sistemas enlazados. Enlaza un dispositivo para reactivar HYDROHOME.'
          : 'La vivienda ha sido retirada de tu cuenta.',
      variant: 'warning',
      duration: 5000,
    });
  };

  const togglePump = (systemId, mode) => {
    setUserSystems((prev) =>
      prev.map((sys) => {
        if (sys.id === systemId) {
          const nextActive = mode === 'on' ? true : mode === 'off' ? false : !sys.pumpActive;
          return {
            ...sys,
            pumpActive: nextActive,
            pumpMode: mode || (nextActive ? 'auto' : 'off'),
          };
        }
        return sys;
      })
    );
  };

  const toggleGeneralValve = (systemId) => {
    setUserSystems((prev) =>
      prev.map((sys) => {
        if (sys.id === systemId) {
          const nextState = !sys.valveOpen;
          addToast({
            title: nextState ? 'Válvula General Abierta' : 'Modo Vacaciones Activado',
            message: nextState
              ? 'Suministro hídrico restaurado en la vivienda.'
              : 'Válvula general cerrada. Tu hogar está protegido contra fugas.',
            variant: nextState ? 'info' : 'warning',
            duration: 5000,
          });
          return {
            ...sys,
            valveOpen: nextState,
          };
        }
        return sys;
      })
    );
  };

  const updateSystemLevel = (systemId, newLevel) => {
    setUserSystems((prev) =>
      prev.map((sys) => {
        if (sys.id === systemId) {
          return { ...sys, level: Math.max(0.1, Math.min(1.0, newLevel)) };
        }
        return sys;
      })
    );
  };

  // =========================================================================
  // GESTIÓN DE NOTIFICACIONES Y TOASTS
  // =========================================================================

  const addNotification = ({ title, message, category = 'nivel', type = 'info', systemName }) => {
    const newNotif = {
      id: `notif-${Date.now()}`,
      title,
      message,
      category,
      type,
      time: 'Ahora mismo',
      unseen: true,
      systemName: systemName || activeSystem?.name || 'Casa Principal',
    };
    setNotifications((prev) => [newNotif, ...prev]);

    if (notificacionesActivas) {
      setShowNotificationBanner(true);
      sendNativeNotification(title, message);
    }
  };

  const removeNotification = (id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const markNotificationsAsSeen = useCallback(() => {
    setNotifications((prev) => {
      if (!prev.some((n) => n.unseen)) return prev;
      return prev.map((n) => (n.unseen ? { ...n, unseen: false } : n));
    });
  }, []);

  const dismissNotificationBanner = useCallback(() => {
    setShowNotificationBanner(false);
  }, []);

  const MAX_VISIBLE_TOASTS = 1;
  const DEFAULT_TOAST_DURATION = 3200;

  const addToast = useCallback(
    ({
      title,
      message,
      variant = 'info',
      actionText,
      onAction,
      duration = DEFAULT_TOAST_DURATION,
      isAlert = false,
      force = false,
    }) => {
      // Respeta estrictamente el interruptor de Notificaciones en Mi Perfil
      if (!notificacionesActivas && !force) {
        return;
      }

      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const safeDuration =
        typeof duration === 'number' && duration > 0
          ? Math.min(duration, DEFAULT_TOAST_DURATION)
          : DEFAULT_TOAST_DURATION;

      const newToast = {
        id,
        title,
        message,
        variant,
        actionText,
        onAction,
        duration: safeDuration,
        isAlert,
        force,
      };

      // Cola única estricta (maxVisible = 1): reemplaza suavemente la alerta activa sin apilarlas
      setToasts([newToast].slice(-MAX_VISIBLE_TOASTS));

      // Si las notificaciones están activas en Mi Perfil y es una alerta operativa, lanza notificación real al teléfono
      if (
        notificacionesActivas &&
        (isAlert || variant === 'warning' || variant === 'danger')
      ) {
        sendNativeNotification(title, message, { variant, isAlert });
      }
    },
    [notificacionesActivas, sendNativeNotification]
  );

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Finaliza la animación post-login y arranca el reloj exacto de 2 minutos (120,000 ms)
  const finalizarAnimacionLogin = useCallback(() => {
    setMostrandoAnimacionLogin(false);
    if (user?.email) {
      const sesion = guardarSesionConExpiracion(user.email);
      setSessionExpiresAt(sesion.expiresAt);
    }
    if (pendingWelcomeToastRef.current) {
      const pending = pendingWelcomeToastRef.current;
      pendingWelcomeToastRef.current = null;
      addToast(pending);
    }
  }, [user, addToast]);

  // Cierre automático por expiración de 2 minutos (limpia localStorage y muestra aviso discreto)
  const cerrarSesionAutomatica = useCallback(() => {
    if (!isAuthenticatedRef.current) return;
    isAuthenticatedRef.current = false;
    limpiarClavesSesion();
    pendingWelcomeToastRef.current = null;
    setUser(null);
    setUserSystems([]);
    setActiveSystemId(null);
    setIsAuthenticated(false);
    setSessionExpiresAt(null);
    setMostrandoAnimacionLogin(false);

    addToast({
      title: 'Sesión expirada',
      message: 'Tu sesión expiró por seguridad (2 min). Inicia sesión nuevamente.',
      variant: 'warning',
      duration: 4500,
      force: true,
    });
  }, [addToast]);

  // Verificador central de expiración (revisa hydrohome_session y sessionExpiresAt)
  const verificarExpiracionSesion = useCallback(() => {
    if (!isAuthenticatedRef.current) return;
    const sesion = leerSesionVigente();
    const ahora = Date.now();
    if (!sesion || ahora >= sesion.expiresAt || (sessionExpiresAt && ahora >= sessionExpiresAt)) {
      cerrarSesionAutomatica();
    }
  }, [cerrarSesionAutomatica, sessionExpiresAt]);

  // Temporizador en primer plano (cada 1000 ms) + reanudación desde segundo plano en Android/WebView
  useEffect(() => {
    if (!isAuthenticated || mostrandoAnimacionLogin) return undefined;

    const intervalId = setInterval(() => {
      verificarExpiracionSesion();
    }, 1000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        verificarExpiracionSesion();
      }
    };

    const handleResume = () => {
      verificarExpiracionSesion();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleResume);
    window.addEventListener('pageshow', handleResume);

    // Soporte nativo de reanudación en Capacitor Android (sin romper si @capacitor/app no está instalado)
    let capacitorAppHandle = null;
    const capApp = typeof window !== 'undefined' ? window.Capacitor?.Plugins?.App : null;
    if (capApp && typeof capApp.addListener === 'function') {
      Promise.resolve(
        capApp.addListener('appStateChange', ({ isActive }) => {
          if (isActive) {
            verificarExpiracionSesion();
          }
        })
      )
        .then((handle) => {
          capacitorAppHandle = handle;
        })
        .catch(() => {
          // Ignorar si el plugin nativo no está disponible
        });
    }

    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleResume);
      window.removeEventListener('pageshow', handleResume);
      if (capacitorAppHandle && typeof capacitorAppHandle.remove === 'function') {
        capacitorAppHandle.remove();
      }
    };
  }, [isAuthenticated, mostrandoAnimacionLogin, verificarExpiracionSesion]);

  const updateAvatar = (style, seed) => {
    if (!user) return;
    const updatedUser = { ...user, avatarStyle: style, avatarSeed: seed };
    setUser(updatedUser);
    setRegisteredAccounts((prev) =>
      prev.map((acc) => {
        if (acc.email.toLowerCase() === user.email.toLowerCase()) {
          return { ...acc, avatarStyle: style, avatarSeed: seed };
        }
        return acc;
      })
    );
  };

  const updateUserProfile = (profileData) => {
    if (!user) return;
    const updated = { ...user, ...profileData };
    setUser(updated);
    setRegisteredAccounts((prev) =>
      prev.map((acc) => {
        if (acc.email.toLowerCase() === user.email.toLowerCase()) {
          return { ...acc, ...profileData };
        }
        return acc;
      })
    );
    if (updated.email) {
      const sesionActual = leerSesionVigente();
      if (sesionActual) {
        try {
          localStorage.setItem(
            HYDROHOME_SESSION_KEY,
            JSON.stringify({ ...sesionActual, usuario: updated.email })
          );
        } catch {
          // Ignorar error de almacenamiento
        }
      }
    }
  };

  const toggleNotificacionesActivas = async (enabled, feedback = {}) => {
    const nextValue = Boolean(enabled);
    setNotificacionesActivas(nextValue);
    setSoundAlerts(nextValue);

    try {
      localStorage.setItem('hydro_notifications_enabled', String(nextValue));
      localStorage.setItem('hydro_sound_alerts', String(nextValue));
    } catch {
      // Ignorar error de almacenamiento
    }

    if (nextValue) {
      try {
        await crearCanalHydroHome();
        const permisoConcedido = await solicitarPermisoNotificacionesNativas();
        if (permisoConcedido) {
          await enviarNotificacionTelefono({
            titulo: 'HYDROHOME · Notificaciones activadas en este dispositivo',
            mensaje:
              feedback.nativeBody ||
              'Alertas de nivel bajo de cisterna, presión, fugas y estado del ESP32 activadas.',
          });
        }
      } catch {
        // Ignorar si el navegador o dispositivo bloquea permisos
      }

      addToast({
        title: feedback.enabledTitle || 'Notificaciones activadas',
        message:
          feedback.enabledMessage ||
          'Notificaciones activadas: recibirás alertas de nivel bajo y fugas',
        variant: 'success',
        duration: 3800,
        force: true,
      });
    } else {
      setShowNotificationBanner(false);
      addToast({
        title: feedback.disabledTitle || 'Notificaciones desactivadas',
        message:
          feedback.disabledMessage ||
          'Notificaciones desactivadas: alertas silenciadas',
        variant: 'info',
        duration: 3500,
        force: true,
      });
    }
  };

  const updateSoundAlerts = (enabled) => {
    toggleNotificacionesActivas(enabled);
  };

  const updateSyncInterval = (interval) => {
    setSyncInterval(interval);
    try {
      localStorage.setItem('hydro_sync_interval', interval);
    } catch {
      // Ignorar error de almacenamiento
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        sessionChecked,
        sessionExpiresAt,
        mostrandoAnimacionLogin,
        finalizarAnimacionLogin,
        cerrarSesionAutomatica,
        userSystems,
        activeSystem,
        activeSystemId,
        switchSystem,
        linkNewSystem,
        unlinkSystem,
        updateSystemEsp32Ip,
        connectSystemEsp32,
        disconnectSystemEsp32,
        setActiveEsp32Pump,
        pulseActiveEsp32Pump,
        sendActiveEsp32WelcomeLcd,
        activeEsp32Host,
        activeEsp32Enabled,
        esp32Online: effectiveEsp32Online,
        esp32Busy,
        esp32Data: effectiveEsp32Data,
        togglePump,
        toggleGeneralValve,
        updateSystemLevel,
        registerUser,
        login,
        logout,
        themeMode,
        isDark: themeMode === 'dark',
        toggleTheme,
        viewMode,
        toggleViewMode,
        notificacionesActivas,
        toggleNotificacionesActivas,
        sendNativeNotification,
        soundAlerts,
        updateSoundAlerts,
        syncInterval,
        updateSyncInterval,
        notifications,
        addNotification,
        removeNotification,
        markNotificationsAsSeen,
        showNotificationBanner,
        dismissNotificationBanner,
        toasts,
        addToast,
        removeToast,
        updateToast: addToast,
        updateAvatar,
        updateUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe ser usado dentro de un AuthProvider');
  }
  return context;
};

export default AuthContext;
