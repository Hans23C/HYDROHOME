import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Check,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ParticulasAgua } from '../components/common/ParticulasAgua';

const FULL_NAME_REGEX = /^[a-zA-ZÁÉÍÓÚáéíóúÑñÜü\s]+$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;

const INITIAL_REGISTER_TOUCHED = {
  fullName: false,
  email: false,
  password: false,
  confirmPassword: false,
};

const validateFullName = (value) => {
  const trimmed = value.trim();
  if (!trimmed || !FULL_NAME_REGEX.test(trimmed)) {
    return 'Ingresa tu nombre completo (nombre y apellido, solo letras)';
  }
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length < 2 || words.some((word) => word.length < 2)) {
    return 'Ingresa tu nombre completo (nombre y apellido, solo letras)';
  }
  return '';
};

const validateEmail = (value) => {
  if (!value || !EMAIL_REGEX.test(value) || value.includes('..')) {
    return 'Ingresa un correo electrónico válido (ej. usuario@dominio.com)';
  }
  return '';
};

const getPasswordChecks = (value) => ({
  hasUpper: /[A-Z]/.test(value),
  hasNumber: /[0-9]/.test(value),
  hasSpecial: /[^A-Za-z0-9\s]/.test(value),
  hasMinLength: value.length >= 8,
});

const validatePassword = (value) => {
  const checks = getPasswordChecks(value);
  const missing = [];
  if (!checks.hasUpper) missing.push('1 mayúscula');
  if (!checks.hasNumber) missing.push('1 número');
  if (!checks.hasSpecial) missing.push('1 carácter especial');
  if (!checks.hasMinLength) missing.push('mínimo 8 caracteres');

  if (missing.length === 0) return '';

  if (missing.length === 1) {
    if (missing[0] === 'mínimo 8 caracteres') {
      return 'Debe tener mínimo 8 caracteres';
    }
    return `Debe incluir al menos ${missing[0]}`;
  }

  const last = missing[missing.length - 1];
  const rest = missing.slice(0, -1).join(', ');
  return `Debe incluir al menos ${rest} y ${last}`;
};

const validateConfirmPassword = (confirmValue, passwordValue, passwordError) => {
  if (!confirmValue || passwordError || confirmValue !== passwordValue) {
    return 'Las contraseñas no coinciden';
  }
  return '';
};

export const PantallaIniciarSesion = ({ onLoginSuccess }) => {
  const { login, registerUser } = useAuth();

  // Estados de vista: 'welcome' | 'login' | 'register'
  const [view, setView] = useState('welcome');

  // Campos de inicio de sesión
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Campos de registro
  const [fullName, setFullName] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [registerTouched, setRegisterTouched] = useState(INITIAL_REGISTER_TOUCHED);
  const [agreeTerms, setAgreeTerms] = useState(true);

  // Referencias para enfocar automáticamente el primer campo inválido al enviar
  const fullNameInputRef = useRef(null);
  const registerEmailInputRef = useRef(null);
  const registerPasswordInputRef = useRef(null);
  const confirmPasswordInputRef = useRef(null);

  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const authTimerRef = useRef(null);
  const swipeStartRef = useRef(null);

  useEffect(() => {
    return () => {
      if (authTimerRef.current) clearTimeout(authTimerRef.current);
    };
  }, []);

  // Soporte de botón físico Atrás de Android dentro de Login/Registro
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const prevHandler = window.__hydroHandleBack;
    window.__hydroHandleBack = () => {
      if (view === 'login' || view === 'register') {
        setView('welcome');
        setRegisterTouched(INITIAL_REGISTER_TOUCHED);
        setError('');
        return true;
      }
      return false;
    };
    return () => {
      window.__hydroHandleBack = prevHandler;
    };
  }, [view]);

  const handleAuthTouchStart = (e) => {
    if (view === 'welcome' || !e.touches || e.touches.length !== 1) return;
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const touch = e.touches[0];
    swipeStartRef.current = { x: touch.clientX, y: touch.clientY, time: e.timeStamp };
  };

  const handleAuthTouchEnd = (e) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start || view === 'welcome' || !e.changedTouches?.[0]) return;
    const end = e.changedTouches[0];
    const dx = end.clientX - start.x;
    const dy = end.clientY - start.y;
    const dt = Math.max(1, e.timeStamp - start.time);
    const isFastSwipe = dx > 42 && dt < 320;
    if ((dx > 68 || isFastSwipe) && Math.abs(dx) > Math.abs(dy) * 1.4) {
      setView('welcome');
      resetRegisterFeedback();
      try {
        navigator.vibrate?.(10);
      } catch {
        // Ignorar si no hay vibración disponible
      }
    }
  };

  // Validaciones en tiempo real del formulario Crear Cuenta
  const fullNameError = validateFullName(fullName);
  const registerEmailError = validateEmail(registerEmail);
  const passwordChecks = getPasswordChecks(registerPassword);
  const registerPasswordError = validatePassword(registerPassword);
  const confirmPasswordError = validateConfirmPassword(
    confirmPassword,
    registerPassword,
    registerPasswordError
  );

  const isFullNameInvalid = registerTouched.fullName && Boolean(fullNameError);
  const isFullNameValid = registerTouched.fullName && !fullNameError;

  const isRegisterEmailInvalid = registerTouched.email && Boolean(registerEmailError);
  const isRegisterEmailValid = registerTouched.email && !registerEmailError;

  const isRegisterPasswordInvalid = registerTouched.password && Boolean(registerPasswordError);
  const isRegisterPasswordValid = registerTouched.password && !registerPasswordError;

  const isConfirmPasswordInvalid =
    registerTouched.confirmPassword && Boolean(confirmPasswordError);
  const isConfirmPasswordValid =
    registerTouched.confirmPassword && !confirmPasswordError;

  const isRegisterFormValid =
    !fullNameError &&
    !registerEmailError &&
    !registerPasswordError &&
    !confirmPasswordError &&
    agreeTerms;

  const markRegisterFieldTouched = (field) => {
    setRegisterTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  };

  const resetRegisterFeedback = () => {
    setRegisterTouched(INITIAL_REGISTER_TOUCHED);
    setError('');
  };

  // Login normal
  const handleLogin = (e) => {
    if (e) e.preventDefault();
    setError('');

    if (!email.trim() || !password.trim()) {
      setError('Por favor ingresa tu usuario/correo y contraseña.');
      return;
    }

    setIsLoading(true);
    if (authTimerRef.current) clearTimeout(authTimerRef.current);
    authTimerRef.current = setTimeout(() => {
      try {
        login(email.trim(), password);
        setIsLoading(false);
        onLoginSuccess?.(0);
      } catch (err) {
        setIsLoading(false);
        setError(err.message || 'Error al iniciar sesión.');
      }
    }, 400);
  };

  // Registro normal con validaciones estrictas
  const handleRegister = (e) => {
    if (e) e.preventDefault();
    setError('');

    // Marcar inmediatamente todas las casillas para resaltar en rojo cualquier campo inválido
    setRegisterTouched({
      fullName: true,
      email: true,
      password: true,
      confirmPassword: true,
    });

    const currentFullNameError = validateFullName(fullName);
    const currentEmailError = validateEmail(registerEmail);
    const currentPasswordError = validatePassword(registerPassword);
    const currentConfirmPasswordError = validateConfirmPassword(
      confirmPassword,
      registerPassword,
      currentPasswordError
    );

    if (currentFullNameError) {
      fullNameInputRef.current?.focus();
      return;
    }

    if (currentEmailError) {
      registerEmailInputRef.current?.focus();
      return;
    }

    if (currentPasswordError) {
      registerPasswordInputRef.current?.focus();
      return;
    }

    if (currentConfirmPasswordError) {
      confirmPasswordInputRef.current?.focus();
      return;
    }

    if (!agreeTerms) {
      setError('Debes aceptar los Términos y Privacidad.');
      return;
    }

    setIsLoading(true);
    if (authTimerRef.current) clearTimeout(authTimerRef.current);
    authTimerRef.current = setTimeout(() => {
      try {
        const normalizedFullName = fullName.trim().replace(/\s+/g, ' ');
        const parts = normalizedFullName.split(' ');
        const firstName = parts[0];
        const lastName = parts.slice(1).join(' ');

        registerUser({
          firstName,
          lastName,
          email: registerEmail.trim(),
          password: registerPassword,
          initialSystemName: 'Casa Principal',
        });
        setIsLoading(false);
        onLoginSuccess?.(0);
      } catch (err) {
        setIsLoading(false);
        setError(err.message || 'Error al crear la cuenta.');
      }
    }, 450);
  };

  // Iniciar sesión con Cuenta de Prueba
  const handleQuickDemoLogin = () => {
    setError('');
    setEmail('prueba@hydrohome.io');
    setPassword('Prueba#2024');
    setIsLoading(true);
    if (authTimerRef.current) clearTimeout(authTimerRef.current);
    authTimerRef.current = setTimeout(() => {
      try {
        login('prueba@hydrohome.io', 'Prueba#2024');
        setIsLoading(false);
        onLoginSuccess?.(0);
      } catch (err) {
        setIsLoading(false);
        setError(err.message);
      }
    }, 300);
  };

  // Iniciar sesión con Cuenta de Administrador
  const handleQuickAdminLogin = () => {
    setError('');
    setEmail('admin@hydrohome.io');
    setPassword('Admin#2024');
    setIsLoading(true);
    if (authTimerRef.current) clearTimeout(authTimerRef.current);
    authTimerRef.current = setTimeout(() => {
      try {
        login('admin@hydrohome.io', 'Admin#2024');
        setIsLoading(false);
        onLoginSuccess?.(0);
      } catch (err) {
        setIsLoading(false);
        setError(err.message);
      }
    }, 300);
  };

  // Clases reutilizables para mantener consistencia visual
  const inputClass =
    'w-full h-14 px-5 rounded-2xl text-base sm:text-sm font-medium bg-slate-900/60 text-white placeholder:text-slate-400 border border-slate-700/60 focus:border-cyan-400 focus:bg-slate-900/80 backdrop-blur-md focus:outline-none transition shadow-inner';
  const primaryBtnClass =
    'w-full h-14 rounded-2xl font-bold text-base sm:text-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-500/25 active:scale-98 transition cursor-pointer flex items-center justify-center text-center tracking-wide shrink-0';
  const quickBtnClass =
    'w-full h-13.5 px-5 rounded-2xl bg-slate-900/80 hover:bg-slate-800 text-slate-200 border border-slate-700/70 font-semibold text-sm backdrop-blur-md shadow-sm flex items-center justify-center transition cursor-pointer active:scale-98';
  const backBtnClass =
    'w-12 h-12 rounded-full flex items-center justify-center text-white bg-white/15 hover:bg-white/25 border border-white/25 backdrop-blur-md shadow-lg shadow-black/30 transition cursor-pointer active:scale-95';

  // Clases exclusivas para los campos del formulario Crear Cuenta con estados de validación
  const registerInputBaseClass =
    'w-full h-14 px-5 rounded-2xl text-base sm:text-sm font-medium bg-slate-900/60 text-white placeholder:text-slate-400 border focus:bg-slate-900/80 backdrop-blur-md focus:outline-none transition shadow-inner';

  const getRegisterFieldClass = (isInvalid, isValid, extraClass = '') => {
    const stateClass = isInvalid
      ? 'border-rose-500 ring-2 ring-rose-500/20 focus:border-rose-500'
      : isValid
      ? 'border-emerald-400/60 focus:border-emerald-400'
      : 'border-slate-700/60 focus:border-cyan-400';
    return `${registerInputBaseClass} ${stateClass} ${extraClass}`.trim();
  };

  // Animación común de entrada/salida de cada vista
  const viewMotion = {
    initial: { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -12 },
    transition: { duration: 0.28, ease: 'easeOut' },
  };

  return (
    <div
      onTouchStart={handleAuthTouchStart}
      onTouchEnd={handleAuthTouchEnd}
      className="min-h-dvh w-full bg-[#050B14] text-slate-100 flex flex-col items-center px-6 select-none relative overflow-x-hidden"
    >
      {/* Resplandor ambiental de fondo (radial-gradient sin blur-[120px] para 60 FPS en Android) */}
      <div
        aria-hidden="true"
        className="fixed -top-32 -left-32 w-[440px] h-[440px] rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(8,145,178,0.22) 0%, rgba(8,145,178,0) 70%)' }}
      />
      <div
        aria-hidden="true"
        className="fixed -bottom-32 -right-32 w-[440px] h-[440px] rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(14,165,233,0.22) 0%, rgba(14,165,233,0) 70%)' }}
      />

      {/* tsParticles: fondo fijo absoluto a pantalla completa */}
      <ParticulasAgua className="absolute inset-0 z-0 pointer-events-none" />

      {/*
        Contenedor principal a altura completa de pantalla.
        Cada vista reparte sus bloques con espaciadores flexibles proporcionales,
        así los elementos ocupan su zona (arriba / centro / 3/4) en cualquier altura
        y en pantallas bajas se respetan mínimos y aparece scroll natural.
      */}
      <div className="relative z-10 w-full max-w-sm mx-auto min-h-dvh flex flex-col">
        <AnimatePresence mode="wait">
          {/* ============================================================== */}
          {/* VISTA 1: INICIO / BIENVENIDA (HOME / WELCOME)                  */}
          {/* ============================================================== */}
          {view === 'welcome' && (
            <motion.div
              key="welcome-view"
              {...viewMotion}
              className="w-full flex-1 flex flex-col items-center text-center py-8"
            >
              {/* Espaciador superior corto: el logo queda más arriba */}
              <div className="flex-[0.55] min-h-6" />

              {/* Logotipo Oficial: un poco más grande */}
              <div className="w-[380px] sm:w-[440px] max-w-full flex items-center justify-center shrink-0">
                <img
                  src="/assets/images/Home_white.png"
                  alt="Hydro Home"
                  className="w-full h-auto max-h-40 object-contain filter drop-shadow-[0_0_30px_rgba(56,189,248,0.7)]"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = '/assets/images/Home.png';
                  }}
                />
              </div>

              {/* Espaciador logo → título */}
              <div className="flex-1 min-h-10" />

              {/* Título Bienvenidos: más grande y en el centro de la pantalla */}
              <h1 className="text-[2.75rem] sm:text-6xl leading-none font-extrabold text-white tracking-tight drop-shadow-md shrink-0">
                Bienvenidos
              </h1>

              {/* Espaciador título → botones (simétrico al de arriba para centrar el título) */}
              <div className="flex-1 min-h-12" />

              {/* Bloque de botones: más abajo */}
              <div className="w-full flex flex-col gap-4.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setView('login');
                    setError('');
                  }}
                  className={primaryBtnClass}
                >
                  Ingresar
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setView('register');
                    setError('');
                  }}
                  className="w-full h-14 rounded-2xl font-bold text-base sm:text-lg bg-slate-900/80 hover:bg-slate-800 text-white border border-slate-700/80 backdrop-blur-md shadow-md active:scale-98 transition cursor-pointer flex items-center justify-center text-center tracking-wide"
                >
                  Crear Cuenta
                </button>
              </div>

              {/* Espaciador inferior corto: botones cerca de la zona baja */}
              <div className="flex-[0.55] min-h-6" />
            </motion.div>
          )}

          {/* ============================================================== */}
          {/* VISTA 2: INICIAR SESIÓN (LOGIN)                                */}
          {/* ============================================================== */}
          {view === 'login' && (
            <motion.div
              key="login-view"
              {...viewMotion}
              className="w-full flex-1 flex flex-col py-8"
            >
              {/* Botón de regresar: separado del borde superior (mt considerable) */}
              <div className="w-full flex items-center mt-6 sm:mt-10 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setView('welcome');
                    setError('');
                  }}
                  className={backBtnClass}
                  title="Volver"
                >
                  <ArrowLeft className="w-5 h-5 text-white stroke-[2.5]" />
                </button>
              </div>

              {/* Cabecera: acompaña al botón de regresar en la parte alta */}
              <div className="w-full text-center mt-6 shrink-0">
                <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                  Bienvenido de nuevo
                </h2>
                <p className="text-sm text-slate-400 mt-2 font-medium leading-relaxed">
                  Ingresa los datos de tu cuenta para continuar
                </p>
              </div>

              {/* Espaciador cabecera → formulario: aleja el formulario hacia abajo */}
              <div className="flex-[0.8] min-h-10" />

              {/* Formulario */}
              <form onSubmit={handleLogin} className="w-full flex flex-col shrink-0">
                {error && (
                  <div className="mb-4 p-3 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold text-center animate-fadeIn">
                    ⚠️ {error}
                  </div>
                )}

                {/* Campos más separados entre sí */}
                <div className="flex flex-col gap-5">
                  <input
                    type="text"
                    required
                    placeholder="Usuario o Correo"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClass}
                  />

                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="Contraseña"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`${inputClass} pr-13`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition cursor-pointer p-1.5"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {/* Botón Ingresar: claramente separado de los recuadros */}
                <button type="submit" disabled={isLoading} className={`${primaryBtnClass} mt-9`}>
                  {isLoading ? (
                    <span className="animate-spin w-5 h-5 border-2 border-slate-950 border-t-transparent rounded-full" />
                  ) : (
                    'Ingresar'
                  )}
                </button>
              </form>

              {/* Espaciador simétrico: el divisor queda justo en medio */}
              <div className="flex-1 min-h-9" />

              {/* Divisor "o acceso rápido" */}
              <div className="w-full flex items-center justify-center shrink-0">
                <div className="flex-1 border-t border-slate-700/60" />
                <span className="px-4 text-xs font-semibold text-slate-400 tracking-wider uppercase">
                  o acceso rápido
                </span>
                <div className="flex-1 border-t border-slate-700/60" />
              </div>

              <div className="flex-1 min-h-9" />

              {/* Botones de acceso rápido: hacia los 3/4 inferiores */}
              <div className="w-full flex flex-col gap-4 shrink-0">
                <button type="button" onClick={handleQuickDemoLogin} className={quickBtnClass}>
                  Cuenta de Prueba
                </button>
                <button type="button" onClick={handleQuickAdminLogin} className={quickBtnClass}>
                  Cuenta de Administrador
                </button>
              </div>

              {/* Margen inferior proporcional */}
              <div className="flex-[0.45] min-h-6" />
            </motion.div>
          )}

          {/* ============================================================== */}
          {/* VISTA 3: CREAR CUENTA (REGISTRO)                               */}
          {/* ============================================================== */}
          {view === 'register' && (
            <motion.div
              key="register-view"
              {...viewMotion}
              className="w-full flex-1 flex flex-col py-8"
            >
              {/* Botón de regresar: mismo margen superior que en Login */}
              <div className="w-full flex items-center mt-6 sm:mt-10 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setView('welcome');
                    resetRegisterFeedback();
                  }}
                  className={backBtnClass}
                  title="Volver"
                >
                  <ArrowLeft className="w-5 h-5 text-white stroke-[2.5]" />
                </button>
              </div>

              {/* Título Crear Cuenta: un poco más arriba (pegado al flujo del botón) */}
              <div className="w-full text-center mt-5 shrink-0">
                <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                  Crear Cuenta
                </h2>
                <p className="text-sm text-slate-400 mt-2 font-medium leading-relaxed">
                  Ingresa tus datos para registrarte
                </p>
              </div>

              {/* Espaciador cabecera → campos: baja el bloque de recuadros */}
              <div className="flex-[0.5] min-h-6" />

              <form onSubmit={handleRegister} noValidate className="w-full flex-[3] flex flex-col">
                {error && (
                  <div className="mb-4 p-3 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold text-center animate-fadeIn shrink-0">
                    ⚠️ {error}
                  </div>
                )}

                {/* 4 campos con validación estricta en tiempo real y estados visuales */}
                <div className="flex flex-col gap-4 shrink-0">
                  {/* 1. Nombre Completo */}
                  <div className="flex flex-col">
                    <div className="flex items-center justify-between px-1 mb-1.5">
                      <label
                        htmlFor="register-full-name"
                        className="text-xs font-semibold text-slate-300 tracking-wide"
                      >
                        Nombre Completo
                      </label>
                      {isFullNameValid && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Válido
                        </span>
                      )}
                    </div>
                    <input
                      ref={fullNameInputRef}
                      id="register-full-name"
                      type="text"
                      autoComplete="name"
                      autoCapitalize="words"
                      placeholder="Ej. Juan Pérez López"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        markRegisterFieldTouched('fullName');
                      }}
                      onBlur={() => markRegisterFieldTouched('fullName')}
                      aria-invalid={isFullNameInvalid}
                      aria-describedby={isFullNameInvalid ? 'register-full-name-error' : undefined}
                      className={getRegisterFieldClass(isFullNameInvalid, isFullNameValid)}
                    />
                    {isFullNameInvalid && (
                      <p
                        id="register-full-name-error"
                        role="alert"
                        className="mt-1.5 px-1 flex items-start gap-1.5 text-xs font-medium text-rose-400 leading-snug"
                      >
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{fullNameError}</span>
                      </p>
                    )}
                  </div>

                  {/* 2. Correo Electrónico */}
                  <div className="flex flex-col">
                    <div className="flex items-center justify-between px-1 mb-1.5">
                      <label
                        htmlFor="register-email"
                        className="text-xs font-semibold text-slate-300 tracking-wide"
                      >
                        Correo Electrónico
                      </label>
                      {isRegisterEmailValid && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Válido
                        </span>
                      )}
                    </div>
                    <input
                      ref={registerEmailInputRef}
                      id="register-email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder="Ej. usuario@dominio.com"
                      value={registerEmail}
                      onChange={(e) => {
                        setRegisterEmail(e.target.value);
                        markRegisterFieldTouched('email');
                      }}
                      onBlur={() => markRegisterFieldTouched('email')}
                      aria-invalid={isRegisterEmailInvalid}
                      aria-describedby={isRegisterEmailInvalid ? 'register-email-error' : undefined}
                      className={getRegisterFieldClass(
                        isRegisterEmailInvalid,
                        isRegisterEmailValid
                      )}
                    />
                    {isRegisterEmailInvalid && (
                      <p
                        id="register-email-error"
                        role="alert"
                        className="mt-1.5 px-1 flex items-start gap-1.5 text-xs font-medium text-rose-400 leading-snug"
                      >
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{registerEmailError}</span>
                      </p>
                    )}
                  </div>

                  {/* 3. Contraseña */}
                  <div className="flex flex-col">
                    <div className="flex items-center justify-between px-1 mb-1.5">
                      <label
                        htmlFor="register-password"
                        className="text-xs font-semibold text-slate-300 tracking-wide"
                      >
                        Contraseña
                      </label>
                      {isRegisterPasswordValid && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Segura
                        </span>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        ref={registerPasswordInputRef}
                        id="register-password"
                        type={showRegisterPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="Contraseña"
                        value={registerPassword}
                        onChange={(e) => {
                          setRegisterPassword(e.target.value);
                          markRegisterFieldTouched('password');
                        }}
                        onBlur={() => markRegisterFieldTouched('password')}
                        aria-invalid={isRegisterPasswordInvalid}
                        aria-describedby={
                          isRegisterPasswordInvalid ? 'register-password-error' : undefined
                        }
                        className={getRegisterFieldClass(
                          isRegisterPasswordInvalid,
                          isRegisterPasswordValid,
                          'pr-13'
                        )}
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegisterPassword((prev) => !prev)}
                        aria-label={
                          showRegisterPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                        }
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition cursor-pointer p-1.5"
                      >
                        {showRegisterPassword ? (
                          <EyeOff className="w-5 h-5" />
                        ) : (
                          <Eye className="w-5 h-5" />
                        )}
                      </button>
                    </div>

                    {/* Indicadores compactos de requisitos de seguridad */}
                    {(registerTouched.password || registerPassword.length > 0) && (
                      <div className="mt-2 px-1 grid grid-cols-2 gap-1.5">
                        {[
                          { ok: passwordChecks.hasUpper, label: '1 mayúscula' },
                          { ok: passwordChecks.hasNumber, label: '1 número' },
                          { ok: passwordChecks.hasSpecial, label: '1 carácter especial' },
                          { ok: passwordChecks.hasMinLength, label: 'Mín. 8 caracteres' },
                        ].map((req) => (
                          <span
                            key={req.label}
                            className={`inline-flex items-center gap-1 text-[11px] font-medium transition-colors ${
                              req.ok ? 'text-emerald-400' : 'text-slate-400'
                            }`}
                          >
                            <Check
                              className={`w-3 h-3 shrink-0 ${
                                req.ok ? 'opacity-100 text-emerald-400' : 'opacity-35'
                              }`}
                            />
                            {req.label}
                          </span>
                        ))}
                      </div>
                    )}

                    {isRegisterPasswordInvalid && (
                      <p
                        id="register-password-error"
                        role="alert"
                        className="mt-1.5 px-1 flex items-start gap-1.5 text-xs font-medium text-rose-400 leading-snug"
                      >
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{registerPasswordError}</span>
                      </p>
                    )}
                  </div>

                  {/* 4. Confirmar Contraseña */}
                  <div className="flex flex-col">
                    <div className="flex items-center justify-between px-1 mb-1.5">
                      <label
                        htmlFor="register-confirm-password"
                        className="text-xs font-semibold text-slate-300 tracking-wide"
                      >
                        Confirmar Contraseña
                      </label>
                      {isConfirmPasswordValid && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Coincide
                        </span>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        ref={confirmPasswordInputRef}
                        id="register-confirm-password"
                        type={showConfirmPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="Escribe tu contraseña de nuevo"
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value);
                          markRegisterFieldTouched('confirmPassword');
                        }}
                        onBlur={() => markRegisterFieldTouched('confirmPassword')}
                        aria-invalid={isConfirmPasswordInvalid}
                        aria-describedby={
                          isConfirmPasswordInvalid ? 'register-confirm-password-error' : undefined
                        }
                        className={getRegisterFieldClass(
                          isConfirmPasswordInvalid,
                          isConfirmPasswordValid,
                          'pr-13'
                        )}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        aria-label={
                          showConfirmPassword
                            ? 'Ocultar confirmación de contraseña'
                            : 'Mostrar confirmación de contraseña'
                        }
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition cursor-pointer p-1.5"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="w-5 h-5" />
                        ) : (
                          <Eye className="w-5 h-5" />
                        )}
                      </button>
                    </div>
                    {isConfirmPasswordInvalid && (
                      <p
                        id="register-confirm-password-error"
                        role="alert"
                        className="mt-1.5 px-1 flex items-start gap-1.5 text-xs font-medium text-rose-400 leading-snug"
                      >
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{confirmPasswordError}</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Espaciadores iguales arriba y abajo: la casilla queda justo en medio */}
                <div className="flex-1 min-h-6" />

                <div className="flex items-center justify-center gap-2.5 px-1 shrink-0">
                  <input
                    type="checkbox"
                    id="terms"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="w-4.5 h-4.5 rounded-md border-slate-700 bg-slate-900/70 text-cyan-500 focus:ring-0 cursor-pointer accent-cyan-500"
                  />
                  <label htmlFor="terms" className="text-sm font-medium text-slate-300 cursor-pointer select-none">
                    Acepto los <span className="text-cyan-400 font-semibold underline">Términos</span> y la{' '}
                    <span className="text-cyan-400 font-semibold underline">Privacidad</span>
                  </label>
                </div>

                <div className="flex-1 min-h-6" />

                {/* Botón Crear Cuenta: bloquea el registro si hay campos inválidos y enfoca el primer error */}
                <button
                  type="submit"
                  disabled={isLoading}
                  aria-disabled={!isRegisterFormValid || isLoading}
                  className={`${primaryBtnClass} ${
                    !isRegisterFormValid && !isLoading ? 'opacity-80' : ''
                  }`}
                >
                  {isLoading ? (
                    <span className="animate-spin w-5 h-5 border-2 border-slate-950 border-t-transparent rounded-full" />
                  ) : (
                    'Crear Cuenta'
                  )}
                </button>
              </form>

              {/* Enlace inferior con su propio margen */}
              <div className="w-full text-center mt-7 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setView('login');
                    resetRegisterFeedback();
                  }}
                  className="text-sm font-medium text-slate-400 hover:text-slate-200 transition cursor-pointer"
                >
                  ¿Ya tienes una cuenta? <span className="text-cyan-400 font-semibold underline ml-1">Inicia sesión</span>
                </button>
              </div>

              {/* Margen inferior proporcional */}
              <div className="flex-[0.4] min-h-6" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default PantallaIniciarSesion;
