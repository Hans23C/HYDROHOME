import { useState, useRef, useEffect } from 'react';
import {
  AlertCircle,
  Check,
  Cpu,
  Wifi,
  WifiOff,
  Loader2,
  Zap,
  Monitor,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { GlowingBlueBox } from '../components/common/GlowingBlueBox';
import {
  getSavedEsp32Host,
  saveEsp32Host,
  fetchEsp32Status,
  testEsp32PumpPulse,
  triggerEsp32Welcome,
} from '../services/esp32Service';

const MONTHS_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

const formatSpanishDate = (date = new Date()) =>
  `${date.getDate()} de ${MONTHS_ES[date.getMonth()]} del ${date.getFullYear()}`;

export const PantallaNuevoSistemaFlujo = ({ onFinish }) => {
  const { userSystems, linkNewSystem, addToast } = useAuth();

  const [step, setStep] = useState('form'); // 'form' | 'success'
  const [accountType, setAccountType] = useState('personal'); // 'personal' | 'negocio'

  // Datos del formulario (se conservan intactos si ocurre error de validación)
  const [systemName, setSystemName] = useState('');
  const [systemAddress, setSystemAddress] = useState('');
  const [systemEstado, setSystemEstado] = useState('');
  const [systemMunicipio, setSystemMunicipio] = useState('');
  const [systemCodigoPostal, setSystemCodigoPostal] = useState('');
  const [systemCapacity, setSystemCapacity] = useState('5000');
  const [saveSystemInfo, setSaveSystemInfo] = useState(true);

  // Módulo real de Conexión Hardware ESP32 por IP local
  const [esp32Ip, setEsp32Ip] = useState(() => getSavedEsp32Host());
  const [esp32Status, setEsp32Status] = useState('offline'); // 'offline' | 'connecting' | 'online'
  const [esp32Telemetry, setEsp32Telemetry] = useState(null);
  const [esp32ActionBusy, setEsp32ActionBusy] = useState(false);

  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorReason, setErrorReason] = useState('');
  const [addedDateText, setAddedDateText] = useState('');
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const handleTestEsp32Connection = async () => {
    if (esp32Status === 'online') {
      setEsp32Status('offline');
      setEsp32Telemetry(null);
      addToast?.({
        title: 'ESP32 Desconectado',
        message: 'Puedes editar la IP o volver a enlazar el microcontrolador.',
        variant: 'info',
        duration: 3000,
        force: true,
      });
      return;
    }

    const cleanIp = esp32Ip.trim();
    if (!cleanIp) {
      addToast?.({
        title: 'IP requerida',
        message: 'Escribe la IP local del ESP32 (ej. 192.168.1.50 o 10.222.43.77).',
        variant: 'warning',
        duration: 3500,
        force: true,
      });
      return;
    }

    saveEsp32Host(cleanIp);
    setEsp32Status('connecting');
    try {
      const data = await fetchEsp32Status(cleanIp);
      if (!isMountedRef.current) return;
      setEsp32Telemetry(data);
      setEsp32Status('online');
      addToast?.({
        title: 'ESP32 En Línea',
        message: `Enlazado con ${data.deviceId || 'HydroHome ESP32'} (${data.ip || cleanIp}).`,
        variant: 'success',
        duration: 4000,
        force: true,
      });
    } catch {
      if (!isMountedRef.current) return;
      setEsp32Telemetry(null);
      setEsp32Status('offline');
      addToast?.({
        title: 'No se pudo conectar al ESP32',
        message: `Verifica que el ESP32 y tu dispositivo estén en el mismo Wi-Fi (${cleanIp}).`,
        variant: 'warning',
        duration: 4500,
        force: true,
      });
    }
  };

  const handlePulseTest = async () => {
    if (esp32Status !== 'online' || esp32ActionBusy) return;
    setEsp32ActionBusy(true);
    try {
      const data = await testEsp32PumpPulse(esp32Ip.trim(), 3000);
      if (!isMountedRef.current) return;
      setEsp32Telemetry(data);
      addToast?.({
        title: 'Pulso de prueba 3s iniciado',
        message: 'Relay 12V activado por 3 segundos. Se apagará automáticamente.',
        variant: 'info',
        duration: 3500,
        force: true,
      });
    } catch {
      if (!isMountedRef.current) return;
      setEsp32Status('offline');
      addToast?.({
        title: 'Error al enviar pulso',
        message: 'No hubo respuesta del ESP32. Revisa la conexión Wi-Fi.',
        variant: 'warning',
        duration: 3500,
        force: true,
      });
    } finally {
      if (isMountedRef.current) setEsp32ActionBusy(false);
    }
  };

  const handleWelcomeLcd = async () => {
    if (esp32Status !== 'online') return;
    try {
      await triggerEsp32Welcome(esp32Ip.trim());
      addToast?.({
        title: 'Mensaje enviado al LCD',
        message: 'Mostrando "Bienvenidos A HYDROHOME" en la pantalla.',
        variant: 'info',
        duration: 3000,
        force: true,
      });
    } catch {
      addToast?.({
        title: 'Sin respuesta del ESP32',
        message: 'No se pudo actualizar el LCD.',
        variant: 'warning',
        duration: 3000,
        force: true,
      });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const trimmedName = systemName.trim();
    const trimmedAddress = systemAddress.trim();
    const trimmedEstado = systemEstado.trim();
    const trimmedMunicipio = systemMunicipio.trim();
    const trimmedCp = systemCodigoPostal.replace(/\D/g, '').slice(0, 5);
    const trimmedIp = esp32Ip.trim();

    if (!trimmedName || !trimmedAddress || !trimmedEstado || !trimmedMunicipio || !trimmedCp || !trimmedIp) {
      setErrorReason(
        'Completa todos los campos obligatorios: nombre, dirección, estado, municipio o alcaldía, código postal e IP del ESP32.'
      );
      setShowErrorModal(true);
      return;
    }

    if (trimmedCp.length !== 5) {
      setErrorReason('El Código Postal debe tener exactamente 5 dígitos numéricos (ej. 52600).');
      setShowErrorModal(true);
      return;
    }

    const cleanHostNoScheme = trimmedIp.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
    const isValidHost =
      /^(\d{1,3}\.){3}\d{1,3}(:\d{1,5})?$/.test(cleanHostNoScheme) ||
      /^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+(:\d{1,5})?$/.test(cleanHostNoScheme);

    if (!isValidHost) {
      setErrorReason('Ingresa una dirección IP o host local válido del ESP32 (ej. 192.168.1.50 o hydrohome.local).');
      setShowErrorModal(true);
      return;
    }

    const isDuplicateName = userSystems.some(
      (s) => (s.name || '').trim().toLowerCase() === trimmedName.toLowerCase()
    );

    if (isDuplicateName) {
      setErrorReason('Ya existe un sistema o vivienda registrado con este nombre.');
      setShowErrorModal(true);
      return;
    }

    linkNewSystem({
      name: trimmedName,
      address: trimmedAddress,
      estado: trimmedEstado,
      municipio: trimmedMunicipio,
      codigoPostal: trimmedCp,
      capacity: Number(systemCapacity) || 5000,
      deviceId: esp32Telemetry?.deviceId || `ESP32-${trimmedIp}`,
      esp32Ip: trimmedIp,
      esp32Enabled: esp32Status === 'online',
      esp32Telemetry,
      category: accountType,
      silent: true,
    });

    setAddedDateText(formatSpanishDate(new Date()));
    setStep('success');
  };

  if (step === 'success') {
    return (
      <div className="flex-1 flex flex-col bg-white dark:bg-[#0B1726] rounded-t-[36px] p-4 sm:p-6 shadow-xl pb-[calc(env(safe-area-inset-bottom,0px)+112px)] text-slate-800 dark:text-slate-100">
        <GlowingBlueBox
          isGenerating={true}
          glowColor="good"
          isIntense={true}
          className="flex-1 flex flex-col"
        >
          <div className="flex-1 flex flex-col justify-between p-6 sm:p-8">
            <div className="flex-1 flex flex-col items-center justify-center text-center max-w-md mx-auto py-4">
              {/* Imagen de Éxito */}
              <div className="w-28 h-28 rounded-full bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center mb-6 shadow-lg shadow-emerald-500/15 p-3">
                <img
                  src="/assets/images/Exito.png"
                  alt="Éxito"
                  className="w-20 h-20 object-contain drop-shadow-md"
                />
              </div>

              <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                Felicidades
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-3 leading-relaxed max-w-xs">
                ¡Regresa a tu página de Sistemas y selecciona el sistema que vas a monitorear!
              </p>

              <div className="w-full h-px bg-slate-100 dark:bg-slate-800 my-7" />

              {/* Confirmación de Fecha e IP del ESP32 */}
              <div className="space-y-2">
                <span className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-500 block">
                  FECHA
                </span>
                <p className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                  {addedDateText}
                </p>
                <p className="text-xs font-mono font-bold text-cyan-600 dark:text-cyan-400">
                  IP ESP32: {esp32Ip.trim()}
                </p>
                <span className="inline-block mt-2 px-4 py-1.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 text-xs font-extrabold">
                  Agregado con Éxito
                </span>
              </div>
            </div>

            <div className="max-w-md w-full mx-auto pt-4">
              <button
                type="button"
                onClick={onFinish}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#0E3358] to-[#0284C7] hover:from-[#0B2239] hover:to-[#0369A1] text-white font-black text-sm shadow-lg shadow-cyan-500/25 active:scale-[0.99] transition cursor-pointer"
              >
                Ir a la página
              </button>
            </div>
          </div>
        </GlowingBlueBox>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col justify-between bg-white dark:bg-[#0B1726] rounded-t-[36px] p-6 sm:p-8 shadow-xl pb-[calc(env(safe-area-inset-bottom,0px)+112px)] text-slate-800 dark:text-slate-100 relative">
      <div className="max-w-md w-full mx-auto">
        {/* Pestañas alternables: Personal / Negocio */}
        <div className="flex items-center p-1.5 rounded-2xl bg-slate-100 dark:bg-[#132235] border border-slate-200/70 dark:border-slate-800 mb-7">
          <button
            type="button"
            onClick={() => setAccountType('personal')}
            className={`flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-black transition cursor-pointer ${
              accountType === 'personal'
                ? 'bg-white dark:bg-[#0E1A29] text-cyan-600 dark:text-cyan-400 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Personal
          </button>
          <button
            type="button"
            onClick={() => setAccountType('negocio')}
            className={`flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-black transition cursor-pointer ${
              accountType === 'negocio'
                ? 'bg-white dark:bg-[#0E1A29] text-cyan-600 dark:text-cyan-400 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Negocio
          </button>
        </div>

        {/* Formulario principal */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Nombre de la Vivienda */}
          <div className="relative">
            <label className="absolute -top-2.5 left-4 px-1.5 bg-white dark:bg-[#0B1726] text-[11px] font-bold text-slate-500 dark:text-slate-400">
              {accountType === 'personal' ? 'Nombre de la Vivienda' : 'Nombre del Negocio / Sede'}
            </label>
            <input
              type="text"
              value={systemName}
              onChange={(e) => setSystemName(e.target.value)}
              placeholder={
                accountType === 'personal'
                  ? 'Ej. Casa de Campo, Depto 302'
                  : 'Ej. Restaurante Valle, Sucursal Norte'
              }
              className="w-full px-4 py-4 rounded-2xl bg-transparent border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400/70 focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition"
            />
          </div>

          {/* Dirección */}
          <div className="relative">
            <label className="absolute -top-2.5 left-4 px-1.5 bg-white dark:bg-[#0B1726] text-[11px] font-bold text-slate-500 dark:text-slate-400">
              Dirección
            </label>
            <input
              type="text"
              value={systemAddress}
              onChange={(e) => setSystemAddress(e.target.value)}
              placeholder="Ej. Av. Jacarandas #124, Jardines del Valle"
              className="w-full px-4 py-4 rounded-2xl bg-transparent border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400/70 focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition"
            />
          </div>

          {/* Estado */}
          <div className="relative">
            <label className="absolute -top-2.5 left-4 px-1.5 bg-white dark:bg-[#0B1726] text-[11px] font-bold text-slate-500 dark:text-slate-400">
              Estado
            </label>
            <input
              type="text"
              value={systemEstado}
              onChange={(e) => setSystemEstado(e.target.value)}
              placeholder="Ej. Estado de México"
              className="w-full px-4 py-4 rounded-2xl bg-transparent border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400/70 focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition"
            />
          </div>

          {/* Municipio o Alcaldía */}
          <div className="relative">
            <label className="absolute -top-2.5 left-4 px-1.5 bg-white dark:bg-[#0B1726] text-[11px] font-bold text-slate-500 dark:text-slate-400">
              Municipio o Alcaldía
            </label>
            <input
              type="text"
              value={systemMunicipio}
              onChange={(e) => setSystemMunicipio(e.target.value)}
              placeholder="Ej. Santiago Tianguistenco"
              className="w-full px-4 py-4 rounded-2xl bg-transparent border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400/70 focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition"
            />
          </div>

          {/* Código Postal */}
          <div className="relative">
            <label className="absolute -top-2.5 left-4 px-1.5 bg-white dark:bg-[#0B1726] text-[11px] font-bold text-slate-500 dark:text-slate-400">
              Código Postal
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={5}
              value={systemCodigoPostal}
              onChange={(e) =>
                setSystemCodigoPostal(e.target.value.replace(/\D/g, '').slice(0, 5))
              }
              placeholder="Ej. 52600"
              className="w-full px-4 py-4 rounded-2xl bg-transparent border border-slate-200 dark:border-slate-700 text-sm font-mono font-semibold text-slate-900 dark:text-white placeholder:text-slate-400/70 focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition"
            />
          </div>

          {/* Capacidad */}
          <div className="relative">
            <label className="absolute -top-2.5 left-4 px-1.5 bg-white dark:bg-[#0B1726] text-[11px] font-bold text-slate-500 dark:text-slate-400 z-10">
              Capacidad
            </label>
            <select
              value={systemCapacity}
              onChange={(e) => setSystemCapacity(e.target.value)}
              className="w-full px-4 py-4 rounded-2xl bg-white dark:bg-[#0B1726] border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition"
            >
              <option value="1100">1,100 L</option>
              <option value="2500">2,500 L</option>
              <option value="5000">5,000 L</option>
              <option value="10000">10,000 L</option>
              <option value="20000">20,000 L</option>
            </select>
          </div>

          {/* Módulo Real: Conexión Hardware ESP32 por Dirección IP Local */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0D1E31] border border-slate-200 dark:border-cyan-500/25 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    esp32Status === 'online'
                      ? 'bg-emerald-500/15 text-emerald-500'
                      : 'bg-cyan-500/15 text-cyan-500'
                  }`}
                >
                  <Cpu className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white leading-tight">
                    Conexión Hardware ESP32
                  </h4>
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                    {esp32Status === 'online'
                      ? esp32Telemetry?.mode === 'real'
                        ? `En línea · Bomba 12V real${esp32Telemetry?.wifiRssi != null ? ` (${esp32Telemetry.wifiRssi} dBm)` : ''}`
                        : 'En línea · Relay real + sensores simulados'
                      : esp32Status === 'connecting'
                      ? 'Verificando enlace con el ESP32...'
                      : 'Modo local · Ingresa la IP del ESP32'}
                  </p>
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-full shrink-0 ${
                  esp32Status === 'online'
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : esp32Status === 'connecting'
                    ? 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                {esp32Status === 'online' ? (
                  <Wifi className="w-3.5 h-3.5" />
                ) : esp32Status === 'connecting' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <WifiOff className="w-3.5 h-3.5" />
                )}
                <span>
                  {esp32Status === 'online'
                    ? 'En línea'
                    : esp32Status === 'connecting'
                    ? 'Conectando...'
                    : 'Sin enlace'}
                </span>
              </span>
            </div>

            <div className="space-y-2.5">
              <div>
                <label
                  htmlFor="input-esp32-ip-nuevo-sistema"
                  className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5"
                >
                  Dirección IP del ESP32
                </label>
                <input
                  id="input-esp32-ip-nuevo-sistema"
                  type="text"
                  value={esp32Ip}
                  onChange={(e) => {
                    setEsp32Ip(e.target.value);
                    if (esp32Status === 'online') {
                      setEsp32Status('offline');
                      setEsp32Telemetry(null);
                    }
                  }}
                  placeholder="Ej. 192.168.1.50 o 10.222.43.77"
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-mono bg-white dark:bg-[#07131F] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleTestEsp32Connection}
                  disabled={esp32Status === 'connecting'}
                  className={`flex-1 px-4 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer disabled:opacity-60 ${
                    esp32Status === 'online'
                      ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 hover:bg-rose-500/25'
                      : 'bg-cyan-600 text-white hover:bg-cyan-500'
                  }`}
                >
                  {esp32Status === 'connecting'
                    ? 'Conectando...'
                    : esp32Status === 'online'
                    ? 'Desconectar ESP32'
                    : 'Conectar ESP32'}
                </button>

                {esp32Status === 'online' && (
                  <button
                    type="button"
                    onClick={handlePulseTest}
                    disabled={esp32ActionBusy}
                    title="Enciende la bomba 12V por 3 segundos y la apaga automáticamente"
                    className="px-3 py-2.5 rounded-xl text-xs font-extrabold bg-amber-500/15 text-amber-600 dark:text-amber-400 hover:bg-amber-500/25 transition cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-60"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Pulso 3s</span>
                  </button>
                )}

                {esp32Status === 'online' && esp32Telemetry?.lcdEnabled && (
                  <button
                    type="button"
                    onClick={handleWelcomeLcd}
                    title="Mostrar Bienvenidos A HYDROHOME en el LCD"
                    className="px-3 py-2.5 rounded-xl text-xs font-extrabold bg-sky-500/15 text-sky-600 dark:text-sky-400 hover:bg-sky-500/25 transition cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Monitor className="w-3.5 h-3.5" />
                    <span>LCD</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Checkbox guardar información */}
          <label className="flex items-center gap-3 pt-1 cursor-pointer select-none">
            <button
              type="button"
              onClick={() => setSaveSystemInfo((prev) => !prev)}
              className={`w-5 h-5 rounded-md flex items-center justify-center border transition cursor-pointer ${
                saveSystemInfo
                  ? 'bg-cyan-500 border-cyan-500 text-white'
                  : 'border-slate-300 dark:border-slate-600 bg-transparent'
              }`}
              aria-pressed={saveSystemInfo}
            >
              {saveSystemInfo && <Check className="w-3.5 h-3.5 stroke-[3]" />}
            </button>
            <span className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300">
              Guardar información del sistema
            </span>
          </label>

          {/* Botón Agregar */}
          <div className="pt-4">
            <button
              type="submit"
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#0E3358] to-[#0284C7] hover:from-[#0B2239] hover:to-[#0369A1] text-white font-black text-sm shadow-lg shadow-cyan-500/25 active:scale-[0.99] transition cursor-pointer"
            >
              Agregar
            </button>
          </div>
        </form>
      </div>

      {/* Modal de Error Superpuesto con GlowingBlueBox en rojo */}
      {showErrorModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/65 backdrop-blur-xs">
          <div className="relative w-full max-w-xs">
            {/* Ícono circular superior fuera del overflow-hidden */}
            <div className="absolute -top-8 left-1/2 -translate-x-1/2 z-20 w-16 h-16 rounded-full bg-gradient-to-br from-[#881337] to-[#e11d48] border-4 border-white dark:border-[#0B1726] flex items-center justify-center text-white shadow-lg shadow-rose-500/30">
              <AlertCircle className="w-7 h-7" />
            </div>

            <GlowingBlueBox
              isGenerating={true}
              glowColor="excess"
              isIntense={true}
            >
              <div className="pt-12 pb-6 px-6 text-center">
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-snug">
                  Sistema no se ha podido Agregar
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2.5 leading-relaxed">
                  {errorReason ||
                    'Verifica la Dirección IP del ESP32 o el nombre de la vivienda.'}
                </p>

                <button
                  type="button"
                  onClick={() => setShowErrorModal(false)}
                  className="mt-6 w-full py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 dark:text-rose-400 font-black text-xs uppercase tracking-wider transition cursor-pointer"
                >
                  Regresar
                </button>
              </div>
            </GlowingBlueBox>
          </div>
        </div>
      )}
    </div>
  );
};

export default PantallaNuevoSistemaFlujo;
