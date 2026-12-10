import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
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

  // Guardar cuentas actualizadas en localStorage
  useEffect(() => {
    localStorage.setItem('hydro_registered_accounts', JSON.stringify(registeredAccounts));
  }, [registeredAccounts]);

  // 2. Sesión del usuario actual (Persistente en localStorage)
  const [user, setUser] = useState(() => {
    try {
      const storedToken = localStorage.getItem('session_token');
      const userEmail = localStorage.getItem('user_email');
      const cachedSessionUser = localStorage.getItem('hydro_session_user');

      if (!storedToken) return null;

      if (cachedSessionUser) {
        const parsed = JSON.parse(cachedSessionUser);
        if (parsed && parsed.email) {
          return { ...parsed, token: storedToken };
        }
      }

      if (!userEmail) return null;

      const found = registeredAccounts.find(
        (a) => a.email.toLowerCase() === userEmail.toLowerCase()
      );
      if (found) {
        return {
          token: storedToken,
          id: found.id,
          name: `${found.firstName} ${found.lastName}`.trim(),
          firstName: found.firstName,
          lastName: found.lastName,
          email: found.email,
          role: found.role || 'titular',
          roleLabel: found.roleLabel || 'Titular de Cuenta Residencial',
          avatarStyle: found.avatarStyle || 'clay',
          avatarSeed: found.avatarSeed || found.firstName,
          activeSystemId: found.activeSystemId || found.systems?.[0]?.id || 'sys-01',
        };
      }
    } catch (e) {
      console.error(e);
    }
    return null;
  });

  // 3. Sistemas vinculados a la cuenta actual
  const [userSystems, setUserSystems] = useState(() => {
    if (!user) return INITIAL_DEMO_SYSTEMS;
    const currentAccount = registeredAccounts.find(
      (a) => a.email.toLowerCase() === user.email.toLowerCase()
    );
    return currentAccount?.systems?.length ? currentAccount.systems : INITIAL_DEMO_SYSTEMS;
  });

  // ID del sistema activo
  const [activeSystemId, setActiveSystemId] = useState(() => {
    return user?.activeSystemId || userSystems[0]?.id || 'sys-01';
  });

  const activeSystem = userSystems.find((s) => s.id === activeSystemId) || userSystems[0];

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
  const canPollEsp32 = Boolean(activeEsp32Enabled && activeEsp32Host?.trim());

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

  // Sincronizar cambios de sistemas con la cuenta del usuario en `registeredAccounts`
  useEffect(() => {
    if (!user) return;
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
  }, [userSystems, activeSystemId, user]);

  // 4. Modo Oscuro / Claro
  const [themeMode, setThemeMode] = useState(() => {
    return localStorage.getItem('hydro_theme_mode') || 'dark';
  });

  useEffect(() => {
    if (themeMode === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('hydro_theme_mode', themeMode);
  }, [themeMode]);

  const toggleTheme = () => {
    setThemeMode((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // 5. Modo de visualización: 'desktop' o 'mobile-frame'
  const [viewMode, setViewMode] = useState(() => {
    return localStorage.getItem('hydro_view_mode') || 'desktop';
  });

  const toggleViewMode = () => {
    setViewMode((prev) => {
      const next = prev === 'desktop' ? 'mobile-frame' : 'desktop';
      localStorage.setItem('hydro_view_mode', next);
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
    return localStorage.getItem('hydro_sync_interval') || '30 seg';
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
    localStorage.setItem('hydro_home_notifications', JSON.stringify(notifications));
  }, [notifications]);

  // Alerta destacada para el banner flotante de 12 segundos
  const [showNotificationBanner, setShowNotificationBanner] = useState(() => notificacionesActivas);

  // Sistema de Toasts estilo Nordhealth
  const [toasts, setToasts] = useState([]);

  // Inicializar canal de notificaciones nativas Android y solicitar permisos en primer arranque
  useEffect(() => {
    if (!notificacionesActivas) return;
    let active = true;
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
    return () => {
      active = false;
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

  // Crear Cuenta (Registro de nuevo usuario)
  const registerUser = ({ firstName, lastName, email, password, initialSystemName = 'Casa Principal' }) => {
    const cleanEmail = email.trim().toLowerCase();
    const existing = registeredAccounts.find((a) => a.email.toLowerCase() === cleanEmail);
    if (existing) {
      throw new Error('Ya existe una cuenta registrada con este correo electrónico.');
    }

    const newSystemId = `sys-${Date.now()}`;
    const newSystem = {
      id: newSystemId,
      name: initialSystemName.trim() || 'Casa Principal',
      address: 'Dirección residencial registrada',
      capacity: 5000,
      level: 0.70,
      pumpActive: true,
      pumpMode: 'auto',
      pressure: 3.2,
      flowRate: 12.0,
      valveOpen: true,
      dailyConsumption: 180,
      leakDetected: false,
      deviceId: `ESP32-HYDRO-${Math.floor(1000 + Math.random() * 9000)}`,
      status: 'online',
      isPrimary: true,
    };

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
      systems: [newSystem],
      activeSystemId: newSystemId,
    };

    setRegisteredAccounts((prev) => [...prev, newAccount]);

    const token = `token_${Date.now()}`;
    localStorage.setItem('session_token', token);
    localStorage.setItem('user_email', cleanEmail);
    localStorage.setItem('user_name', `${newAccount.firstName} ${newAccount.lastName}`.trim());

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
      activeSystemId: newSystemId,
    };

    localStorage.setItem('hydro_session_user', JSON.stringify(sessionUserObj));
    localStorage.setItem('hydro_app_stage', 'tabs');
    setUser(sessionUserObj);

    setUserSystems([newSystem]);
    setActiveSystemId(newSystemId);
    if (notificacionesActivas) {
      setShowNotificationBanner(true);
    }

    addToast({
      title: '¡Cuenta Creada Exitosamente!',
      message: `Bienvenido a Hydro Home, ${firstName}. Sistema "${newSystem.name}" enlazado.`,
      variant: 'success',
      duration: 5000,
    });
  };

  // Iniciar Sesión
  const login = (email, password) => {
    const cleanEmail = email.trim().toLowerCase();
    const found = registeredAccounts.find(
      (a) => a.email.toLowerCase() === cleanEmail && a.password === password
    );

    if (!found) {
      throw new Error('Correo o contraseña incorrectos. Verifica tus datos o usa una cuenta de acceso rápido.');
    }

    const token = `token_${Date.now()}`;
    localStorage.setItem('session_token', token);
    localStorage.setItem('user_email', cleanEmail);
    localStorage.setItem('user_name', `${found.firstName} ${found.lastName}`.trim());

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
      activeSystemId: found.activeSystemId || found.systems?.[0]?.id || 'sys-01',
    };

    localStorage.setItem('hydro_session_user', JSON.stringify(sessionUserObj));
    localStorage.setItem('hydro_app_stage', 'tabs');
    setUser(sessionUserObj);

    setUserSystems(found.systems?.length ? found.systems : INITIAL_DEMO_SYSTEMS);
    setActiveSystemId(found.activeSystemId || found.systems?.[0]?.id || 'sys-01');

    // REGLA CLAVE: Si hay notificaciones que no fueron atendidas/vistas, se vuelven a mostrar por 12s
    const hasUnseenNotifs = notifications.some((n) => n.unseen);
    if (hasUnseenNotifs && notificacionesActivas) {
      setShowNotificationBanner(true);
    }

    addToast({
      title: found.role === 'admin' ? 'Sesión de Administrador Activa' : 'Sesión Iniciada',
      message: `Hola de nuevo, ${found.firstName}. Monitoreando "${found.systems?.[0]?.name || 'Casa'}".`,
      variant: 'info',
      duration: 5000,
    });
  };

  // Cerrar Sesión (Único punto donde se limpia el almacenamiento local de sesión)
  const logout = () => {
    localStorage.removeItem('session_token');
    localStorage.removeItem('user_email');
    localStorage.removeItem('user_name');
    localStorage.removeItem('hydro_session_user');
    localStorage.removeItem('hydro_app_stage');
    localStorage.removeItem('hydro_active_tab');
    setUser(null);

    const hasUnseen = notifications.some((n) => n.unseen);
    if (hasUnseen && notificacionesActivas) {
      setShowNotificationBanner(true);
    }
  };

  // =========================================================================
  // GESTIÓN MULTISISTEMA (Viviendas múltiples bajo la misma cuenta)
  // =========================================================================

  const syncSessionActiveSystem = (nextSystemId) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, activeSystemId: nextSystemId };
      try {
        localStorage.setItem('hydro_session_user', JSON.stringify(updated));
      } catch {
        // Ignorar error de almacenamiento
      }
      return updated;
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
      isPrimary: false,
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

    setUserSystems((prev) => [...prev, newSystem]);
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
    if (userSystems.length <= 1) {
      throw new Error('Debes mantener al menos un sistema de monitoreo enlazado a tu cuenta.');
    }
    const remaining = userSystems.filter((s) => s.id !== systemId);
    setUserSystems(remaining);
    setActiveSystemId(remaining[0].id);
    syncSessionActiveSystem(remaining[0].id);

    addToast({
      title: 'Sistema Desvinculado',
      message: 'La vivienda ha sido retirada de tu cuenta.',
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
    try {
      localStorage.setItem('hydro_session_user', JSON.stringify(updatedUser));
    } catch {
      // Ignorar error de almacenamiento
    }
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
    try {
      localStorage.setItem('hydro_session_user', JSON.stringify(updated));
      if (updated.email) localStorage.setItem('user_email', updated.email);
      if (updated.name) localStorage.setItem('user_name', updated.name);
    } catch {
      // Ignorar error de almacenamiento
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
    localStorage.setItem('hydro_sync_interval', interval);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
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
