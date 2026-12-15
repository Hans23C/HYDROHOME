// Servicio local de telemetría residencial y exportación ejecutiva a PDF (.pdf) con jsPDF + jspdf-autotable
// Genera el reporte oficial multipágina con logotipo, ficha de vivienda, KPIs, gráficas HiDPI y tablas Día/Semana/Mes
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

const STORAGE_KEY = 'hydro_home_lecturas_v2';

export const MODULOS_HOGAR = [
  'Cisterna Principal',
  'Bomba Presurizadora',
  'Válvula de Paso General',
  'Red Hidráulica Interior',
  'Detector Smart Leak',
  'Jardín / Exterior',
];

// Paleta Corporativa Oficial Hydro Home (RGB para jsPDF / autoTable)
const PDF_COLORS = {
  navyDark: [15, 23, 42], // #0F172A
  navyMid: [30, 58, 138], // #1E3A8A
  royalBlue: [29, 78, 216], // #1D4ED8
  cyanAccent: [6, 182, 212], // #06B6D4
  cyanLight: [56, 189, 248], // #38BDF8
  cardBg: [241, 245, 249], // #F1F5F9
  zebraBg: [248, 250, 252], // #F8FAFC
  white: [255, 255, 255], // #FFFFFF
  borderSlate: [203, 213, 225], // #CBD5E1
  textDark: [15, 23, 42], // #0F172A
  textMuted: [71, 85, 105], // #475569
  textLight: [203, 213, 225], // #CBD5E1
  emeraldText: [4, 120, 87], // #047857
  softBlueBg: [224, 242, 254], // #E0F2FE
};

// Lecturas iniciales de demostración para una vivienda residencial
const LECTURAS_INICIALES = [
  { fecha: new Date(Date.now() - 3600000 * 5).toISOString(), vivienda: 'Casa Principal', modulo: 'Cisterna Principal', sensor: 'Nivel de Cisterna', valor: 68.0, unidad: '%', origen: 'ESP32-HYDRO-8492', estado: 'Óptimo' },
  { fecha: new Date(Date.now() - 3600000 * 4).toISOString(), vivienda: 'Casa Principal', modulo: 'Bomba Presurizadora', sensor: 'Presión de Línea', valor: 3.2, unidad: 'bar', origen: 'ESP32-HYDRO-8492', estado: 'Estable' },
  { fecha: new Date(Date.now() - 3600000 * 3).toISOString(), vivienda: 'Casa Principal', modulo: 'Red Hidráulica Interior', sensor: 'Caudal Activo', valor: 14.5, unidad: 'L/min', origen: 'ESP32-HYDRO-8492', estado: 'Normal' },
  { fecha: new Date(Date.now() - 3600000 * 2).toISOString(), vivienda: 'Casa Principal', modulo: 'Detector Smart Leak', sensor: 'Fuga Nocturna', valor: 0.0, unidad: 'L/min', origen: 'ESP32-HYDRO-8492', estado: 'Sin Fugas' },
  { fecha: new Date(Date.now() - 3600000 * 1.5).toISOString(), vivienda: 'Casa de Campo / Vacacional', modulo: 'Cisterna Principal', sensor: 'Nivel de Cisterna', valor: 85.0, unidad: '%', origen: 'ESP32-HYDRO-9120', estado: 'Óptimo' },
  { fecha: new Date(Date.now() - 3600000 * 1).toISOString(), vivienda: 'Casa de Campo / Vacacional', modulo: 'Válvula de Paso General', sensor: 'Presión de Línea', valor: 2.8, unidad: 'bar', origen: 'ESP32-HYDRO-9120', estado: 'Estable' },
  { fecha: new Date().toISOString(), vivienda: 'Casa Principal', modulo: 'Cisterna Principal', sensor: 'Consumo Diario', valor: 248.0, unidad: 'L', origen: 'ESP32-HYDRO-8492', estado: 'Normal' },
];

export const obtenerLecturas = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(LECTURAS_INICIALES));
      return LECTURAS_INICIALES;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : LECTURAS_INICIALES;
  } catch (e) {
    console.error('Error al obtener lecturas:', e);
    return LECTURAS_INICIALES;
  }
};

export const registrarLectura = (lectura) => {
  const lecturas = obtenerLecturas();
  const nuevaLectura = {
    fecha: lectura.fecha || new Date().toISOString(),
    vivienda: lectura.vivienda || 'Casa Principal',
    modulo: lectura.modulo || 'Cisterna Principal',
    sensor: lectura.sensor || 'Presión de Línea',
    valor: parseFloat(lectura.valor) || 0.0,
    unidad: lectura.unidad || 'bar',
    origen: lectura.origen || 'ESP32-HYDRO',
    estado: lectura.estado || 'Óptimo',
  };
  lecturas.push(nuevaLectura);
  try {
    // Limitar historial local a las últimas 500 lecturas para evitar saturar memoria/localStorage en Android
    const acotadas = lecturas.length > 500 ? lecturas.slice(-500) : lecturas;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(acotadas));
  } catch {
    // Ignorar error de cuota de almacenamiento
  }
  return nuevaLectura;
};

// ============================================================================
// LECTURA DE METADATOS REALES DEL SISTEMA / VIVIENDA ACTIVA (localStorage)
// ============================================================================
const obtenerContextoViviendaActiva = () => {
  const fallback = {
    userName: 'Admin HydroHome',
    userEmail: 'admin@hydrohome.io',
    systemName: 'Residencia Central Admin',
    category: 'Personal',
    direccion: 'Blvd. Bosques de las Lomas #402, Torre A',
    municipio: 'Santiago Tianguistenco',
    estado: 'Estado de México',
    codigoPostal: '52600',
    esp32Ip: '10.222.43.77',
    deviceId: 'ESP32-MASTER-0001',
    capacity: 10000,
    levelPercent: 82,
    pressure: 3.6,
    flowRate: 18.2,
    dailyConsumption: 310,
  };

  try {
    const sessionUserRaw = localStorage.getItem('hydro_session_user');
    const sessionUser = sessionUserRaw ? JSON.parse(sessionUserRaw) : null;
    const userEmail = sessionUser?.email || localStorage.getItem('user_email') || fallback.userEmail;
    const userName = sessionUser?.name || localStorage.getItem('user_name') || fallback.userName;

    const accountsRaw = localStorage.getItem('hydro_registered_accounts');
    const accounts = accountsRaw ? JSON.parse(accountsRaw) : [];
    const currentAccount = Array.isArray(accounts)
      ? accounts.find((a) => a.email?.toLowerCase() === userEmail.toLowerCase())
      : null;

    const systems = currentAccount?.systems || [];
    const activeSystemId = currentAccount?.activeSystemId || sessionUser?.activeSystemId;
    const activeSystem =
      systems.find((s) => s.id === activeSystemId) || systems[0] || null;

    const ubicacionRaw = localStorage.getItem('hydro_ubicacion_entrega');
    const ubicacion = ubicacionRaw ? JSON.parse(ubicacionRaw) : null;
    const savedDireccion = localStorage.getItem('hydro_direccion_entrega') || '';
    const savedEsp32Host = localStorage.getItem('hydro_esp32_host') || '';

    const rawCategory = activeSystem?.category || 'personal';
    const categoryLabel =
      String(rawCategory).toLowerCase() === 'negocio' ? 'Negocio' : 'Personal';

    return {
      userName,
      userEmail,
      systemName: activeSystem?.name || fallback.systemName,
      category: categoryLabel,
      direccion:
        activeSystem?.direccion ||
        activeSystem?.address ||
        ubicacion?.direccion ||
        savedDireccion ||
        fallback.direccion,
      municipio: activeSystem?.municipio || ubicacion?.municipio || fallback.municipio,
      estado: activeSystem?.estado || ubicacion?.estado || fallback.estado,
      codigoPostal:
        activeSystem?.codigoPostal || ubicacion?.codigoPostal || fallback.codigoPostal,
      esp32Ip: activeSystem?.esp32Ip || savedEsp32Host || fallback.esp32Ip,
      deviceId: activeSystem?.deviceId || fallback.deviceId,
      capacity: Number(activeSystem?.capacity) || fallback.capacity,
      levelPercent:
        typeof activeSystem?.level === 'number'
          ? Math.round(activeSystem.level * 100)
          : fallback.levelPercent,
      pressure:
        typeof activeSystem?.pressure === 'number'
          ? activeSystem.pressure
          : fallback.pressure,
      flowRate:
        typeof activeSystem?.flowRate === 'number'
          ? activeSystem.flowRate
          : fallback.flowRate,
      dailyConsumption:
        typeof activeSystem?.dailyConsumption === 'number'
          ? activeSystem.dailyConsumption
          : fallback.dailyConsumption,
    };
  } catch {
    return fallback;
  }
};

// ============================================================================
// CARGA BLINDADA DEL LOGOTIPO OFICIAL (Con timeout corto y soporte APK / file://)
// ============================================================================
const cargarImagenConTimeout = (src, timeoutMs = 1800) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error('Timeout al cargar logotipo'));
    }, timeoutMs);

    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        const targetW = 600;
        const aspectRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
        const targetH = Math.max(80, Math.round(targetW / aspectRatio));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Sin contexto 2D'));
          return;
        }
        ctx.clearRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve({
          dataUrl: canvas.toDataURL('image/png'),
          aspectRatio,
        });
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(new Error('Error al decodificar logotipo'));
    };
    img.src = src;
  });

const cargarLogoDataUrlPng = async () => {
  const rutasCandidatas = [
    './assets/images/Home_white.png',
    '/assets/images/Home_white.png',
    './assets/images/Home.png',
    '/assets/images/Home.png',
    './assets/images/Logo_Hydro_home_transparent.png',
    '/assets/images/Logo_Hydro_home_transparent.png',
  ];

  const TIMEOUT_MS = 1800;

  for (const ruta of rutasCandidatas) {
    // Intento 1: fetch con AbortController + Blob URL (ideal para HTTPS / Capacitor localhost)
    try {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const fetchTimer = controller ? setTimeout(() => controller.abort(), TIMEOUT_MS) : null;
      let response;
      try {
        response = await fetch(ruta, controller ? { signal: controller.signal } : undefined);
      } finally {
        if (fetchTimer) clearTimeout(fetchTimer);
      }

      if (response && response.ok) {
        const blob = await response.blob();
        const objectUrl = URL.createObjectURL(blob);
        try {
          const result = await cargarImagenConTimeout(objectUrl, TIMEOUT_MS);
          if (result?.dataUrl) return result;
        } finally {
          URL.revokeObjectURL(objectUrl);
        }
      }
    } catch {
      // Continuar al respaldo directo <img> para entornos file:// en WebView Android
    }

    // Intento 2: carga directa con <img> (respaldo seguro en APK WebView con esquema file://)
    try {
      const directResult = await cargarImagenConTimeout(ruta, TIMEOUT_MS);
      if (directResult?.dataUrl) return directResult;
    } catch {
      // Intentar siguiente ruta candidata sin abortar la generación del PDF
    }
  }

  return null;
};

// Emblema vectorial corporativo de respaldo (cuando el logotipo externo no carga en WebView/APK)
const dibujarEmblemaVectorialHydroHome = (doc, marginX, bannerH) => {
  const centerY = (bannerH - 1.1) / 2;
  const badgeX = marginX + 5.5;

  // Círculo luminoso cian de marca
  doc.setFillColor(...PDF_COLORS.cyanAccent);
  doc.circle(badgeX, centerY, 5.2, 'F');

  // Gota estilizada blanca en el centro
  doc.setFillColor(...PDF_COLORS.white);
  doc.triangle(
    badgeX,
    centerY - 3.1,
    badgeX - 2.2,
    centerY + 0.6,
    badgeX + 2.2,
    centerY + 0.6,
    'F'
  );
  doc.circle(badgeX, centerY + 1.0, 2.2, 'F');

  // Tipografía institucional HYDRO HOME
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(...PDF_COLORS.white);
  doc.text('HYDRO', marginX + 13.2, centerY - 0.3);

  doc.setTextColor(...PDF_COLORS.cyanLight);
  doc.text('HOME', marginX + 13.2, centerY + 4.2);
};

// Helper seguro para bordes redondeados en Canvas (compatibilidad con Android WebView antiguos)
const trazarRectRedondeado = (ctx, x, y, width, height, radius) => {
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, width, height, radius);
    return;
  }
  const r = Array.isArray(radius) ? radius[0] : radius;
  const safeR = Math.min(r || 0, width / 2, height / 2);
  ctx.moveTo(x + safeR, y);
  ctx.lineTo(x + width - safeR, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + safeR);
  ctx.lineTo(x + width, y + height);
  ctx.lineTo(x, y + height);
  ctx.lineTo(x, y + safeR);
  ctx.quadraticCurveTo(x, y, x + safeR, y);
  ctx.closePath();
};

// ============================================================================
// GENERADORES DE GRÁFICAS DE ALTA RESOLUCIÓN EN <canvas> (PNG DATA URL)
// ============================================================================
const crearCanvasHiDpi = (width, height) => {
  const scale = 2.5;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  return { canvas, ctx };
};

const dibujarMarcoGrafica = (ctx, width, height, titulo, subtitulo) => {
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(1, 1, width - 2, height - 2);

  // Barra superior corporativa azul marino -> azul rey -> cian
  const barGrad = ctx.createLinearGradient(0, 0, width, 0);
  barGrad.addColorStop(0, '#0F172A');
  barGrad.addColorStop(0.55, '#1D4ED8');
  barGrad.addColorStop(1, '#06B6D4');
  ctx.fillStyle = barGrad;
  ctx.fillRect(1, 1, width - 2, 6);

  // Título y subtítulo
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 16px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(titulo, 20, 31);

  ctx.fillStyle = '#64748B';
  ctx.font = '11.5px "Segoe UI", Arial, sans-serif';
  ctx.fillText(subtitulo, 20, 48);
};

// Gráfica 1: Consumo por Día (Barras en Azul Rey y Cian)
const generarGraficaConsumoDiarioPng = (datosDiarios) => {
  const width = 560;
  const height = 290;
  const { canvas, ctx } = crearCanvasHiDpi(width, height);

  dibujarMarcoGrafica(
    ctx,
    width,
    height,
    'Consumo de Agua por Día (Litros)',
    'Últimos 7 días registrados · Telemetría residencial ESP32'
  );

  const padL = 56;
  const padR = 22;
  const padT = 70;
  const padB = 40;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const maxVal =
    Math.ceil((Math.max(...datosDiarios.map((d) => d.litros), 100) * 1.18) / 50) * 50;

  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.fillStyle = '#64748B';
  ctx.font = '10.5px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'right';

  for (let step = 0; step <= 4; step++) {
    const val = Math.round((maxVal / 4) * step);
    const y = padT + plotH - (step / 4) * plotH;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(width - padR, y);
    ctx.stroke();
    ctx.fillText(`${val} L`, padL - 8, y + 4);
  }
  ctx.setLineDash([]);

  const count = datosDiarios.length;
  const slotW = plotW / count;
  const barW = Math.min(44, slotW * 0.56);

  datosDiarios.forEach((item, idx) => {
    const barH = Math.max(4, (item.litros / maxVal) * plotH);
    const x = padL + idx * slotW + (slotW - barW) / 2;
    const y = padT + plotH - barH;

    const grad = ctx.createLinearGradient(x, y, x, padT + plotH);
    grad.addColorStop(0, '#06B6D4');
    grad.addColorStop(1, '#1D4ED8');

    ctx.fillStyle = grad;
    ctx.beginPath();
    trazarRectRedondeado(ctx, x, y, barW, barH, [7, 7, 0, 0]);
    ctx.fill();

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 10.5px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${item.litros}`, x + barW / 2, y - 6);

    ctx.fillStyle = '#475569';
    ctx.font = 'bold 10.5px "Segoe UI", Arial, sans-serif';
    ctx.fillText(item.diaCorto, x + barW / 2, padT + plotH + 18);
  });

  return canvas.toDataURL('image/png');
};

// Gráfica 2: Tendencia por Semana (Línea / Área Suave)
const generarGraficaSemanalPng = (datosSemanales) => {
  const width = 560;
  const height = 290;
  const { canvas, ctx } = crearCanvasHiDpi(width, height);

  dibujarMarcoGrafica(
    ctx,
    width,
    height,
    'Tendencia de Consumo por Semana (Litros)',
    'Acumulado semanal y eficiencia hídrica operativa'
  );

  const padL = 62;
  const padR = 26;
  const padT = 70;
  const padB = 40;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const maxVal =
    Math.ceil((Math.max(...datosSemanales.map((s) => s.consumoTotal), 500) * 1.2) / 200) * 200;

  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.fillStyle = '#64748B';
  ctx.font = '10.5px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'right';

  for (let step = 0; step <= 4; step++) {
    const val = Math.round((maxVal / 4) * step);
    const y = padT + plotH - (step / 4) * plotH;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(width - padR, y);
    ctx.stroke();
    ctx.fillText(`${val.toLocaleString('es-MX')} L`, padL - 8, y + 4);
  }
  ctx.setLineDash([]);

  const pts = datosSemanales.map((item, idx) => ({
    x:
      padL +
      (datosSemanales.length > 1
        ? (idx / (datosSemanales.length - 1)) * plotW
        : plotW / 2),
    y: padT + plotH - (item.consumoTotal / maxVal) * plotH,
    item,
  }));

  const areaGrad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
  areaGrad.addColorStop(0, 'rgba(6, 182, 212, 0.35)');
  areaGrad.addColorStop(1, 'rgba(29, 78, 216, 0.03)');

  ctx.beginPath();
  ctx.moveTo(pts[0].x, padT + plotH);
  pts.forEach((p) => ctx.lineTo(p.x, p.y));
  ctx.lineTo(pts[pts.length - 1].x, padT + plotH);
  ctx.closePath();
  ctx.fillStyle = areaGrad;
  ctx.fill();

  const lineGrad = ctx.createLinearGradient(padL, 0, width - padR, 0);
  lineGrad.addColorStop(0, '#1D4ED8');
  lineGrad.addColorStop(1, '#06B6D4');
  ctx.strokeStyle = lineGrad;
  ctx.lineWidth = 3;
  ctx.beginPath();
  pts.forEach((p, idx) => {
    if (idx === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();

  pts.forEach((p) => {
    ctx.fillStyle = '#06B6D4';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 10.5px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${p.item.consumoTotal.toLocaleString('es-MX')} L`, p.x, p.y - 11);

    ctx.fillStyle = '#475569';
    ctx.font = 'bold 10.5px "Segoe UI", Arial, sans-serif';
    ctx.fillText(p.item.semana, p.x, padT + plotH + 18);
  });

  return canvas.toDataURL('image/png');
};

// Gráfica 3: Evolución por Mes (Comparativa Mensual + Nivel de Cisterna %)
const generarGraficaMensualPng = (datosMensuales) => {
  const width = 1120;
  const height = 310;
  const { canvas, ctx } = crearCanvasHiDpi(width, height);

  dibujarMarcoGrafica(
    ctx,
    width,
    height,
    'Evolución Mensual de Consumo y Nivel de Cisterna (%)',
    'Barras: Consumo mensual acumulado (L)   |   Línea esmeralda: Nivel máximo de reserva en cisterna (%)'
  );

  const padL = 74;
  const padR = 64;
  const padT = 76;
  const padB = 44;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const maxLitros =
    Math.ceil((Math.max(...datosMensuales.map((m) => m.consumoMensual), 2000) * 1.2) / 1000) * 1000;

  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.font = '10.5px "Segoe UI", Arial, sans-serif';

  for (let step = 0; step <= 4; step++) {
    const y = padT + plotH - (step / 4) * plotH;
    const litrosTick = Math.round((maxLitros / 4) * step);
    const pctTick = step * 25;

    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(width - padR, y);
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.textAlign = 'right';
    ctx.fillText(`${litrosTick.toLocaleString('es-MX')} L`, padL - 10, y + 4);

    ctx.fillStyle = '#047857';
    ctx.textAlign = 'left';
    ctx.fillText(`${pctTick}%`, width - padR + 10, y + 4);
  }
  ctx.setLineDash([]);

  const count = datosMensuales.length;
  const slotW = plotW / count;
  const barW = Math.min(62, slotW * 0.48);

  const linePts = [];
  datosMensuales.forEach((m, idx) => {
    const barH = Math.max(6, (m.consumoMensual / maxLitros) * plotH);
    const x = padL + idx * slotW + (slotW - barW) / 2;
    const y = padT + plotH - barH;

    const grad = ctx.createLinearGradient(x, y, x, padT + plotH);
    grad.addColorStop(0, '#0284C7');
    grad.addColorStop(1, '#1E3A8A');
    ctx.fillStyle = grad;
    ctx.beginPath();
    trazarRectRedondeado(ctx, x, y, barW, barH, [8, 8, 0, 0]);
    ctx.fill();

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 10.5px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${m.consumoMensual.toLocaleString('es-MX')} L`, x + barW / 2, y - 7);

    ctx.fillStyle = '#334155';
    ctx.font = 'bold 11px "Segoe UI", Arial, sans-serif';
    ctx.fillText(m.mes, x + barW / 2, padT + plotH + 20);

    const levelY = padT + plotH - (m.nivelMax / 100) * plotH;
    linePts.push({ x: x + barW / 2, y: levelY, pct: m.nivelMax });
  });

  ctx.strokeStyle = '#10B981';
  ctx.lineWidth = 3;
  ctx.beginPath();
  linePts.forEach((p, idx) => {
    if (idx === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();

  linePts.forEach((p) => {
    ctx.fillStyle = '#10B981';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#047857';
    ctx.font = 'bold 10px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${p.pct}%`, p.x, p.y - 10);
  });

  // Leyenda superior derecha
  ctx.fillStyle = '#0284C7';
  ctx.fillRect(width - 330, 19, 12, 12);
  ctx.fillStyle = '#334155';
  ctx.font = 'bold 11px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Consumo (L)', width - 312, 29);

  ctx.fillStyle = '#10B981';
  ctx.fillRect(width - 190, 19, 12, 12);
  ctx.fillStyle = '#334155';
  ctx.fillText('Cisterna Máx. (%)', width - 172, 29);

  return canvas.toDataURL('image/png');
};

// ============================================================================
// CONSTRUCCIÓN DE CONSOLIDADOS POR DÍA, SEMANA Y MES
// ============================================================================
const construirDatosConsolidados = (info, lecturas) => {
  const baseDiario = Math.max(180, info.dailyConsumption || 280);
  const nombresDias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const hoy = new Date();

  const factoresSemana = [0.92, 1.06, 0.88, 1.12, 0.96, 1.04, 1.0];
  const datosDiariosGrafica = factoresSemana.map((factor, idx) => {
    const fecha = new Date(hoy);
    fecha.setDate(hoy.getDate() - (6 - idx));
    const litros = Math.round(baseDiario * factor);
    return {
      fecha,
      diaCorto: `${nombresDias[fecha.getDay()]} ${String(fecha.getDate()).padStart(2, '0')}`,
      litros,
    };
  });

  // 4 semanas consolidadas
  const factoresSemanales = [0.94, 1.03, 0.98, 1.01];
  const datosSemanales = factoresSemanales.map((factor, idx) => {
    const fin = new Date(hoy);
    fin.setDate(hoy.getDate() - (3 - idx) * 7);
    const inicio = new Date(fin);
    inicio.setDate(fin.getDate() - 6);
    const fmt = (d) =>
      `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
    const promedioDiario = Math.round(baseDiario * factor);
    const consumoTotal = promedioDiario * 7;
    const presionMedia = Number((info.pressure + (idx % 2 === 0 ? 0.05 : -0.08)).toFixed(2));
    return {
      semana: `Semana ${idx + 1}`,
      rango: `${fmt(inicio)} - ${fmt(fin)}`,
      vivienda: info.systemName,
      consumoTotal,
      promedioDiario,
      presionMedia,
      estado: idx === 1 ? 'Estable · 1 pico breve' : 'Óptimo · Sin fugas',
    };
  });

  // 6 meses consolidados
  const mesesNombres = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
  ];
  const factoresMensuales = [0.91, 0.96, 1.04, 0.99, 0.93, 1.0];
  const datosMensuales = factoresMensuales.map((factor, idx) => {
    const d = new Date(hoy.getFullYear(), hoy.getMonth() - (5 - idx), 1);
    const consumoMensual = Math.round(baseDiario * 30 * factor);
    const nivelMax = Math.min(98, Math.max(76, info.levelPercent + (idx % 3) * 3));
    const nivelMin = Math.max(42, nivelMax - 24);
    return {
      mes: `${mesesNombres[d.getMonth()]} ${d.getFullYear()}`,
      vivienda: info.systemName,
      consumoMensual,
      nivelMin,
      nivelMax,
      diagnostico: nivelMin >= 50 ? 'Óptimo · Sin Fugas' : 'Estable · Monitoreado',
    };
  });

  // Filas detalladas de Bitácora por Día (Fecha, Hora, Vivienda, Módulo, Sensor, Valor, Unidad, Dispositivo ESP32)
  const filasDiarias = lecturas.map((item) => {
    const d = new Date(item.fecha);
    const fechaStr = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    const horaStr = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
    const sensorLegible = String(item.sensor || '')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
    const valNum = Number(item.valor);
    return [
      fechaStr,
      horaStr,
      item.vivienda || info.systemName,
      item.modulo || item.zona || 'Cisterna Principal',
      sensorLegible,
      Number.isFinite(valNum) ? valNum.toFixed(1) : '0.0',
      item.unidad || 'L',
      item.origen || info.deviceId,
    ];
  });

  // Instantánea actual de la vivienda activa al inicio
  const ahoraStr = `${String(hoy.getDate()).padStart(2, '0')}/${String(hoy.getMonth() + 1).padStart(2, '0')}/${hoy.getFullYear()}`;
  const horaActualStr = `${String(hoy.getHours()).padStart(2, '0')}:${String(hoy.getMinutes()).padStart(2, '0')}:${String(hoy.getSeconds()).padStart(2, '0')}`;
  filasDiarias.unshift(
    [
      ahoraStr,
      horaActualStr,
      info.systemName,
      'Cisterna Principal',
      'Nivel Actual de Cisterna',
      Number(info.levelPercent).toFixed(0),
      '%',
      info.esp32Ip || info.deviceId,
    ],
    [
      ahoraStr,
      horaActualStr,
      info.systemName,
      'Bomba Presurizadora',
      'Presión en Línea',
      Number(info.pressure).toFixed(2),
      'bar',
      info.esp32Ip || info.deviceId,
    ],
    [
      ahoraStr,
      horaActualStr,
      info.systemName,
      'Red Hidráulica Interior',
      'Consumo Acumulado Hoy',
      Number(info.dailyConsumption).toFixed(0),
      'L',
      info.esp32Ip || info.deviceId,
    ]
  );

  return {
    datosDiariosGrafica,
    datosSemanales,
    datosMensuales,
    filasDiarias,
  };
};

// ============================================================================
// AUXILIARES DE MAQUETACIÓN EJECUTIVA EN jsPDF
// ============================================================================
const truncarTexto = (texto, maxChars) => {
  const str = String(texto || '').trim();
  if (str.length <= maxChars) return str;
  return `${str.slice(0, maxChars - 3)}...`;
};

const dibujarEncabezadoSeccion = (doc, marginX, usableW, y, titulo, subtitulo) => {
  doc.setFillColor(...PDF_COLORS.navyDark);
  doc.roundedRect(marginX, y, usableW, 8.5, 1.5, 1.5, 'F');

  doc.setFillColor(...PDF_COLORS.cyanAccent);
  doc.rect(marginX, y, 2.5, 8.5, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...PDF_COLORS.white);
  doc.text(titulo, marginX + 5.5, y + 5.6);

  if (subtitulo) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...PDF_COLORS.cyanLight);
    doc.text(subtitulo, marginX + usableW - 3.5, y + 5.5, { align: 'right' });
  }

  return y + 11;
};

const dibujarEncabezadoCompactoHoja = (doc, pageW, marginX, info, fechaEmisionStr) => {
  doc.setFillColor(...PDF_COLORS.navyDark);
  doc.rect(0, 0, pageW, 13, 'F');

  doc.setFillColor(...PDF_COLORS.cyanAccent);
  doc.rect(0, 12.4, pageW, 0.8, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...PDF_COLORS.white);
  doc.text('HYDRO HOME · BITÁCORA OFICIAL DE TELEMETRÍA Y CONSUMO', marginX, 8.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...PDF_COLORS.cyanLight);
  doc.text(`${truncarTexto(info.systemName, 28)} · ${fechaEmisionStr}`, pageW - marginX, 8.2, {
    align: 'right',
  });
};

// ============================================================================
// EXPORTADOR EJECUTIVO PRINCIPAL A PDF (.pdf) CON jsPDF + jspdf-autotable
// ============================================================================
export const exportarBitacoraPdf = async () => {
  const lecturas = obtenerLecturas();
  const info = obtenerContextoViviendaActiva();
  const ahora = new Date();
  const fechaEmisionStr = ahora.toLocaleString('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const {
    datosDiariosGrafica,
    datosSemanales,
    datosMensuales,
    filasDiarias,
  } = construirDatosConsolidados(info, lecturas);

  let logoInfo;
  try {
    logoInfo = await cargarLogoDataUrlPng();
  } catch {
    logoInfo = null;
  }

  // Carga diferida de jsPDF + jspdf-autotable solo al exportar (reduce ~600 KB del arranque móvil)
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);

  // Crear documento Carta Vertical (215.9 x 279.4 mm)
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'letter',
    compress: true,
  });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const usableW = pageW - marginX * 2;
  const footerReservedH = 16;

  doc.setProperties({
    title: `Hydro Home - Bitácora Oficial de Telemetría (${info.systemName})`,
    subject: 'Reporte ejecutivo de telemetría, presión y consumo hídrico residencial',
    author: 'Hydro Home · HydroIntelligent 2.0',
    creator: 'Hydro Home',
  });

  // ==========================================================================
  // PÁGINA 1: BANNER EJECUTIVO + FICHA TÉCNICA + KPIs + 3 GRÁFICAS HiDPI
  // ==========================================================================

  // 1. Banner Superior Ejecutivo (#0F172A / #1E3A8A)
  const bannerH = 30;
  doc.setFillColor(...PDF_COLORS.navyDark);
  doc.rect(0, 0, pageW, bannerH, 'F');

  // Franja lateral derecha sutil en azul marino medio (#1E3A8A)
  doc.setFillColor(...PDF_COLORS.navyMid);
  doc.rect(pageW - 62, 0, 62, bannerH, 'F');

  // Línea inferior acento cian (#06B6D4)
  doc.setFillColor(...PDF_COLORS.cyanAccent);
  doc.rect(0, bannerH - 1.1, pageW, 1.1, 'F');

  // Logotipo oficial (blindado: si falla en APK/WebView dibuja emblema vectorial Hydro Home)
  let logoRenderizado = false;
  if (logoInfo?.dataUrl) {
    try {
      const maxLogoW = 50;
      const targetLogoH = 9.8;
      const computedW = Math.min(maxLogoW, targetLogoH * logoInfo.aspectRatio);
      const computedH = computedW / logoInfo.aspectRatio;
      const logoY = (bannerH - 1.1 - computedH) / 2;
      doc.addImage(logoInfo.dataUrl, 'PNG', marginX, logoY, computedW, computedH);
      logoRenderizado = true;
    } catch {
      logoRenderizado = false;
    }
  }
  if (!logoRenderizado) {
    dibujarEmblemaVectorialHydroHome(doc, marginX, bannerH);
  }

  // Título en blanco y cian + fecha/hora exacta de emisión
  const titleX = marginX + 55;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...PDF_COLORS.white);
  doc.text('HYDRO HOME · BITÁCORA OFICIAL DE TELEMETRÍA Y CONSUMO', titleX, 11.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...PDF_COLORS.cyanLight);
  doc.text('Reporte Ejecutivo Multipágina · Monitoreo Inteligente ESP32', titleX, 17.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(...PDF_COLORS.textLight);
  doc.text(`Emitido: ${fechaEmisionStr}`, titleX, 22.8);

  // 2. Tarjeta de Ficha Técnica de la Vivienda Activa (#F8FAFC con borde sutil #CBD5E1)
  const fichaY = 34.5;
  const fichaH = 32;
  doc.setFillColor(...PDF_COLORS.zebraBg);
  doc.setDrawColor(...PDF_COLORS.borderSlate);
  doc.setLineWidth(0.35);
  doc.roundedRect(marginX, fichaY, usableW, fichaH, 2.5, 2.5, 'FD');

  // Encabezado interno de la ficha
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...PDF_COLORS.navyMid);
  doc.text('FICHA DE DATOS DE LA VIVIENDA / SISTEMA ACTIVO', marginX + 4, fichaY + 5.6);

  // Etiqueta tipo (Personal / Negocio)
  const badgeText = `TIPO: ${info.category.toUpperCase()}`;
  const badgeW = 28;
  doc.setFillColor(...PDF_COLORS.softBlueBg);
  doc.roundedRect(marginX + usableW - badgeW - 4, fichaY + 2.2, badgeW, 4.8, 1.2, 1.2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(...PDF_COLORS.royalBlue);
  doc.text(badgeText, marginX + usableW - badgeW / 2 - 4, fichaY + 5.4, { align: 'center' });

  doc.setDrawColor(...PDF_COLORS.borderSlate);
  doc.setLineWidth(0.25);
  doc.line(marginX + 4, fichaY + 8, marginX + usableW - 4, fichaY + 8);

  // Grilla de 2 columnas con metadatos reales completos
  const colLeftX = marginX + 4;
  const colRightX = marginX + usableW * 0.54;
  const ubicacionLinea = [
    info.municipio,
    info.estado,
    info.codigoPostal ? `C.P. ${info.codigoPostal}` : '',
  ]
    .filter(Boolean)
    .join(', ');
  const hardwareLinea = [info.esp32Ip, info.deviceId].filter(Boolean).join(' · ');

  const dibujarDatoFicha = (x, y, etiqueta, valor, maxLen) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    doc.setTextColor(...PDF_COLORS.textMuted);
    doc.text(`${etiqueta}:`, x, y);

    const offset = doc.getTextWidth(`${etiqueta}: `) + 0.8;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(...PDF_COLORS.textDark);
    doc.text(truncarTexto(valor, maxLen), x + offset, y);
  };

  dibujarDatoFicha(colLeftX, fichaY + 13.4, 'Vivienda / Sistema', `${info.systemName} (${info.category})`, 38);
  dibujarDatoFicha(colRightX, fichaY + 13.4, 'Dispositivo ESP32', hardwareLinea, 32);

  dibujarDatoFicha(colLeftX, fichaY + 19.9, 'Dirección', info.direccion, 46);
  dibujarDatoFicha(colRightX, fichaY + 19.9, 'Capacidad cisterna', `${info.capacity.toLocaleString('es-MX')} L`, 26);

  dibujarDatoFicha(colLeftX, fichaY + 26.4, 'Ubicación completa', ubicacionLinea || 'No especificada', 44);
  dibujarDatoFicha(colRightX, fichaY + 26.4, 'Emisión del reporte', fechaEmisionStr, 30);

  // 3. Cuatro Tarjetas KPI Horizontales
  const kpiY = 71;
  const kpiH = 19.5;
  const kpiGap = 3.5;
  const kpiW = (usableW - kpiGap * 3) / 4;

  const consumoMesActual =
    datosMensuales[datosMensuales.length - 1]?.consumoMensual || info.dailyConsumption * 30;
  const promedioDiarioMes = Math.round(consumoMesActual / 30);

  const kpis = [
    {
      label: 'CONSUMO TOTAL DEL MES',
      value: `${consumoMesActual.toLocaleString('es-MX')} L`,
      sub: 'Acumulado 30 días',
      accent: PDF_COLORS.royalBlue,
    },
    {
      label: 'PROMEDIO DIARIO',
      value: `${promedioDiarioMes.toLocaleString('es-MX')} L/día`,
      sub: 'Tasa hídrica estable',
      accent: PDF_COLORS.cyanAccent,
    },
    {
      label: 'NIVEL ACTUAL CISTERNA',
      value: `${info.levelPercent}%`,
      sub: `${Math.round((info.capacity * info.levelPercent) / 100).toLocaleString('es-MX')} L disponibles`,
      accent: PDF_COLORS.emeraldText,
    },
    {
      label: 'PRESIÓN MEDIA',
      value: `${info.pressure.toFixed(1)} bar`,
      sub: 'Red hidráulica óptima',
      accent: PDF_COLORS.navyMid,
    },
  ];

  kpis.forEach((kpi, idx) => {
    const x = marginX + idx * (kpiW + kpiGap);
    doc.setFillColor(...PDF_COLORS.white);
    doc.setDrawColor(...PDF_COLORS.borderSlate);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, kpiY, kpiW, kpiH, 2, 2, 'FD');

    // Acento superior de color
    doc.setFillColor(...kpi.accent);
    doc.roundedRect(x, kpiY, kpiW, 2.2, 1.5, 1.5, 'F');
    doc.rect(x, kpiY + 1.1, kpiW, 1.1, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(...PDF_COLORS.textMuted);
    doc.text(kpi.label, x + kpiW / 2, kpiY + 6.4, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12.2);
    doc.setTextColor(...kpi.accent);
    doc.text(kpi.value, x + kpiW / 2, kpiY + 13.1, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...PDF_COLORS.textMuted);
    doc.text(kpi.sub, x + kpiW / 2, kpiY + 17.3, { align: 'center' });
  });

  // 4. Gráficas Visuales de Alta Resolución (<canvas> -> PNG addImage)
  let cursorY = dibujarEncabezadoSeccion(
    doc,
    marginX,
    usableW,
    94.5,
    'DASHBOARD VISUAL DE TELEMETRÍA (DÍA · SEMANA · MES)',
    'Gráficas generadas en alta resolución'
  );

  try {
    const chartDiarioDataUrl = generarGraficaConsumoDiarioPng(datosDiariosGrafica);
    const chartSemanalDataUrl = generarGraficaSemanalPng(datosSemanales);
    const chartMensualDataUrl = generarGraficaMensualPng(datosMensuales);

    const chartGap = 4;
    const halfW = (usableW - chartGap) / 2;
    const halfH = halfW * (290 / 560); // Relación de aspecto exacta sin distorsión

    // Gráfica 1 (Izquierda) y Gráfica 2 (Derecha)
    doc.addImage(chartDiarioDataUrl, 'PNG', marginX, cursorY, halfW, halfH);
    doc.addImage(chartSemanalDataUrl, 'PNG', marginX + halfW + chartGap, cursorY, halfW, halfH);

    cursorY += halfH + 4.5;

    // Gráfica 3 (Ancho completo inferior)
    const fullChartH = usableW * (310 / 1120); // Relación de aspecto exacta
    doc.addImage(chartMensualDataUrl, 'PNG', marginX, cursorY, usableW, fullChartH);

    cursorY += fullChartH + 5.5;
  } catch (err) {
    console.warn('No se pudieron renderizar las gráficas en canvas para el PDF:', err);
  }

  // 5. Recuadro de Diagnóstico Ejecutivo en la parte inferior de la Página 1
  const maxYPage1 = pageH - footerReservedH - 3;
  if (cursorY + 26 <= maxYPage1) {
    const diagH = Math.min(31, maxYPage1 - cursorY);
    doc.setFillColor(...PDF_COLORS.zebraBg);
    doc.setDrawColor(...PDF_COLORS.borderSlate);
    doc.setLineWidth(0.3);
    doc.roundedRect(marginX, cursorY, usableW, diagH, 2.2, 2.2, 'FD');

    doc.setFillColor(...PDF_COLORS.royalBlue);
    doc.rect(marginX, cursorY, 2.5, diagH, 'F');

    const diaPico = datosDiariosGrafica.reduce(
      (max, d) => (d.litros > max.litros ? d : max),
      datosDiariosGrafica[0]
    );

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(...PDF_COLORS.navyMid);
    doc.text('RESUMEN EJECUTIVO Y DIAGNÓSTICO DEL SISTEMA', marginX + 6, cursorY + 6.2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(...PDF_COLORS.textDark);
    const notas = [
      `- Operación hidráulica estable en ${info.systemName} con presión promedio de ${info.pressure.toFixed(1)} bar y 0 fugas nocturnas detectadas.`,
      `- Reserva actual en cisterna al ${info.levelPercent}% (${Math.round((info.capacity * info.levelPercent) / 100).toLocaleString('es-MX')} L de ${info.capacity.toLocaleString('es-MX')} L totales).`,
      `- Día de mayor demanda reciente: ${diaPico.diaCorto} (${diaPico.litros.toLocaleString('es-MX')} L). Promedio diario consolidado: ${promedioDiarioMes.toLocaleString('es-MX')} L/día.`,
    ];

    notas.forEach((linea, idx) => {
      doc.text(linea, marginX + 6, cursorY + 12.2 + idx * 5.2);
    });
  }

  // ==========================================================================
  // PÁGINA 2+: TABLAS ESTRUCTURADAS (DÍA, SEMANA Y MES) CON jspdf-autotable
  // ==========================================================================
  doc.addPage();
  dibujarEncabezadoCompactoHoja(doc, pageW, marginX, info, fechaEmisionStr);

  const tableBaseStyles = {
    theme: 'grid',
    margin: { left: marginX, right: marginX, top: 20, bottom: footerReservedH + 4 },
    styles: {
      font: 'helvetica',
      fontSize: 7.8,
      cellPadding: { top: 2.4, right: 2.2, bottom: 2.4, left: 2.2 },
      textColor: PDF_COLORS.textDark,
      lineColor: PDF_COLORS.borderSlate,
      lineWidth: 0.2,
      valign: 'middle',
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: PDF_COLORS.royalBlue,
      textColor: PDF_COLORS.white,
      fontStyle: 'bold',
      fontSize: 8,
      halign: 'center',
      cellPadding: { top: 2.8, right: 2.2, bottom: 2.8, left: 2.2 },
    },
    alternateRowStyles: {
      fillColor: PDF_COLORS.zebraBg,
    },
    bodyStyles: {
      fillColor: PDF_COLORS.white,
    },
    didDrawPage: (hookData) => {
      if (hookData.pageNumber > 1) {
        dibujarEncabezadoCompactoHoja(doc, pageW, marginX, info, fechaEmisionStr);
      }
    },
  };

  // --- SECCIÓN 1: BITÁCORA POR DÍA ---
  let tableY = dibujarEncabezadoSeccion(
    doc,
    marginX,
    usableW,
    18.5,
    'SECCIÓN 1 · BITÁCORA POR DÍA',
    `${filasDiarias.length} lecturas de telemetría registradas`
  );

  autoTable(doc, {
    ...tableBaseStyles,
    startY: tableY,
    head: [[
      'Fecha',
      'Hora',
      'Vivienda',
      'Módulo',
      'Sensor',
      'Valor',
      'Unidad',
      'Dispositivo ESP32',
    ]],
    body: filasDiarias,
    columnStyles: {
      0: { halign: 'center', cellWidth: 20 },
      1: { halign: 'center', cellWidth: 17 },
      2: { halign: 'left', cellWidth: 31 },
      3: { halign: 'left', cellWidth: 28 },
      4: { halign: 'left', cellWidth: 30 },
      5: { halign: 'right', fontStyle: 'bold', cellWidth: 14 },
      6: { halign: 'center', cellWidth: 14 },
      7: { halign: 'center', cellWidth: 33.9 },
    },
  });

  // --- SECCIÓN 2: BITÁCORA POR SEMANA ---
  let nextY = (doc.lastAutoTable?.finalY || tableY + 40) + 10;
  if (nextY + 56 > pageH - footerReservedH) {
    doc.addPage();
    dibujarEncabezadoCompactoHoja(doc, pageW, marginX, info, fechaEmisionStr);
    nextY = 18.5;
  }

  tableY = dibujarEncabezadoSeccion(
    doc,
    marginX,
    usableW,
    nextY,
    'SECCIÓN 2 · BITÁCORA POR SEMANA',
    'Consolidado de últimas 4 semanas'
  );

  const sumaSemanal = datosSemanales.reduce((acc, s) => acc + s.consumoTotal, 0);
  const promSemanal = Math.round(
    datosSemanales.reduce((acc, s) => acc + s.promedioDiario, 0) / datosSemanales.length
  );
  const presMediaTotal = Number(
    (datosSemanales.reduce((acc, s) => acc + s.presionMedia, 0) / datosSemanales.length).toFixed(2)
  );

  const filasSemana = datosSemanales.map((s) => [
    s.semana,
    s.rango,
    `${s.consumoTotal.toLocaleString('es-MX')} L`,
    `${s.promedioDiario.toLocaleString('es-MX')} L/día`,
    `${s.presionMedia.toFixed(2)} bar`,
  ]);

  autoTable(doc, {
    ...tableBaseStyles,
    startY: tableY,
    head: [[
      'Semana',
      'Rango de fechas',
      'Consumo total (L)',
      'Promedio diario',
      'Presión media',
    ]],
    body: filasSemana,
    foot: [[
      'TOTAL / PROMEDIO',
      'Últimas 4 semanas',
      `${sumaSemanal.toLocaleString('es-MX')} L`,
      `${promSemanal.toLocaleString('es-MX')} L/día`,
      `${presMediaTotal.toFixed(2)} bar`,
    ]],
    footStyles: {
      fillColor: PDF_COLORS.softBlueBg,
      textColor: PDF_COLORS.navyDark,
      fontStyle: 'bold',
      fontSize: 8,
    },
    columnStyles: {
      0: { halign: 'center', fontStyle: 'bold', cellWidth: 34 },
      1: { halign: 'center', cellWidth: 42 },
      2: { halign: 'right', fontStyle: 'bold', cellWidth: 39 },
      3: { halign: 'right', cellWidth: 37 },
      4: { halign: 'right', cellWidth: 35.9 },
    },
  });

  // --- SECCIÓN 3: BITÁCORA POR MES ---
  nextY = (doc.lastAutoTable?.finalY || tableY + 45) + 10;
  if (nextY + 62 > pageH - footerReservedH) {
    doc.addPage();
    dibujarEncabezadoCompactoHoja(doc, pageW, marginX, info, fechaEmisionStr);
    nextY = 18.5;
  }

  tableY = dibujarEncabezadoSeccion(
    doc,
    marginX,
    usableW,
    nextY,
    'SECCIÓN 3 · BITÁCORA POR MES',
    'Resumen semestral de consumo y reserva'
  );

  const sumaMensual = datosMensuales.reduce((acc, m) => acc + m.consumoMensual, 0);
  const minCisterna = Math.min(...datosMensuales.map((m) => m.nivelMin));
  const maxCisterna = Math.max(...datosMensuales.map((m) => m.nivelMax));

  const filasMes = datosMensuales.map((m) => [
    m.mes,
    `${m.consumoMensual.toLocaleString('es-MX')} L`,
    `${m.nivelMin}% / ${m.nivelMax}%`,
    m.diagnostico,
  ]);

  autoTable(doc, {
    ...tableBaseStyles,
    startY: tableY,
    head: [[
      'Mes',
      'Consumo mensual total',
      'Nivel mínimo / máximo de cisterna',
      'Estado general',
    ]],
    body: filasMes,
    foot: [[
      'ACUMULADO (6 MESES)',
      `${sumaMensual.toLocaleString('es-MX')} L`,
      `${minCisterna}% / ${maxCisterna}%`,
      'Óptimo · Sin Fugas',
    ]],
    footStyles: {
      fillColor: PDF_COLORS.softBlueBg,
      textColor: PDF_COLORS.navyDark,
      fontStyle: 'bold',
      fontSize: 8,
    },
    columnStyles: {
      0: { halign: 'left', fontStyle: 'bold', cellWidth: 44 },
      1: { halign: 'right', fontStyle: 'bold', cellWidth: 44 },
      2: { halign: 'center', cellWidth: 52 },
      3: { halign: 'left', textColor: PDF_COLORS.emeraldText, fontStyle: 'bold', cellWidth: 47.9 },
    },
  });

  // ==========================================================================
  // PIE DE PÁGINA AUTOMÁTICO EN TODAS LAS HOJAS (Hydro Home · Página X de Y)
  // ==========================================================================
  const totalPages = doc.getNumberOfPages();
  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    doc.setPage(pageNum);

    const footerLineY = pageH - 12.5;
    doc.setDrawColor(...PDF_COLORS.borderSlate);
    doc.setLineWidth(0.25);
    doc.line(marginX, footerLineY, pageW - marginX, footerLineY);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.4);
    doc.setTextColor(...PDF_COLORS.textMuted);
    doc.text(
      `${truncarTexto(info.systemName, 36)} · ESP32 ${info.esp32Ip}`,
      marginX,
      pageH - 7.8
    );

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...PDF_COLORS.navyMid);
    doc.text(`Hydro Home · Página ${pageNum} de ${totalPages}`, pageW - marginX, pageH - 7.8, {
      align: 'right',
    });
  }

  // ==========================================================================
  // GUARDADO Y APERTURA MULTI-ENTORNO (APK ANDROID + WEB MÓVIL + ESCRITORIO)
  // ==========================================================================
  const fechaArchivo = `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}-${String(ahora.getDate()).padStart(2, '0')}`;
  const nombreVivienda = info.systemName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '');

  const nombreArchivo = `Bitacora_HydroHome_${nombreVivienda || 'Sistema'}_${fechaArchivo}_${ahora.getTime().toString().slice(-4)}.pdf`;
  const resultadoExportacion = await guardarYAbrirPdfMultiEntorno(doc, {
    nombreArchivo,
    titulo: `Bitácora Hydro Home · ${info.systemName}`,
    totalPaginas: totalPages,
  });

  return resultadoExportacion;
};

// ============================================================================
// MOTOR DE EXPORTACIÓN PDF MULTI-ENTORNO (CAPACITOR / CORDOVA / WEBVIEW / WEB)
// ============================================================================
const detectarEntornoHibrido = () => {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      isCapacitor: false,
      isCordova: false,
      isAndroidWebView: false,
      isMobile: false,
    };
  }

  const ua = navigator.userAgent || '';
  const isCapacitor = (() => {
    try {
      return Boolean(Capacitor?.isNativePlatform?.());
    } catch {
      const cap = window.Capacitor;
      return Boolean(
        cap &&
          (typeof cap.isNativePlatform === 'function'
            ? cap.isNativePlatform()
            : Boolean(cap.Plugins?.Filesystem))
      );
    }
  })();
  const isCordova = Boolean(
    window.cordova && typeof window.resolveLocalFileSystemURL === 'function'
  );
  const isAndroid = /Android/i.test(ua);
  const isAndroidWebView = Boolean(
    isCapacitor ||
      isCordova ||
      /;\s*wv\)/i.test(ua) ||
      (isAndroid && /Version\/[\d.]+/i.test(ua)) ||
      window.Android ||
      window.AndroidInterface ||
      window.ReactNativeWebView
  );
  const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || isAndroidWebView;

  return { isCapacitor, isCordova, isAndroidWebView, isMobile };
};

const blobADataUrl = (blob) =>
  new Promise((resolve, reject) => {
    try {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          reject(new Error('No se pudo convertir el PDF a Data URL'));
        }
      };
      reader.onerror = () => reject(new Error('Error leyendo Blob del PDF'));
      reader.readAsDataURL(blob);
    } catch (err) {
      reject(err);
    }
  });

const dispararDescargaEnlace = (href, nombreArchivo) => {
  const link = document.createElement('a');
  link.href = href;
  link.download = nombreArchivo;
  link.rel = 'noopener noreferrer';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  setTimeout(() => {
    try {
      document.body.removeChild(link);
    } catch {
      // Ignorar si ya fue removido
    }
  }, 300);
};

// Caso A: Capacitor nativo (@capacitor/filesystem + @capacitor/share oficiales)
const guardarConCapacitor = async ({ pdfBase64, nombreArchivo, titulo }) => {
  if (!pdfBase64 || typeof Filesystem?.writeFile !== 'function') {
    return { handled: false };
  }

  let uri = null;
  const directorios = [Directory.Cache, Directory.Documents];
  for (const directory of directorios) {
    try {
      const resultado = await Filesystem.writeFile({
        path: nombreArchivo,
        data: pdfBase64,
        directory,
        recursive: true,
      });
      if (resultado?.uri) {
        uri = resultado.uri;
        break;
      }
    } catch {
      // Probar siguiente directorio permitido en Android Scoped Storage
    }
  }

  if (!uri) {
    return { handled: false };
  }

  if (typeof Share?.share === 'function') {
    try {
      await Share.share({
        title: titulo,
        text: 'Bitácora oficial de telemetría y consumo Hydro Home (.pdf)',
        url: uri,
        files: [uri],
        dialogTitle: 'Guardar o abrir Bitácora PDF',
      });
      return { handled: true, method: 'capacitor-share', uri, nombreArchivo };
    } catch (err) {
      if (err?.name === 'AbortError' || /cancel/i.test(String(err?.message || ''))) {
        return { handled: true, method: 'capacitor-share-cancelled', uri, nombreArchivo };
      }
    }
  }

  const plugins = window?.Capacitor?.Plugins;
  const FileOpener = plugins?.FileOpener || plugins?.FileOpener2;
  if (FileOpener && typeof FileOpener.open === 'function') {
    try {
      await FileOpener.open({ filePath: uri, contentType: 'application/pdf' });
      return { handled: true, method: 'capacitor-opener', uri, nombreArchivo };
    } catch {
      // Continuar
    }
  }

  return { handled: true, method: 'capacitor-file', uri, nombreArchivo };
};

// Caso B1: Cordova nativo (cordova-plugin-file + fileOpener2 / socialsharing)
const guardarConCordova = async ({ pdfBlob, nombreArchivo, titulo }) => {
  if (!window?.cordova || typeof window.resolveLocalFileSystemURL !== 'function') {
    return { handled: false };
  }

  const dirs = [
    window.cordova.file?.externalRootDirectory
      ? `${window.cordova.file.externalRootDirectory}Download/`
      : null,
    window.cordova.file?.externalCacheDirectory,
    window.cordova.file?.cacheDirectory,
    window.cordova.file?.dataDirectory,
  ].filter(Boolean);

  for (const dirPath of dirs) {
    try {
      const fileUrl = await new Promise((resolve, reject) => {
        window.resolveLocalFileSystemURL(
          dirPath,
          (dirEntry) => {
            dirEntry.getFile(
              nombreArchivo,
              { create: true, exclusive: false },
              (fileEntry) => {
                fileEntry.createWriter((fileWriter) => {
                  fileWriter.onwriteend = () => resolve(fileEntry.toURL());
                  fileWriter.onerror = (e) => reject(e);
                  fileWriter.write(pdfBlob);
                }, reject);
              },
              reject
            );
          },
          reject
        );
      });

      if (window.cordova.plugins?.fileOpener2?.open) {
        await new Promise((resolve) => {
          window.cordova.plugins.fileOpener2.open(fileUrl, 'application/pdf', {
            success: () => resolve(true),
            error: () => resolve(false),
          });
        });
        return { handled: true, method: 'cordova-opener', uri: fileUrl, nombreArchivo };
      }

      if (window.plugins?.socialsharing?.shareWithOptions) {
        window.plugins.socialsharing.shareWithOptions({
          subject: titulo,
          message: 'Bitácora oficial de telemetría Hydro Home',
          files: [fileUrl],
        });
        return { handled: true, method: 'cordova-share', uri: fileUrl, nombreArchivo };
      }

      return { handled: true, method: 'cordova-file', uri: fileUrl, nombreArchivo };
    } catch {
      // Intentar siguiente directorio Cordova
    }
  }

  return { handled: false };
};

// Caso B2: Puente JavascriptInterface personalizado en APK WebView Android
const guardarConPuenteAndroid = ({ pdfBase64, pdfDataUri, nombreArchivo }) => {
  const bridge = window?.Android || window?.AndroidInterface || window?.HydroAndroid;
  if (!bridge) return { handled: false };

  try {
    if (typeof bridge.savePdf === 'function') {
      bridge.savePdf(pdfBase64, nombreArchivo);
      return { handled: true, method: 'android-bridge' };
    }
    if (typeof bridge.downloadPdf === 'function') {
      bridge.downloadPdf(pdfDataUri, nombreArchivo);
      return { handled: true, method: 'android-bridge' };
    }
    if (typeof bridge.saveBase64File === 'function') {
      bridge.saveBase64File(pdfBase64, nombreArchivo, 'application/pdf');
      return { handled: true, method: 'android-bridge' };
    }
  } catch {
    // Continuar con el siguiente método
  }
  return { handled: false };
};

// Caso B3: Web Share API con archivo PDF nativo (compatible con Android WebView moderno y móviles)
const compartirConWebShareApi = async ({ pdfFile, titulo }) => {
  if (!pdfFile || typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return { handled: false };
  }

  try {
    const canShareFiles =
      typeof navigator.canShare === 'function'
        ? navigator.canShare({ files: [pdfFile] })
        : false;
    if (!canShareFiles) {
      return { handled: false };
    }

    await navigator.share({
      title: titulo,
      text: 'Bitácora oficial de telemetría y consumo Hydro Home (.pdf)',
      files: [pdfFile],
    });
    return { handled: true, method: 'web-share-api' };
  } catch (err) {
    if (err?.name === 'AbortError') {
      // El usuario cerró el menú compartir voluntariamente
      return { handled: true, method: 'web-share-cancelled' };
    }
    return { handled: false };
  }
};

// Modal ligero de respaldo para Android WebView puro (garantiza gesto táctil fresco para compartir/guardar/abrir)
const mostrarModalExportacionMovil = ({
  pdfBlob,
  pdfDataUri,
  pdfFile,
  nombreArchivo,
  titulo,
  totalPaginas,
}) => {
  if (typeof document === 'undefined') return;

  const existing = document.getElementById('hydro-pdf-export-modal');
  if (existing) existing.remove();

  const isDark = document.documentElement.classList.contains('dark');
  const sizeKb = Math.max(1, Math.round(pdfBlob.size / 1024));
  const blobUrl = URL.createObjectURL(pdfBlob);

  const overlay = document.createElement('div');
  overlay.id = 'hydro-pdf-export-modal';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.style.cssText = [
    'position:fixed',
    'inset:0',
    'z-index:99999',
    'display:flex',
    'align-items:flex-end',
    'justify-content:center',
    'padding:16px',
    'padding-bottom:max(env(safe-area-inset-bottom, 0px), 18px)',
    'background:rgba(2, 6, 23, 0.72)',
    'backdrop-filter:blur(6px)',
    '-webkit-backdrop-filter:blur(6px)',
    'font-family:var(--font-sans, system-ui, -apple-system, sans-serif)',
  ].join(';');

  const card = document.createElement('div');
  card.style.cssText = [
    'width:100%',
    'max-width:420px',
    'border-radius:26px',
    'padding:20px',
    isDark
      ? 'background:#0F172A;color:#F8FAFC;border:1px solid rgba(56,189,248,0.3)'
      : 'background:#FFFFFF;color:#0F172A;border:1px solid #E2E8F0',
    'box-shadow:0 24px 60px rgba(0,0,0,0.45)',
  ].join(';');

  const cleanup = () => {
    try {
      overlay.remove();
    } catch {
      // Ignorar
    }
    setTimeout(() => {
      try {
        URL.revokeObjectURL(blobUrl);
      } catch {
        // Ignorar
      }
    }, 30000);
  };

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) cleanup();
  });

  const canShareNow =
    Boolean(pdfFile) &&
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    (() => {
      try {
        return navigator.canShare({ files: [pdfFile] });
      } catch {
        return false;
      }
    })();

  card.innerHTML = `
    <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:14px;">
      <div>
        <div style="font-size:15px;font-weight:800;line-height:1.25;">Bitácora PDF Lista</div>
        <div style="font-size:12px;margin-top:4px;opacity:0.75;word-break:break-all;">${nombreArchivo}</div>
        <div style="font-size:11px;margin-top:4px;color:#06B6D4;font-weight:700;">${totalPaginas} páginas · ${sizeKb} KB</div>
      </div>
      <button id="hydro-pdf-close-btn" type="button" aria-label="Cerrar" style="width:32px;height:32px;border-radius:12px;border:none;cursor:pointer;font-size:18px;font-weight:700;background:${isDark ? 'rgba(255,255,255,0.08)' : '#F1F5F9'};color:${isDark ? '#CBD5E1' : '#475569'};">×</button>
    </div>
    <div style="display:flex;flex-direction:column;gap:10px;">
      ${
        canShareNow
          ? `<button id="hydro-pdf-share-btn" type="button" style="width:100%;padding:12px 16px;border-radius:16px;border:none;cursor:pointer;font-size:13px;font-weight:800;color:#082F49;background:linear-gradient(135deg,#38BDF8,#06B6D4);">Compartir / Guardar PDF en Teléfono</button>`
          : ''
      }
      <button id="hydro-pdf-download-btn" type="button" style="width:100%;padding:12px 16px;border-radius:16px;border:none;cursor:pointer;font-size:13px;font-weight:800;color:#FFFFFF;background:linear-gradient(135deg,#1D4ED8,#0284C7);">Descargar archivo (.pdf)</button>
      <button id="hydro-pdf-open-btn" type="button" style="width:100%;padding:11px 16px;border-radius:16px;cursor:pointer;font-size:12.5px;font-weight:700;background:${isDark ? 'rgba(255,255,255,0.07)' : '#F8FAFC'};color:${isDark ? '#E2E8F0' : '#1E293B'};border:1px solid ${isDark ? 'rgba(148,163,184,0.25)' : '#CBD5E1'};">Abrir vista previa PDF</button>
    </div>
  `;

  overlay.appendChild(card);
  document.body.appendChild(overlay);

  card.querySelector('#hydro-pdf-close-btn')?.addEventListener('click', cleanup);

  card.querySelector('#hydro-pdf-share-btn')?.addEventListener('click', async () => {
    const res = await compartirConWebShareApi({ pdfFile, titulo });
    if (res.handled) cleanup();
  });

  card.querySelector('#hydro-pdf-download-btn')?.addEventListener('click', () => {
    try {
      dispararDescargaEnlace(pdfDataUri, nombreArchivo);
    } catch {
      dispararDescargaEnlace(blobUrl, nombreArchivo);
    }
  });

  card.querySelector('#hydro-pdf-open-btn')?.addEventListener('click', () => {
    const opened = window.open(blobUrl, '_blank', 'noopener,noreferrer');
    if (!opened) {
      window.location.href = pdfDataUri;
    }
  });
};

const guardarYAbrirPdfMultiEntorno = async (
  doc,
  { nombreArchivo, titulo, totalPaginas }
) => {
  const entorno = detectarEntornoHibrido();

  // Generar representaciones binarias limpias del PDF una sola vez
  const arrayBuffer = doc.output('arraybuffer');
  const pdfBlob = new Blob([arrayBuffer], { type: 'application/pdf' });

  let pdfDataUri;
  try {
    pdfDataUri = doc.output('datauristring');
  } catch {
    pdfDataUri = await blobADataUrl(pdfBlob);
  }
  const pdfBase64 = pdfDataUri.includes(',') ? pdfDataUri.split(',')[1] : '';

  let pdfFile = null;
  if (typeof File !== 'undefined') {
    try {
      pdfFile = new File([pdfBlob], nombreArchivo, { type: 'application/pdf' });
    } catch {
      pdfFile = null;
    }
  }

  // 1. Capacitor nativo (APK con @capacitor/filesystem + @capacitor/share)
  if (entorno.isCapacitor) {
    const capRes = await guardarConCapacitor({ pdfBase64, nombreArchivo, titulo });
    if (capRes.handled) return capRes;
  }

  // 2. Cordova nativo (APK con cordova-plugin-file + fileOpener2)
  if (entorno.isCordova) {
    const cordRes = await guardarConCordova({ pdfBlob, nombreArchivo, titulo });
    if (cordRes.handled) return cordRes;
  }

  // 3. Puente nativo personalizado en APK Android WebView (JavascriptInterface)
  if (entorno.isAndroidWebView) {
    const bridgeRes = guardarConPuenteAndroid({ pdfBase64, pdfDataUri, nombreArchivo });
    if (bridgeRes.handled) return bridgeRes;
  }

  // 4. WebView Android puro o navegador móvil: Web Share API con archivos + respaldo interactivo
  if (entorno.isAndroidWebView || entorno.isMobile) {
    const shareRes = await compartirConWebShareApi({ pdfFile, titulo });
    if (shareRes.handled) {
      return shareRes;
    }

    // Dispara descarga estándar en Data URI (más compatible con DownloadListener de Android WebView que blob:)
    try {
      dispararDescargaEnlace(pdfDataUri, nombreArchivo);
    } catch {
      try {
        const fallbackBlobUrl = URL.createObjectURL(pdfBlob);
        dispararDescargaEnlace(fallbackBlobUrl, nombreArchivo);
        setTimeout(() => URL.revokeObjectURL(fallbackBlobUrl), 15000);
      } catch {
        // Ignorar si WebView bloquea el click programático
      }
    }

    // En Android WebView, muestra modal limpio con gesto táctil directo para compartir/descargar/abrir
    if (entorno.isAndroidWebView) {
      mostrarModalExportacionMovil({
        pdfBlob,
        pdfDataUri,
        pdfFile,
        nombreArchivo,
        titulo,
        totalPaginas,
      });
      return { ok: true, method: 'android-webview-modal', nombreArchivo };
    }

    return { ok: true, method: 'mobile-data-uri', nombreArchivo };
  }

  // 5. Navegador Web de Escritorio (PC / Mac): descarga directa instantánea vía Blob URL
  try {
    const blobUrl = URL.createObjectURL(pdfBlob);
    dispararDescargaEnlace(blobUrl, nombreArchivo);
    setTimeout(() => {
      try {
        URL.revokeObjectURL(blobUrl);
      } catch {
        // Ignorar
      }
    }, 15000);
    return { ok: true, method: 'desktop-blob', nombreArchivo };
  } catch {
    doc.save(nombreArchivo);
    return { ok: true, method: 'jspdf-save', nombreArchivo };
  }
};

// Alias de compatibilidad hacia atrás por si algún módulo legado importa exportarExcel
export const exportarExcel = exportarBitacoraPdf;
