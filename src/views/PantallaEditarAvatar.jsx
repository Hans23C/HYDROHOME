import { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import { Camera, Check, ArrowRight, ChevronDown, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { AvatarUsuario } from '../components/common/AvatarUsuario';

// 1. Componente Modular: Squircle de Avatar con Disparador de Cámara
export const InsigniaAvatarPerfil = ({ onOpenSelector }) => {
  const { t } = useLanguage();
  return (
    <div className="flex flex-col items-center justify-center pt-1 pb-3">
      <div
        className="relative group cursor-pointer"
        onClick={onOpenSelector}
        title={t('editProfile.customizeAvatar')}
      >
        <div className="w-28 h-28 rounded-[32px] overflow-hidden shadow-xl bg-gradient-to-br from-[#07131F] via-[#0E1A29] to-[#0A2540] p-1 flex items-center justify-center relative border border-white/20 group-hover:scale-105 transition-all">
          <AvatarUsuario size="xl" className="w-full h-full rounded-[28px]" />
          {/* Overlay de Cámara translúcido idéntico al mockup */}
          <div className="absolute inset-0 bg-black/35 backdrop-blur-[1px] rounded-[30px] flex items-center justify-center transition-all group-hover:bg-black/20">
            <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-md border border-white/40 flex items-center justify-center text-white shadow-lg">
              <Camera className="w-5 h-5 stroke-[2.2]" />
            </div>
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={onOpenSelector}
        className="text-xs font-bold text-[#00C2FF] mt-2.5 hover:underline cursor-pointer flex items-center gap-1.5 transition-colors"
      >
        <Sparkles className="w-3.5 h-3.5" />
        <span>{t('editProfile.customizeAvatar')}</span>
      </button>
    </div>
  );
};

// 2. Componente Modular: Campo de Entrada Flotante Reutilizable
export const CampoEntradaFlotante = ({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  disabled = false,
  required = false,
  className = '',
  children,
}) => {
  return (
    <div className={`floating-input-box focus-within:!border-[#00C2FF] focus-within:!ring-2 focus-within:!ring-[#00C2FF]/15 ${className}`}>
      <label className="floating-input-label">{label}</label>
      {children || (
        <input
          type={type}
          required={required}
          disabled={disabled}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="w-full text-sm font-semibold text-slate-800 dark:text-slate-100 bg-transparent focus:outline-none"
        />
      )}
    </div>
  );
};

// 3. Componente Modular: Entrada de Teléfono con Bandera y Verificación
export const CampoVerificacionTelefono = ({
  countryFlag,
  phonePrefix,
  phoneNumber,
  onToggleCountry,
  onChangeNumber,
}) => {
  const { t } = useLanguage();
  return (
    <div className="floating-input-box focus-within:!border-[#00C2FF] focus-within:!ring-2 focus-within:!ring-[#00C2FF]/15 flex items-center justify-between">
      <label className="floating-input-label">{t('editProfile.phone')}</label>
      <div className="flex items-center gap-2.5 flex-1">
        <button
          type="button"
          onClick={onToggleCountry}
          className="text-lg select-none hover:scale-110 active:scale-95 transition-transform cursor-pointer"
          title="Cambiar país"
        >
          {countryFlag}
        </button>
        <span className="text-sm font-bold text-slate-500 dark:text-slate-400 select-none">
          {phonePrefix}
        </span>
        <input
          type="tel"
          value={phoneNumber}
          onChange={onChangeNumber}
          className="w-full text-sm font-semibold text-slate-800 dark:text-slate-100 bg-transparent focus:outline-none"
          placeholder="999 999 999"
        />
      </div>
      <div 
        className="w-5 h-5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0"
        title="Número verificado para alertas de agua"
      >
        <Check className="w-3.5 h-3.5 stroke-[3]" />
      </div>
    </div>
  );
};

// 4. Componente Principal de la Pantalla: PantallaEditarAvatar
export const PantallaEditarAvatar = ({
  onBack,
  onChangePassword,
  onOpenAvatarSelector,
}) => {
  const { user, activeSystem, updateUserProfile, addToast } = useAuth();
  const { t } = useLanguage();

  const parsedPhone = (() => {
    const raw = String(user?.phone || '').trim();
    if (raw.startsWith('(+1)')) {
      return { flag: '🇺🇸', prefix: '(+1)', number: raw.replace(/^\(\+1\)\s*/, '') || '999 999 999' };
    }
    if (raw.startsWith('(+52)')) {
      return { flag: '🇲🇽', prefix: '(+52)', number: raw.replace(/^\(\+52\)\s*/, '') || '722 123 4567' };
    }
    return { flag: '🇲🇽', prefix: '(+52)', number: raw || '722 123 4567' };
  })();

  const [fullName, setFullName] = useState(
    user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : 'Admin HydroHome'
  );
  const [email, setEmail] = useState(user?.email || 'admin@hydrohome.io');
  const [phonePrefix, setPhonePrefix] = useState(parsedPhone.prefix);
  const [phoneNumber, setPhoneNumber] = useState(parsedPhone.number);
  const [countryFlag, setCountryFlag] = useState(parsedPhone.flag);
  const [address, setAddress] = useState(
    user?.address || activeSystem?.address || 'Blvd. Bosques de las Lomas #402'
  );
  const [zipCode, setZipCode] = useState(user?.zipCode || '52000');
  const [stateName, setStateName] = useState(user?.stateName || 'Estado de México');
  const [password] = useState('••••••');
  const [isSaving, setIsSaving] = useState(false);
  const saveTimeoutRef = useRef(null);

  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, []);

  const toggleCountry = () => {
    if (countryFlag === '🇺🇸') {
      setCountryFlag('🇲🇽');
      setPhonePrefix('(+52)');
      setPhoneNumber('33 1234 5678');
    } else {
      setCountryFlag('🇺🇸');
      setPhonePrefix('(+1)');
      setPhoneNumber('999 999 999');
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    const cleanName = fullName.trim();
    const cleanEmail = email.trim();
    const cleanZip = zipCode.replace(/\D/g, '').slice(0, 5);
    const cleanPhone = phoneNumber.replace(/[^0-9\s-]/g, '').trim();

    if (!cleanName || cleanName.length < 2) {
      addToast?.({
        title: 'Nombre requerido',
        message: 'Ingresa tu nombre completo antes de guardar.',
        variant: 'warning',
        duration: 3200,
        force: true,
      });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      addToast?.({
        title: 'Correo no válido',
        message: 'Verifica el formato de tu correo electrónico.',
        variant: 'warning',
        duration: 3200,
        force: true,
      });
      return;
    }

    if (cleanZip && cleanZip.length < 5) {
      addToast?.({
        title: 'Código postal incompleto',
        message: 'El código postal debe tener 5 dígitos numéricos.',
        variant: 'warning',
        duration: 3200,
        force: true,
      });
      return;
    }

    setIsSaving(true);

    const parts = cleanName.split(/\s+/);
    const firstName = parts[0] || 'Usuario';
    const lastName = parts.slice(1).join(' ') || '';

    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      if (updateUserProfile) {
        updateUserProfile({
          firstName,
          lastName,
          name: cleanName,
          email: cleanEmail,
          phone: `${phonePrefix} ${cleanPhone}`.trim(),
          address: address.trim(),
          zipCode: cleanZip,
          stateName,
        });
      }

      setIsSaving(false);
      addToast({
        title: t('editProfile.savedTitle'),
        message: t('editProfile.savedMsg'),
        variant: 'success',
        duration: 4000,
      });

      onBack?.();
    }, 600);
  };

  return (
    <div className="flex-1 flex flex-col justify-between bg-white dark:bg-[#0B1726] rounded-t-[36px] p-6 sm:p-8 shadow-xl pb-[calc(env(safe-area-inset-bottom,0px)+112px)] transition-colors">
      <form onSubmit={handleSave} className="space-y-4 sm:space-y-5">
        {/* Foto de Perfil Squircle con Icono de Cámara central */}
        <InsigniaAvatarPerfil onOpenSelector={onOpenAvatarSelector} />

        {/* Campo 1: Nombre completo */}
        <CampoEntradaFlotante
          label={t('editProfile.fullName')}
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Admin HydroHome"
          required
        />

        {/* Campo 2: Correo electrónico */}
        <CampoEntradaFlotante
          label={t('editProfile.email')}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="admin@hydrohome.io"
          required
        />

        {/* Campo 3: Teléfono con bandera interactiva y check de verificación */}
        <CampoVerificacionTelefono
          countryFlag={countryFlag}
          phonePrefix={phonePrefix}
          phoneNumber={phoneNumber}
          onToggleCountry={toggleCountry}
          onChangeNumber={(e) => setPhoneNumber(e.target.value)}
        />

        {/* Campo 4: Dirección actual (Dirección del inmueble monitoreado) */}
        <CampoEntradaFlotante
          label={t('editProfile.address')}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Blvd. Bosques de las Lomas #402"
        />

        {/* Campos 5 & 6 en Fila: Código postal y Estado */}
        <div className="grid grid-cols-2 gap-3.5">
          <CampoEntradaFlotante
            label={t('editProfile.zipCode')}
            value={zipCode}
            onChange={(e) => setZipCode(e.target.value.replace(/\D/g, '').slice(0, 5))}
            placeholder="52000"
          />

          <div className="floating-input-box focus-within:!border-[#00C2FF] focus-within:!ring-2 focus-within:!ring-[#00C2FF]/15 flex items-center justify-between">
            <label className="floating-input-label">{t('editProfile.state')}</label>
            <select
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              className="w-full text-sm font-semibold text-slate-800 dark:text-slate-100 bg-transparent focus:outline-none cursor-pointer appearance-none pr-4"
            >
              <option value="Estado de México">Estado de México</option>
              <option value="CDMX">Ciudad de México</option>
              <option value="Jalisco">Jalisco</option>
              <option value="Nuevo Leon">Nuevo León</option>
              <option value="Querétaro">Querétaro</option>
              <option value="California">California</option>
              <option value="Texas">Texas</option>
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none shrink-0" />
          </div>
        </div>

        {/* Campo 7: Contraseña (Enmascarado) */}
        <div className="floating-input-box">
          <label className="floating-input-label">{t('editProfile.password')}</label>
          <input
            type="password"
            disabled
            value={password}
            className="w-full text-sm font-semibold text-slate-800 dark:text-slate-100 bg-transparent focus:outline-none tracking-widest cursor-not-allowed select-none opacity-80"
          />
        </div>

        {/* Botón Secundario: Cambiar contraseña */}
        <button
          type="button"
          onClick={onChangePassword}
          className="w-full py-3.5 px-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101F30] hover:border-[#00C2FF] dark:hover:border-[#00C2FF] flex items-center justify-center gap-2 group transition-all cursor-pointer shadow-sm active:scale-[0.99]"
        >
          <span className="font-bold text-sm text-slate-800 dark:text-white group-hover:text-[#00C2FF] dark:group-hover:text-[#00C2FF] transition-colors">
            {t('editProfile.changePassword')}
          </span>
          <ArrowRight className="w-4 h-4 text-slate-500 dark:text-slate-400 group-hover:translate-x-1 group-hover:text-[#00C2FF] transition-all" />
        </button>

        {/* Botón Principal: Guardar cambios */}
        <div className="pt-2">
          <motion.button
            whileTap={{ scale: 0.99 }}
            type="submit"
            disabled={isSaving}
            className="w-full py-4 rounded-2xl text-sm font-extrabold text-white bg-gradient-to-r from-[#00C2FF] to-[#0284C7] hover:from-[#00B4D8] hover:to-[#0369A1] active:from-[#0284C7] active:to-[#075985] transition-all shadow-lg shadow-[#00C2FF]/25 disabled:opacity-50 cursor-pointer"
          >
            {isSaving ? t('editProfile.savingChanges') : t('editProfile.saveChanges')}
          </motion.button>
        </div>
      </form>
    </div>
  );
};

export default PantallaEditarAvatar;
