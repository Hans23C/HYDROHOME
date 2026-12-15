import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Send,
  Zap,
  CornerUpLeft,
  X,
  Droplets,
  Gauge,
  Activity,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Fan,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  useRive,
  Layout,
  Fit,
  Alignment,
  StateMachineInputType,
  RuntimeLoader,
} from '@rive-app/react-canvas';
import { useAuth } from '../context/AuthContext';
import { ParticulasBot } from '../components/common/ParticulasBot';
import { AppleEmoji, AppleEmojiText } from '../components/common/AppleEmoji';
import { procesarConversacionNatural } from '../utils/cerebroHydroBot';

// Cargar Rive WASM localmente desde el APK para funcionar 100% offline y sin errores de red
RuntimeLoader.setWasmUrl('/assets/Animaciones/rive.wasm');

const quickReplySuggestions = [
  {
    id: 'nivel',
    emoji: '💧',
    label: 'Nivel y reserva de cisterna',
    text: '💧 Nivel y reserva de cisterna',
  },
  {
    id: 'bomba',
    emoji: '⚡',
    label: 'Estado de bomba y presión',
    text: '⚡ Estado de bomba y presión',
  },
  {
    id: 'fugas',
    emoji: '🛡️',
    label: 'Diagnóstico de fugas',
    text: '🛡️ Diagnóstico de fugas',
  },
  {
    id: 'consumo',
    emoji: '📊',
    label: 'Reporte de consumo actual',
    text: '📊 Reporte de consumo actual',
  },
  {
    id: 'tips',
    emoji: '🌱',
    label: 'Consejos para ahorrar agua',
    text: '🌱 Consejos para ahorrar agua',
  },
  {
    id: 'chiste',
    emoji: '😄',
    label: 'Cuéntame un chiste',
    text: '😄 Cuéntame un chiste',
  },
];

const REACCIONES_WHATSAPP = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

/**
 * Actualiza los TextRuns internos expuestos en bot_2.riv al español
 */
const actualizarTextosInternosRive = (riveInstance, textoEspanol) => {
  if (!riveInstance || typeof riveInstance.setTextRunValue !== 'function') return;

  const posiblesNodosTexto = [
    'text',
    'Text',
    'TEXT',
    'label',
    'Label',
    'status',
    'Status',
    'message',
    'Message',
    'Hello!',
    'Let me think',
    'Bye',
    'how can I help you?',
  ];

  posiblesNodosTexto.forEach((nodeName) => {
    try {
      riveInstance.setTextRunValue(nodeName, textoEspanol);
    } catch {
      // Ignorar si el nodo de texto no está expuesto con ese nombre
    }
  });
};

/**
 * Componente / Motor Reutilizable RiveBotPlayer
 */
export const RiveBotPlayer = ({
  mode = 'intro', // 'intro' | 'outro' | 'avatar'
  onBotReaction,
  className = 'w-full h-full',
}) => {
  const riveInputsRef = useRef([]);
  const riveRef = useRef(null);

  const isAvatar = mode === 'avatar';

  const inicializarMaquinaEstados = useCallback(
    (riveInstance) => {
      if (!riveInstance) return;
      riveRef.current = riveInstance;

      const smNames = riveInstance.stateMachineNames || [];
      if (smNames.length > 0) {
        const mainSM = smNames[0];
        riveInstance.play(mainSM);
        const inputs = riveInstance.stateMachineInputs(mainSM) || [];
        riveInputsRef.current = inputs;

        if (mode === 'intro' || mode === 'avatar') {
          inputs.forEach((input) => {
            if (input.type === StateMachineInputType.Boolean) {
              input.value = false;
            }
          });
          try {
            const vmi = riveInstance.viewModelInstance;
            const boolProp = vmi?.boolean?.('IdlyBool');
            if (boolProp) boolProp.value = false;
          } catch {
            // Ignorar si no existe ViewModelInstance
          }
          actualizarTextosInternosRive(
            riveInstance,
            '¡Hola! Toca al asistente para comenzar'
          );
        } else if (mode === 'outro') {
          inputs.forEach((input) => {
            if (input.type === StateMachineInputType.Boolean) {
              input.value = false;
            } else if (input.type === StateMachineInputType.Trigger) {
              input.fire();
            }
          });
          try {
            const vmi = riveInstance.viewModelInstance;
            const boolProp = vmi?.boolean?.('IdlyBool');
            if (boolProp) boolProp.value = false;
            const trigProp = vmi?.trigger?.('IdlyTrig');
            if (trigProp && typeof trigProp.trigger === 'function') {
              trigProp.trigger();
            }
          } catch {
            // Ignorar si no existe ViewModelInstance
          }
          try {
            const anims = riveInstance.animationNames || [];
            if (anims.includes('Text Bye')) riveInstance.play('Text Bye');
            if (anims.includes('Sleep')) riveInstance.play('Sleep');
          } catch {
            // Ignorar si las animaciones no están presentes
          }
          actualizarTextosInternosRive(riveInstance, '¡Hasta luego! 👋');
        }
      }
    },
    [mode]
  );

  const { rive, RiveComponent } = useRive({
    src: '/assets/Animaciones/bot_2.riv',
    stateMachines: 'State Machine 1',
    autoplay: true,
    autoBind: true,
    layout: new Layout({
      fit: isAvatar ? Fit.Cover : Fit.Contain,
      alignment: Alignment.Center,
    }),
  });

  useEffect(() => {
    if (!rive) return;
    inicializarMaquinaEstados(rive);
    return () => {
      try {
        rive.stop?.();
      } catch {
        // Ignorar si la instancia Rive ya fue liberada
      }
      riveInputsRef.current = [];
      riveRef.current = null;
    };
  }, [rive, inicializarMaquinaEstados]);

  const triggerBotReaction = useCallback(() => {
    const activeRive = rive || riveRef.current;
    if (!activeRive) return;

    const smNames = activeRive.stateMachineNames || [];
    const currentInputs =
      riveInputsRef.current.length > 0
        ? riveInputsRef.current
        : smNames.length > 0
        ? activeRive.stateMachineInputs(smNames[0]) || []
        : [];

    currentInputs.forEach((input) => {
      if (input.type === StateMachineInputType.Trigger) {
        input.fire();
      } else if (input.type === StateMachineInputType.Boolean) {
        input.value = mode === 'outro' ? false : true;
      }
    });

    try {
      const vmi = activeRive.viewModelInstance;
      if (vmi) {
        const boolProp = vmi.boolean?.('IdlyBool');
        if (boolProp) {
          boolProp.value = mode === 'outro' ? false : true;
        }
        const trigProp = vmi.trigger?.('IdlyTrig');
        if (trigProp && typeof trigProp.trigger === 'function') {
          trigProp.trigger();
        }
      }
    } catch {
      // Ignorar si no existe ViewModelInstance
    }

    try {
      const anims = activeRive.animationNames || [];
      if (mode === 'intro') {
        if (anims.includes('Think A')) activeRive.play('Think A');
        if (anims.includes('Text Letmethink')) activeRive.play('Text Letmethink');
        actualizarTextosInternosRive(activeRive, 'Déjame pensar...');
      } else if (mode === 'outro') {
        if (anims.includes('Text Bye')) activeRive.play('Text Bye');
        if (anims.includes('Sleep')) activeRive.play('Sleep');
        actualizarTextosInternosRive(activeRive, '¡Hasta luego! 👋');
      }
    } catch {
      // Ignorar si las animaciones no están presentes
    }

    if (onBotReaction) {
      onBotReaction();
    }
  }, [rive, mode, onBotReaction]);

  if (isAvatar) {
    return (
      <div className="w-full h-full min-w-[56px] min-h-[56px] scale-[2.85] transform-gpu pointer-events-none">
        <RiveComponent className="w-full h-full block pointer-events-none" />
      </div>
    );
  }

  return (
    <div
      onClick={triggerBotReaction}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') triggerBotReaction();
      }}
      aria-label={
        mode === 'intro'
          ? 'Toca a Kai para comenzar'
          : 'Animación de despedida de Kai'
      }
      className={className}
    >
      <div className="w-48 h-48 sm:w-52 sm:h-52 rounded-[32px] overflow-hidden mx-auto relative z-10 shadow-2xl shadow-cyan-500/25 ring-1 ring-cyan-400/30">
        <div className="w-full h-full min-w-[192px] min-h-[192px] scale-[2.45] transform-gpu pointer-events-auto cursor-pointer">
          <RiveComponent className="w-full h-full block" />
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * SISTEMA DE SELECCIÓN ALEATORIA SIN REPETICIÓN EN SESIÓN
 * ========================================================================== */

const ultimasRespuestasUsadas = {};

const seleccionarSinRepetir = (banco, categoria) => {
  if (!banco || banco.length === 0) return '';
  if (!ultimasRespuestasUsadas[categoria]) {
    ultimasRespuestasUsadas[categoria] = [];
  }
  const usadas = ultimasRespuestasUsadas[categoria];
  let disponibles = banco.filter((item) => !usadas.includes(item));

  if (disponibles.length === 0) {
    const ultima = usadas[usadas.length - 1];
    ultimasRespuestasUsadas[categoria] = ultima ? [ultima] : [];
    disponibles = banco.filter((item) => item !== ultima);
    if (disponibles.length === 0) disponibles = [...banco];
  }

  const elegida = disponibles[Math.floor(Math.random() * disponibles.length)];
  ultimasRespuestasUsadas[categoria].push(elegida);
  return elegida;
};

/* ============================================================================
 * BANCOS MASIVOS DE CONVERSACIÓN (12 A 20 VARIACIONES POR CATEGORÍA)
 * ========================================================================== */

const FRASES_SALUDO_BOT_MX = [
  '¡Qué onda! Tócame y vemos qué dudas tienes de la app 👋',
  '¡Qué tal! Dame un toque para empezar a ayudarte con tu sistema',
  '¡Hola! Pícame aquí y resolvemos cualquier duda de Hydro Home',
  '¡Buenas! Tócame para revisar tus niveles o explicarte la app 💧',
  '¡Ey, qué gusto verte! Tócame para arrancar el diagnóstico',
  '¡Quiúbole! Dame un toque y checamos cómo anda todo por acá',
  '¡Hola! ¿En qué función de la app te atoraste? Tócame para empezar',
  '¡Listo para chambear! Tócame y dime qué necesitas saber 🤖',
  '¡Qué onda! Pícale al asistente para ver tus sensores o pedir ayuda',
  '¡Bienvenido! Tócame para iniciar nuestra plática hídrica',
  '¡Hola, hola! Dame un toque y te guío paso a paso en la app',
  '¡Aquí andamos al cien! Tócame para comenzar la consulta',
  '¿Listo para checar tu agua o resolver dudas? ¡Tócame!',
  '¡Qué tal! Un toque y nos ponemos a revisar tu instalación ⚡',
  '¡Hola! Tócame para activar el modo asistente de HydroIntelligent',
];

const FRASES_PENSANDO_MX = [
  'Aguántame tantito, déjame pensar...',
  'A ver, deja le echo coco a tus datos...',
  'Dame chance, estoy analizando tus sensores...',
  '¡Órale! Déjame revisar cómo anda todo en la app...',
  'Espérame tantito, ya estoy checando la telemetría...',
  'Deja conecto las neuronas hídricas...',
  'Un segundito, deja veo qué onda con tu sistema...',
  'Aguanta las carnes, ya estoy cargando la info...',
  'Déjame echarle un ojo rápido a tu cisterna y bomba...',
  '¡Va! Deja proceso todo para darte el dato exacto...',
  'Un momento porfa, estoy sincronizando los módulos...',
  'Deja hago cuentas de tus litros y presión...',
  '¡Sale! Dame dos segundos en lo que preparo el chat...',
  'Espérame tantito, estoy leyendo los registros del ESP32...',
  'Deja me pongo trucha para responderte al cien...',
  'Analizando tuberías, niveles y manual de la app...',
  'Un instante, ya mero queda listo tu asistente...',
  '¡Órale pues! Deja cargo todas las herramientas de ayuda...',
];

const FRASES_DESPEDIDA_MX = [
  '¡Ahí nos vemos! Cuida mucho el agua 👋',
  '¡Sale vale! Aquí ando por si ocupas más ayuda con la app',
  '¡Nos vemos luego! Todo queda monitoreado al cien',
  '¡Cámara! Cualquier duda con tus sensores me echas un grito',
  '¡Hasta luego! Seguimos al pendiente de tu cisterna 💧',
  '¡Va que va! Nos vemos en la próxima consulta',
  '¡Órale pues! Que tengas un excelente día 👋',
  '¡Nos vidrios! Aquí me quedo cuidando tus tuberías',
  '¡Chido! Si te surge otra duda de la app, ya sabes dónde picarle',
  '¡Ahí estamos! Que no falte el agua en casa',
  '¡Sale pues! Me paso a retirar, cualquier cosa me llamas 🤖',
  '¡Hasta pronto! Sigue echándole un ojo a tus niveles',
  '¡Arre! Aquí me quedo en guardia por si pasa algo',
  '¡Que te vaya súper bien! Aquí sigo por si ocupas otro paro',
  '¡Nos vemos! Recuerda revisar el apartado de Incidencias si ves algo raro',
  '¡Listo calisto! Ahí nos vemos cuando necesites más ayuda',
  '¡Cuídate mucho! Yo sigo vigilando la presión de tu red ⚡',
  '¡Bye bye! Un gusto echarte la mano hoy 👋',
];

/* ============================================================================
 * WIDGETS ANIMADOS DE TELEMETRÍA Y SOPORTE DENTRO DEL CHAT
 * ========================================================================== */

const WidgetCisterna = ({ telemetry }) => {
  const pct = telemetry?.waterLevelPct ?? telemetry?.waterLevel ?? 85;
  const litros = telemetry?.liters ?? telemetry?.litersAvailable ?? 8500;
  const capacidad = telemetry?.capacityLiters ?? 10000;
  const autonomoDias = Math.max(0.5, litros / 450).toFixed(1);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mt-3 rounded-2xl bg-sky-50/90 dark:bg-slate-800/80 border border-sky-200/80 dark:border-cyan-500/25 p-3.5"
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-sky-500/15 text-sky-600 dark:text-cyan-400 flex items-center justify-center">
            <Droplets size={15} />
          </div>
          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Nivel de Cisterna
          </span>
        </div>
        <span className="text-sm font-extrabold text-sky-600 dark:text-cyan-400">
          {pct}%
        </span>
      </div>

      <div className="w-full h-3 rounded-full bg-sky-100 dark:bg-slate-900 overflow-hidden mb-2.5">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
          className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-500 to-blue-600"
        />
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300 font-medium">
        <span>
          {litros.toLocaleString()} L / {capacidad.toLocaleString()} L
        </span>
        <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold">
          ~{autonomoDias} días de reserva
        </span>
      </div>
    </motion.div>
  );
};

const WidgetBombaPresion = ({ telemetry }) => {
  const pressure = telemetry?.pressureBar ?? 2.8;
  const pumpActive = telemetry?.pumpActive ?? telemetry?.isPumpActive ?? true;
  const pressurePct = Math.min(100, Math.max(10, Math.round((pressure / 4.5) * 100)));

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mt-3 rounded-2xl bg-indigo-50/80 dark:bg-slate-800/80 border border-indigo-200/80 dark:border-indigo-500/25 p-3.5"
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Gauge size={15} />
          </div>
          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Bomba y Presión
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
          <Fan size={12} className={pumpActive ? 'animate-spin' : ''} />
          {pumpActive ? 'Activa' : 'En espera'}
        </span>
      </div>

      <div className="flex items-baseline justify-between mb-1.5">
        <span className="text-lg font-extrabold text-indigo-600 dark:text-indigo-300">
          {pressure} bar
        </span>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          Rango ideal: 2.0 – 3.5 bar
        </span>
      </div>

      <div className="w-full h-2.5 rounded-full bg-indigo-100 dark:bg-slate-900 overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pressurePct}%` }}
          transition={{ duration: 0.85, ease: 'easeOut' }}
          className="h-full rounded-full bg-gradient-to-r from-indigo-400 via-sky-500 to-cyan-400"
        />
      </div>
    </motion.div>
  );
};

const WidgetConsumoFlujo = ({ telemetry, onNavigateToHistory }) => {
  const flow = telemetry?.flowLpm ?? telemetry?.flowRateLpm ?? 0;
  const deviceCode = telemetry?.deviceCode || 'ESP32-HYDRO-9120';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mt-3 rounded-2xl bg-cyan-50/80 dark:bg-slate-800/80 border border-cyan-200/80 dark:border-cyan-500/25 p-3.5"
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
            <Activity size={15} />
          </div>
          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Flujo Instantáneo
          </span>
        </div>
        <span className="text-sm font-extrabold text-cyan-700 dark:text-cyan-300">
          {flow} L/min
        </span>
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-2.5">
        <span>Sensor: {deviceCode}</span>
        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
          En línea
        </span>
      </div>

      {onNavigateToHistory && (
        <button
          type="button"
          onClick={onNavigateToHistory}
          className="w-full flex items-center justify-center gap-1.5 text-xs font-bold py-2 px-3 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-sm hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer"
        >
          <span>Ver gráficas en Historial</span>
          <ArrowRight size={13} />
        </button>
      )}
    </motion.div>
  );
};

const WidgetDiagnosticoFugas = ({ telemetry }) => {
  const flow = telemetry?.flowLpm ?? telemetry?.flowRateLpm ?? 0;
  const pressure = telemetry?.pressureBar ?? 2.8;
  const sinFugas = !telemetry?.leakDetected && flow === 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mt-3 rounded-2xl bg-emerald-50/85 dark:bg-slate-800/80 border border-emerald-200/80 dark:border-emerald-500/25 p-3.5"
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <ShieldCheck size={15} />
          </div>
          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Escaneo de Estanqueidad
          </span>
        </div>
        <CheckCircle2 size={16} className="text-emerald-500" />
      </div>

      <div className="grid grid-cols-2 gap-2 text-[11px]">
        <div className="rounded-xl bg-white/80 dark:bg-slate-900/70 px-2.5 py-2 border border-emerald-100 dark:border-slate-700/60">
          <p className="text-slate-400 dark:text-slate-500">Flujo residual</p>
          <p className="font-bold text-slate-700 dark:text-slate-200">
            {flow} L/min
          </p>
        </div>
        <div className="rounded-xl bg-white/80 dark:bg-slate-900/70 px-2.5 py-2 border border-emerald-100 dark:border-slate-700/60">
          <p className="text-slate-400 dark:text-slate-500">Presión estable</p>
          <p className="font-bold text-slate-700 dark:text-slate-200">
            {pressure} bar
          </p>
        </div>
      </div>

      <p className="mt-2 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
        {sinFugas
          ? '✓ Tubería sellada correctamente. Sin pérdidas detectadas.'
          : '⚠ Hay flujo activo en este momento; verifica llaves abiertas.'}
      </p>
    </motion.div>
  );
};

const WidgetEcoTips = () => (
  <motion.div
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.35 }}
    className="mt-3 rounded-2xl bg-teal-50/85 dark:bg-slate-800/80 border border-teal-200/80 dark:border-teal-500/25 p-3.5"
  >
    <div className="flex items-center gap-2 mb-2">
      <div className="w-7 h-7 rounded-xl bg-teal-500/15 text-teal-600 dark:text-teal-400 flex items-center justify-center">
        <Sparkles size={15} />
      </div>
      <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
        Acciones de Ahorro Hídrico
      </span>
    </div>
    <ul className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300">
      <li className="flex items-start gap-1.5">
        <span className="text-teal-500 font-bold">•</span>
        <span>Aireadores en grifos ahorran hasta 40% por minuto.</span>
      </li>
      <li className="flex items-start gap-1.5">
        <span className="text-teal-500 font-bold">•</span>
        <span>Revisa el sapo del WC con colorante cada 3 meses.</span>
      </li>
      <li className="flex items-start gap-1.5">
        <span className="text-teal-500 font-bold">•</span>
        <span>Riega plantas al amanecer o atardecer para evitar evaporación.</span>
      </li>
    </ul>
  </motion.div>
);

/* ============================================================================
 * SUBCOMPONENTES DE LAS 4 ETAPAS Y BURBUJAS DEL CHAT
 * ========================================================================== */

const EtapaIntroBot = ({ isTransitioning, onFinishIntro }) => {
  const [fraseGlobo, setFraseGlobo] = useState(() =>
    seleccionarSinRepetir(FRASES_SALUDO_BOT_MX, 'saludo_intro')
  );
  const [yaTocado, setYaTocado] = useState(false);
  const timeoutRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const handleReaction = useCallback(() => {
    if (yaTocado) return;
    setYaTocado(true);
    setFraseGlobo(seleccionarSinRepetir(FRASES_PENSANDO_MX, 'pensando_intro'));

    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      if (onFinishIntro) onFinishIntro();
    }, 4300);
  }, [yaTocado, onFinishIntro]);

  return (
    <div
      className={`min-h-[calc(100vh-140px)] w-full relative overflow-hidden flex flex-col items-center justify-center px-6 text-center mx-auto bg-gradient-to-b from-sky-50/90 via-white to-cyan-50/80 dark:from-[#0B1726] dark:via-[#0B1726] dark:to-[#0B1726] transition-all duration-400 ${
        isTransitioning ? 'opacity-0 scale-95' : 'opacity-100 scale-100'
      }`}
    >
      {/* Resplandores radiales ambientales (sin blur GPU costoso en Android) */}
      <div
        aria-hidden="true"
        className="absolute -top-24 -left-24 w-72 h-72 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(6,182,212,0.22) 0%, rgba(6,182,212,0) 70%)' }}
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-24 -right-24 w-72 h-72 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(14,165,233,0.2) 0%, rgba(14,165,233,0) 70%)' }}
      />

      {/* Fondo de burbujas hídricas */}
      <ParticulasBot className="absolute inset-0 z-0 pointer-events-none" />

      <div className="relative z-10 flex flex-col items-center justify-center">
        {/* Globo tipo cómic con contorno rotativo multicolor */}
        <div className="relative mb-6 max-w-[290px] mx-auto">
          <div className="relative rounded-[24px] p-[2px] overflow-hidden shadow-xl shadow-cyan-500/20">
            <div className="animate-hydro-glow absolute inset-[-120%] bg-[conic-gradient(from_0deg,#38bdf8,#818cf8,#c084fc,#34d399,#38bdf8)] opacity-90" />
            <div className="relative rounded-[22px] bg-white/95 dark:bg-[#0F2234]/95 px-5 py-3.5 text-center backdrop-blur-md">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-snug">
                {fraseGlobo}
              </p>
            </div>
          </div>
          <div className="w-3.5 h-3.5 bg-white dark:bg-[#0F2234] border-r border-b border-cyan-400/50 rotate-45 mx-auto -mt-2 relative z-10" />
        </div>

        {/* Personaje Rive con recorte óptico (Viewport Masking) */}
        <RiveBotPlayer
          mode="intro"
          onBotReaction={handleReaction}
          className="flex items-center justify-center mx-auto"
        />
      </div>
    </div>
  );
};

const EtapaOutroBot = ({ onReturnHome }) => {
  const [fraseDespedida] = useState(() =>
    seleccionarSinRepetir(FRASES_DESPEDIDA_MX, 'despedida_outro')
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      if (onReturnHome) onReturnHome();
    }, 4200);
    return () => clearTimeout(timer);
  }, [onReturnHome]);

  return (
    <div className="min-h-[calc(100vh-140px)] w-full relative overflow-hidden flex flex-col items-center justify-center px-6 text-center mx-auto bg-gradient-to-b from-sky-50/90 via-white to-cyan-50/80 dark:from-[#0B1726] dark:via-[#0B1726] dark:to-[#0B1726] animate-fadeIn">
      {/* Resplandores radiales ambientales (sin blur GPU costoso en Android) */}
      <div
        aria-hidden="true"
        className="absolute -top-24 -left-24 w-72 h-72 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(6,182,212,0.22) 0%, rgba(6,182,212,0) 70%)' }}
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-24 -right-24 w-72 h-72 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(14,165,233,0.2) 0%, rgba(14,165,233,0) 70%)' }}
      />

      {/* Fondo de burbujas hídricas */}
      <ParticulasBot className="absolute inset-0 z-0 pointer-events-none" />

      <div className="relative z-10 flex flex-col items-center justify-center">
        {/* Globo tipo cómic de despedida con contorno rotativo multicolor */}
        <div className="relative mb-6 max-w-[290px] mx-auto">
          <div className="relative rounded-[24px] p-[2px] overflow-hidden shadow-xl shadow-cyan-500/20">
            <div className="animate-hydro-glow absolute inset-[-120%] bg-[conic-gradient(from_0deg,#38bdf8,#818cf8,#c084fc,#34d399,#38bdf8)] opacity-90" />
            <div className="relative rounded-[22px] bg-white/95 dark:bg-[#0F2234]/95 px-5 py-3.5 text-center backdrop-blur-md">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-snug">
                {fraseDespedida}
              </p>
            </div>
          </div>
          <div className="w-3.5 h-3.5 bg-white dark:bg-[#0F2234] border-r border-b border-cyan-400/50 rotate-45 mx-auto -mt-2 relative z-10" />
        </div>

        <RiveBotPlayer
          mode="outro"
          className="flex items-center justify-center mx-auto"
        />

        <p className="mt-6 text-xs font-medium text-slate-400 dark:text-slate-500 text-center">
          Volviendo a Inicio...
        </p>
      </div>
    </div>
  );
};

const TarjetaEncabezadoAgente = ({ onExitChat }) => (
  <div className="mt-0 flex items-center gap-3.5 p-3 rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 shadow-sm">
    <button
      type="button"
      onClick={onExitChat}
      aria-label="Despedirse y salir del chat con Kai"
      className="relative w-20 h-20 rounded-full overflow-hidden flex-shrink-0 ring-2 ring-cyan-400/50 shadow-md shadow-cyan-500/20 cursor-pointer hover:scale-105 active:scale-95 transition-transform"
    >
      <RiveBotPlayer mode="avatar" />
      <span className="absolute bottom-1 right-1 w-3.5 h-3.5 rounded-full bg-emerald-400 ring-2 ring-white dark:ring-slate-900" />
    </button>

    <div className="flex-1 min-w-0">
      <span className="block text-base font-extrabold text-slate-900 dark:text-white truncate">
        Kai
      </span>
      <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
        <span className="w-2 h-2 rounded-full bg-emerald-500" />
        <span>En línea</span>
      </div>
    </div>
  </div>
);

const IndicadorEscribiendo = () => (
  <motion.div
    initial={{ opacity: 0, y: 6 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -4 }}
    className="flex justify-start"
  >
    <div className="relative rounded-[20px] p-[1.5px] overflow-hidden shadow-md shadow-cyan-500/10">
      <div className="animate-hydro-glow absolute inset-[-150%] bg-[conic-gradient(from_0deg,#38bdf8,#818cf8,#c084fc,#34d399,#38bdf8)] opacity-85" />
      <div className="relative rounded-[18.5px] bg-white dark:bg-[#0F2234] px-4 py-3 flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-sky-400 animate-bounce [animation-delay:-0.3s]" />
        <span className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce [animation-delay:-0.15s]" />
        <span className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce" />
      </div>
    </div>
  </motion.div>
);

const BurbujaMensaje = ({
  message,
  telemetry,
  onNavigateToHistory,
  isReactionOpen,
  onOpenReactionBar,
  onCloseReactionBar,
  onSelectReaction,
  onQuoteMessage,
}) => {
  const isBot = message.sender === 'bot';
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const longPressTimerRef = useRef(null);
  const pointerStartRef = useRef({ x: 0, y: 0, active: false });
  const swipeTriggeredRef = useRef(false);

  const limpiarTimerLongPress = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => limpiarTimerLongPress();
  }, []);

  const handlePointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    pointerStartRef.current = { x: e.clientX, y: e.clientY, active: true };
    swipeTriggeredRef.current = false;
    setIsDragging(false);

    limpiarTimerLongPress();
    longPressTimerRef.current = setTimeout(() => {
      if (pointerStartRef.current.active && !swipeTriggeredRef.current) {
        onOpenReactionBar(message.id);
      }
    }, 450);
  };

  const handlePointerMove = (e) => {
    if (!pointerStartRef.current.active) return;

    const dx = e.clientX - pointerStartRef.current.x;
    const dy = Math.abs(e.clientY - pointerStartRef.current.y);

    if (dy > 14 && !swipeTriggeredRef.current) {
      limpiarTimerLongPress();
      pointerStartRef.current.active = false;
      setDragX(0);
      setIsDragging(false);
      return;
    }

    if (dx > 8) {
      limpiarTimerLongPress();
      swipeTriggeredRef.current = true;
      setIsDragging(true);
      const desplazamiento = Math.min(65, Math.max(0, dx * 0.75));
      setDragX(desplazamiento);
    }
  };

  const finalizarGesto = () => {
    limpiarTimerLongPress();
    if (pointerStartRef.current.active && dragX > 50) {
      onQuoteMessage(message);
    }
    pointerStartRef.current.active = false;
    swipeTriggeredRef.current = false;
    setIsDragging(false);
    setDragX(0);
  };

  const handleContextMenu = (e) => {
    e.preventDefault();
    limpiarTimerLongPress();
    onOpenReactionBar(message.id);
  };

  const progresoReply = Math.min(1, dragX / 50);
  const replyListo = dragX > 50;

  return (
    <div
      className={`relative flex flex-col ${isBot ? 'items-start' : 'items-end'} select-none touch-pan-y ${
        isReactionOpen ? 'z-40' : 'z-0'
      }`}
    >
      {/* Indicador circular progresivo de Swipe-to-Reply a la izquierda */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute left-1 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
          replyListo
            ? 'bg-cyan-500 text-white shadow-md shadow-cyan-500/30'
            : 'bg-slate-200/90 dark:bg-slate-700/90 text-slate-600 dark:text-slate-200'
        }`}
        style={{
          opacity: progresoReply,
          transform: `translateY(-50%) scale(${0.55 + progresoReply * 0.45})`,
        }}
      >
        <CornerUpLeft size={15} strokeWidth={2.4} />
      </div>

      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finalizarGesto}
        onPointerCancel={finalizarGesto}
        onPointerLeave={finalizarGesto}
        onContextMenu={handleContextMenu}
        style={
          dragX !== 0
            ? {
                transform: `translateX(${dragX}px)`,
              }
            : undefined
        }
        className={`relative max-w-[88%] ${
          isDragging ? '' : 'transition-transform duration-200 ease-out'
        } ${message.reaccion ? 'mb-2' : ''}`}
      >
        {/* Barra flotante estilo WhatsApp (Long-Press / Clic Derecho) */}
        <AnimatePresence>
          {isReactionOpen && (
            <motion.div
              initial={{ opacity: 0, scale: 0.85, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.85, y: 4 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              className={`absolute -top-12 ${
                isBot ? 'left-0' : 'right-0'
              } bg-white/95 dark:bg-[#1E293B]/95 backdrop-blur-md rounded-full px-3 py-1.5 shadow-xl border border-slate-200/70 dark:border-slate-700/70 flex items-center gap-2 z-50 animate-scaleIn`}
            >
              {REACCIONES_WHATSAPP.map((emoji) => {
                const activa = message.reaccion === emoji;
                return (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => onSelectReaction(message.id, emoji)}
                    aria-label={`Reaccionar con ${emoji}`}
                    className={`w-7 h-7 rounded-full flex items-center justify-center transition-transform hover:scale-125 active:scale-90 cursor-pointer ${
                      activa
                        ? 'bg-sky-100 dark:bg-cyan-500/25 ring-1 ring-sky-400/60 scale-110'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-700/70'
                    }`}
                  >
                    <AppleEmoji emoji={emoji} size={20} />
                  </button>
                );
              })}

              <span className="w-[1px] h-5 bg-slate-200 dark:bg-slate-700 mx-0.5" />

              <button
                type="button"
                onClick={() => {
                  onQuoteMessage(message);
                  onCloseReactionBar();
                }}
                aria-label="Responder mensaje"
                className="flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/70 transition-colors cursor-pointer whitespace-nowrap"
              >
                <CornerUpLeft size={13} />
                <span>Responder</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {!isBot ? (
          <div className="relative rounded-[20px] rounded-br-md bg-gradient-to-r from-sky-500 to-blue-600 text-white px-4 py-2.5 shadow-md shadow-sky-500/20">
            {message.replyTo && (
              <div className="mb-1.5 rounded-xl border-l-[3px] border-white/85 bg-white/15 px-2.5 py-1.5 text-left">
                <p className="text-[11px] font-bold text-white/95 truncate">
                  {message.replyTo.author}
                </p>
                <p className="text-[11.5px] text-white/85 line-clamp-1">
                  <AppleEmojiText text={message.replyTo.text} size={14} />
                </p>
              </div>
            )}

            <p className="text-[13.5px] leading-relaxed whitespace-pre-line select-text">
              <AppleEmojiText text={message.text} size={18} />
            </p>

            {message.reaccion && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectReaction(message.id, message.reaccion);
                }}
                title="Toca para quitar reacción"
                className="absolute -bottom-3 left-3 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-full px-1.5 py-0.5 shadow-md flex items-center justify-center z-20 hover:scale-110 transition-transform cursor-pointer"
              >
                <AppleEmoji emoji={message.reaccion} size={15} />
              </button>
            )}
          </div>
        ) : (
          <div className="relative">
            <div className="relative rounded-[22px] p-[1.5px] overflow-hidden shadow-md shadow-cyan-500/15">
              {/* Iluminación de contorno rotativa multicolor */}
              <div className="animate-hydro-glow absolute inset-[-150%] bg-[conic-gradient(from_0deg,#38bdf8,#818cf8,#c084fc,#34d399,#38bdf8)] opacity-85" />
              <div className="relative rounded-[20.5px] bg-white dark:bg-[#0F2234] px-4 py-3 text-slate-700 dark:text-slate-200">
                {message.replyTo && (
                  <div className="mb-2 rounded-xl border-l-4 border-cyan-500 bg-slate-100 dark:bg-slate-800/80 px-2.5 py-1.5 text-left">
                    <p className="text-[11px] font-bold text-cyan-600 dark:text-cyan-400 truncate">
                      {message.replyTo.author}
                    </p>
                    <p className="text-[11.5px] text-slate-600 dark:text-slate-300 line-clamp-1">
                      <AppleEmojiText text={message.replyTo.text} size={14} />
                    </p>
                  </div>
                )}

                <p className="text-[13.5px] leading-relaxed whitespace-pre-line select-text">
                  <AppleEmojiText text={message.text} size={18} />
                </p>

                {message.widgetType === 'cisterna' && (
                  <WidgetCisterna telemetry={telemetry} />
                )}
                {message.widgetType === 'bomba' && (
                  <WidgetBombaPresion telemetry={telemetry} />
                )}
                {message.widgetType === 'consumo' && (
                  <WidgetConsumoFlujo
                    telemetry={telemetry}
                    onNavigateToHistory={onNavigateToHistory}
                  />
                )}
                {message.widgetType === 'fugas' && (
                  <WidgetDiagnosticoFugas telemetry={telemetry} />
                )}
                {message.widgetType === 'tips' && <WidgetEcoTips />}
              </div>
            </div>

            {message.reaccion && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectReaction(message.id, message.reaccion);
                }}
                title="Toca para quitar reacción"
                className="absolute -bottom-3 right-3 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-full px-1.5 py-0.5 shadow-md flex items-center justify-center z-20 hover:scale-110 transition-transform cursor-pointer"
              >
                <AppleEmoji emoji={message.reaccion} size={15} />
              </button>
            )}
          </div>
        )}
      </div>

      {message.time && (
        <span
          className={`mt-1 text-[10px] text-slate-400 dark:text-slate-500 ${
            isBot ? 'pl-1' : 'pr-1'
          }`}
        >
          {message.time}
        </span>
      )}
    </div>
  );
};

/**
 * Vista Principal del Asistente Hídrico ("HydroBot IA") con Flujo Interactivo de 4 Etapas
 */
export const ChatAyudaInteligente = ({
  telemetry: telemetryProp,
  activeHouse: activeHouseProp,
  onNavigateHome,
  onNavigateToHistory,
  botStage: externalBotStage,
  setBotStage: setExternalBotStage,
}) => {
  const { activeSystem, activeEsp32Enabled, esp32Online, esp32Data } = useAuth() || {};

  const activeHouse = activeHouseProp || {
    name: activeSystem?.name || 'Casa Principal',
    capacityLiters: activeSystem?.capacity || 10000,
    deviceCode: activeSystem?.deviceId || activeSystem?.deviceCode || 'ESP32-HYDRO-9120',
  };

  const useLiveEsp32 = Boolean(activeEsp32Enabled && esp32Online);
  const rawLevel =
    useLiveEsp32 && typeof esp32Data?.level === 'number'
      ? esp32Data.level
      : (activeSystem?.level ?? 0.85);
  const waterLevelPct =
    rawLevel <= 1 ? Math.round(rawLevel * 100) : Math.round(rawLevel);
  const capacityLiters = activeHouse.capacityLiters || 10000;
  const litersAvailable = Math.round((waterLevelPct / 100) * capacityLiters);
  const isPumpActive = useLiveEsp32
    ? Boolean(esp32Data?.pumpActive)
    : Boolean(activeSystem?.pumpActive ?? false);
  const pressureBar =
    useLiveEsp32 && typeof esp32Data?.pressure === 'number'
      ? esp32Data.pressure
      : (activeSystem?.pressure ?? 2.8);
  const flowRateLpm =
    useLiveEsp32 && typeof esp32Data?.flowRate === 'number'
      ? esp32Data.flowRate
      : (activeSystem?.flowRate ?? 0);

  const telemetry = telemetryProp || {
    waterLevel: waterLevelPct,
    waterLevelPct,
    litersAvailable,
    liters: litersAvailable,
    capacityLiters,
    isPumpActive,
    pumpActive: isPumpActive,
    pressureBar,
    isValveOpen: Boolean(activeSystem?.valveOpen ?? true),
    leakDetected: Boolean(activeSystem?.leakDetected ?? false),
    flowRateLpm,
    flowLpm: flowRateLpm,
    deviceCode: activeHouse.deviceCode,
  };

  const [internalBotStage, setInternalBotStage] = useState('intro_bot');
  const [isTransitioning, setIsTransitioning] = useState(false);

  const botStage =
    externalBotStage && externalBotStage !== 'home'
      ? externalBotStage
      : internalBotStage;

  const updateBotStage = useCallback(
    (nextStage) => {
      setInternalBotStage(nextStage);
      if (setExternalBotStage) {
        setExternalBotStage(nextStage);
      }
    },
    [setExternalBotStage]
  );

  // Estado inicial vacío: el usuario siempre inicia la conversación
  const [messages, setMessages] = useState([]);
  const [contextoChat, setContextoChat] = useState({
    ultimoTema: null,
    ultimaPreguntaBot: null,
    estadoAnimoUsuario: 'neutro',
  });
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [mensajeCitado, setMensajeCitado] = useState(null);
  const [activeReactionMsgId, setActiveReactionMsgId] = useState(null);
  const [isQuickMenuOpen, setIsQuickMenuOpen] = useState(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const quickMenuContainerRef = useRef(null);
  const transitionTimeoutRef = useRef(null);
  const replyTimeoutRef = useRef(null);
  const focusTimeoutRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (botStage === 'chat') {
      scrollToBottom();
    }
  }, [messages, isTyping, botStage, mensajeCitado]);

  useEffect(() => {
    return () => {
      if (transitionTimeoutRef.current) clearTimeout(transitionTimeoutRef.current);
      if (replyTimeoutRef.current) clearTimeout(replyTimeoutRef.current);
      if (focusTimeoutRef.current) clearTimeout(focusTimeoutRef.current);
    };
  }, []);

  // Cerrar barra de reacciones o menú de consultas rápidas al tocar fuera o pulsar Escape
  useEffect(() => {
    const handlePointerDownOutside = (e) => {
      if (activeReactionMsgId !== null) {
        setActiveReactionMsgId(null);
      }
      if (
        isQuickMenuOpen &&
        quickMenuContainerRef.current &&
        !quickMenuContainerRef.current.contains(e.target)
      ) {
        setIsQuickMenuOpen(false);
      }
    };

    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setActiveReactionMsgId(null);
        setIsQuickMenuOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDownOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDownOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [activeReactionMsgId, isQuickMenuOpen]);

  const handleFinishIntro = useCallback(() => {
    setIsTransitioning(true);
    if (transitionTimeoutRef.current) clearTimeout(transitionTimeoutRef.current);
    transitionTimeoutRef.current = setTimeout(() => {
      updateBotStage('chat');
      setIsTransitioning(false);
    }, 500);
  }, [updateBotStage]);

  const handleExitChat = useCallback(() => {
    if (isTransitioning) return;
    setIsTransitioning(true);
    if (transitionTimeoutRef.current) clearTimeout(transitionTimeoutRef.current);
    transitionTimeoutRef.current = setTimeout(() => {
      updateBotStage('outro_bot');
      setIsTransitioning(false);
    }, 400);
  }, [isTransitioning, updateBotStage]);

  const handleReturnHome = useCallback(() => {
    updateBotStage('home');
    if (onNavigateHome) {
      onNavigateHome();
    }
  }, [updateBotStage, onNavigateHome]);

  const handleSelectReaction = useCallback((msgId, emoji) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? { ...m, reaccion: m.reaccion === emoji ? null : emoji }
          : m
      )
    );
    setActiveReactionMsgId(null);
  }, []);

  const handleQuoteMessage = useCallback((msg) => {
    setMensajeCitado({
      id: msg.id,
      sender: msg.sender,
      author: msg.sender === 'bot' ? 'Kai' : 'Tú',
      text: msg.text,
      topic: msg.topic || null,
    });
    setActiveReactionMsgId(null);
    if (focusTimeoutRef.current) clearTimeout(focusTimeoutRef.current);
    focusTimeoutRef.current = setTimeout(() => {
      inputRef.current?.focus();
    }, 30);
  }, []);

  const handleSendMessage = (textOverride) => {
    const messageToSend = (textOverride || inputText).trim();
    if (!messageToSend) return;

    const citaActual = mensajeCitado;
    const now = new Date();
    const baseMsgId = now.getTime();
    const timeStr = now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    const userMsg = {
      id: baseMsgId,
      sender: 'user',
      text: messageToSend,
      reaccion: null,
      replyTo: citaActual
        ? {
            id: citaActual.id,
            author: citaActual.author,
            text: citaActual.text,
          }
        : null,
      time: timeStr,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!textOverride) setInputText('');
    setMensajeCitado(null);
    setIsQuickMenuOpen(false);
    setActiveReactionMsgId(null);
    setIsTyping(true);

    if (replyTimeoutRef.current) clearTimeout(replyTimeoutRef.current);
    replyTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);

      const contextoConCita = citaActual
        ? {
            ...contextoChat,
            ultimoTema: citaActual.topic || contextoChat.ultimoTema,
            mensajeCitado: citaActual.text,
          }
        : contextoChat;

      let respuesta = procesarConversacionNatural(
        messageToSend,
        contextoConCita,
        { telemetry, activeHouse }
      );

      // Si el usuario citó un mensaje previo y su pregunta nueva fue muy abierta,
      // re-evaluamos incluyendo el texto citado para mantener coherencia directa.
      if (
        citaActual &&
        respuesta?.nextContext?.ultimoTema === 'charla_libre'
      ) {
        const respuestaContextual = procesarConversacionNatural(
          `${citaActual.text} ${messageToSend}`,
          contextoConCita,
          { telemetry, activeHouse }
        );
        if (respuestaContextual?.nextContext?.ultimoTema !== 'charla_libre') {
          respuesta = respuestaContextual;
        }
      }

      const { text: replyText, nextContext, widgetTipo } = respuesta;
      setContextoChat(nextContext);

      const botNow = new Date();
      const botMsg = {
        id: botNow.getTime() + 1,
        sender: 'bot',
        text: replyText,
        widgetType: widgetTipo,
        topic: nextContext?.ultimoTema || null,
        reaccion: null,
        time: botNow.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        }),
      };
      setMessages((prev) => [...prev, botMsg]);
    }, 1450);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 h-full w-full overflow-hidden">
      {/* ETAPA 2: Intro Bot a pantalla completa */}
      {botStage === 'intro_bot' && (
        <EtapaIntroBot
          isTransitioning={isTransitioning}
          onFinishIntro={handleFinishIntro}
        />
      )}

      {/* ETAPA 3: Interfaz de Conversación del Chat */}
      {botStage === 'chat' && (
        <div
          className={`flex flex-col flex-1 min-h-0 h-full overflow-hidden animate-fadeIn transition-all duration-400 ${
            isTransitioning
              ? 'opacity-0 scale-95 pointer-events-none'
              : 'opacity-100 scale-100'
          }`}
        >
          {/* Cabecera fija del chat (solo tarjeta compacta de Kai) */}
          <div className="flex-shrink-0 px-5 pt-3 pb-3 bg-white dark:bg-[#0B1726] z-10 border-b border-slate-100/80 dark:border-slate-800/50">
            <TarjetaEncabezadoAgente onExitChat={handleExitChat} />
          </div>

          {/* Lista de mensajes con scroll interno independiente */}
          <div className="flex-1 min-h-0 overflow-y-auto px-4 pt-12 pb-4 space-y-5 no-scrollbar bg-white dark:bg-[#0B1726] flex flex-col">
            {messages.length === 0 && !isTyping ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-8 animate-fadeIn">
                <div className="w-14 h-14 rounded-2xl bg-cyan-500/10 dark:bg-cyan-400/10 border border-cyan-500/25 shadow-lg shadow-cyan-500/15 flex items-center justify-center text-cyan-600 dark:text-cyan-400 mb-3.5">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white tracking-tight mb-1.5">
                  ¡Hola! Soy Kai
                </h3>
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400 max-w-[280px] leading-relaxed">
                  Escribe un mensaje abajo para empezar a platicar conmigo o abre el menú{' '}
                  <AppleEmoji emoji="⚡" size={15} className="mx-0.5" /> de consultas rápidas.
                </p>
              </div>
            ) : (
              <>
                {messages.map((msg) => (
                  <BurbujaMensaje
                    key={msg.id}
                    message={msg}
                    telemetry={telemetry}
                    onNavigateToHistory={onNavigateToHistory}
                    isReactionOpen={activeReactionMsgId === msg.id}
                    onOpenReactionBar={(id) => setActiveReactionMsgId(id)}
                    onCloseReactionBar={() => setActiveReactionMsgId(null)}
                    onSelectReaction={handleSelectReaction}
                    onQuoteMessage={handleQuoteMessage}
                  />
                ))}

                <AnimatePresence>{isTyping && <IndicadorEscribiendo />}</AnimatePresence>
              </>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Barra de entrada fija sobre la Bottom Navbar (despeja el notch elevado) */}
          <div
            ref={quickMenuContainerRef}
            className="relative flex-shrink-0 w-full bg-white dark:bg-[#0B1726] border-t border-slate-100 dark:border-slate-800/80 px-4 pt-2.5 pb-[calc(env(safe-area-inset-bottom,0px)+44px)] z-30"
          >
            {/* Menú desplegable de Consultas Rápidas */}
            <AnimatePresence>
              {isQuickMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.96 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  className="absolute bottom-full left-4 right-4 mb-2 rounded-2xl shadow-2xl border border-slate-200/80 dark:border-slate-700/70 bg-white/95 dark:bg-[#11192E]/95 backdrop-blur-xl p-2 z-40"
                >
                  <div className="flex items-center justify-between px-2.5 py-1.5 mb-1 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-sky-600 dark:text-cyan-400">
                      Consultas rápidas para Kai
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsQuickMenuOpen(false)}
                      aria-label="Cerrar consultas rápidas"
                      className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-1">
                    {quickReplySuggestions.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSendMessage(item.text)}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-[13px] font-medium text-slate-700 dark:text-slate-200 hover:bg-sky-50 dark:hover:bg-slate-800/80 active:scale-[0.99] transition-all cursor-pointer"
                      >
                        <span className="flex-shrink-0 flex items-center justify-center">
                          <AppleEmoji emoji={item.emoji} size={19} />
                        </span>
                        <span className="truncate">{item.label}</span>
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Vista previa de cita estilo WhatsApp */}
            <AnimatePresence>
              {mensajeCitado && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.16 }}
                  className="mb-2 border-l-4 border-cyan-500 bg-slate-100 dark:bg-slate-800/90 rounded-xl px-3 py-2 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold text-cyan-600 dark:text-cyan-400 truncate">
                      {mensajeCitado.author}
                    </p>
                    <p className="line-clamp-1 text-xs text-slate-600 dark:text-slate-300">
                      <AppleEmojiText text={mensajeCitado.text} size={14} />
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMensajeCitado(null)}
                    aria-label="Cancelar mensaje citado"
                    className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700/70 transition-colors cursor-pointer flex-shrink-0"
                  >
                    <X size={15} />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800/90 rounded-full px-4 py-2 border border-slate-200/70 dark:border-slate-700/60 shadow-sm">
              <input
                ref={inputRef}
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Escribe un mensaje para Kai..."
                className="flex-1 bg-transparent text-sm text-slate-700 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setIsQuickMenuOpen((prev) => !prev)}
                title="Mensajes rápidos"
                aria-label="Mensajes rápidos"
                aria-expanded={isQuickMenuOpen}
                className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                  isQuickMenuOpen
                    ? 'text-cyan-500 bg-cyan-500/10'
                    : 'text-slate-400 hover:text-cyan-500 dark:hover:text-cyan-400'
                }`}
              >
                <Zap size={19} strokeWidth={2} />
              </button>
              <button
                type="button"
                onClick={() => handleSendMessage()}
                disabled={!inputText.trim()}
                aria-label="Enviar mensaje"
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${
                  inputText.trim()
                    ? 'bg-gradient-to-r from-sky-400 to-blue-600 text-white shadow-md shadow-sky-500/25 active:scale-90 cursor-pointer'
                    : 'bg-sky-200/60 dark:bg-slate-700 text-white/70 dark:text-slate-500 cursor-not-allowed'
                }`}
              >
                <Send size={15} strokeWidth={2.2} className="translate-x-[0.5px]" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ETAPA 4: Outro Bot a pantalla completa */}
      {botStage === 'outro_bot' && (
        <EtapaOutroBot onReturnHome={handleReturnHome} />
      )}
    </div>
  );
};
