// Persistencia por vivienda y utilidades del Control Inteligente de Bomba

export const SMART_PUMP_STORAGE_KEY = 'hydro_smart_pump_config_v1';

// Orden visual lunes -> domingo usando los valores estándar de Date.prototype.getDay()
export const WEEKDAYS_ORDER = [1, 2, 3, 4, 5, 6, 0];

export const TIMER_PRESETS_MINUTES = [10, 15, 20, 30];

export const PROTECTION_THRESHOLDS = {
  MIN_CISTERN_LEVEL: 0.2, // < 20%
  NO_FLOW_SECONDS: 30, // 30s a 0 L/min
  MAX_PRESSURE_BAR: 4.2, // > 4.2 bar
};

export const createDefaultSmartPumpConfig = () => ({
  timer: {
    endAt: null,
    durationMinutes: null,
    source: null,
    label: null,
  },
  schedules: [
    {
      id: 'preset-fill-tank',
      presetKey: 'fillTank',
      name: 'Llenar Tinaco',
      time: '07:00',
      duration: 15,
      days: [1, 2, 3, 4, 5, 6, 0],
      enabled: false,
    },
    {
      id: 'preset-irrigation',
      presetKey: 'irrigation',
      name: 'Riego',
      time: '07:30',
      duration: 10,
      days: [1, 3, 5],
      enabled: false,
    },
  ],
  protections: {
    minCistern: true,
    noFlowCutoff: true,
    overPressureLimit: true,
  },
  lastTriggeredMinute: null,
});

const TIME_24H_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

const sanitizeConfig = (raw) => {
  const defaults = createDefaultSmartPumpConfig();
  if (!raw || typeof raw !== 'object') return defaults;

  const rawTimer = raw.timer && typeof raw.timer === 'object' ? raw.timer : {};
  const endAt =
    typeof rawTimer.endAt === 'number' && Number.isFinite(rawTimer.endAt)
      ? rawTimer.endAt
      : null;

  const schedules = Array.isArray(raw.schedules)
    ? raw.schedules
        .filter((item) => item && typeof item === 'object' && item.id && item.time)
        .map((item) => {
          const validDays = Array.isArray(item.days)
            ? Array.from(
                new Set(
                  item.days
                    .map(Number)
                    .filter((d) => WEEKDAYS_ORDER.includes(d))
                )
              )
            : [];
          const cleanTime = TIME_24H_REGEX.test(String(item.time))
            ? String(item.time)
            : '07:00';
          return {
            id: String(item.id),
            presetKey: item.presetKey || null,
            name: String(item.name || 'Llenar Tinaco').trim() || 'Llenar Tinaco',
            time: cleanTime,
            duration: TIMER_PRESETS_MINUTES.includes(Number(item.duration))
              ? Number(item.duration)
              : 15,
            days: validDays.length > 0 ? validDays : [1, 2, 3, 4, 5, 6, 0],
            enabled: Boolean(item.enabled),
          };
        })
    : defaults.schedules;

  const rawProt = raw.protections && typeof raw.protections === 'object' ? raw.protections : {};

  return {
    timer: {
      endAt,
      durationMinutes:
        typeof rawTimer.durationMinutes === 'number' &&
        Number.isFinite(rawTimer.durationMinutes) &&
        rawTimer.durationMinutes > 0
          ? rawTimer.durationMinutes
          : null,
      source: rawTimer.source || null,
      label: rawTimer.label || null,
    },
    schedules,
    protections: {
      minCistern:
        typeof rawProt.minCistern === 'boolean'
          ? rawProt.minCistern
          : defaults.protections.minCistern,
      noFlowCutoff:
        typeof rawProt.noFlowCutoff === 'boolean'
          ? rawProt.noFlowCutoff
          : defaults.protections.noFlowCutoff,
      overPressureLimit:
        typeof rawProt.overPressureLimit === 'boolean'
          ? rawProt.overPressureLimit
          : defaults.protections.overPressureLimit,
    },
    lastTriggeredMinute:
      typeof raw.lastTriggeredMinute === 'string' ? raw.lastTriggeredMinute : null,
  };
};

export const loadSmartPumpConfig = (systemId) => {
  const key = systemId || 'default';
  try {
    const stored = localStorage.getItem(SMART_PUMP_STORAGE_KEY);
    if (!stored) return createDefaultSmartPumpConfig();
    const parsed = JSON.parse(stored);
    if (parsed && typeof parsed === 'object' && parsed[key]) {
      return sanitizeConfig(parsed[key]);
    }
  } catch {
    // Ignorar error de acceso a localStorage
  }
  return createDefaultSmartPumpConfig();
};

export const saveSmartPumpConfig = (systemId, config) => {
  const key = systemId || 'default';
  try {
    const stored = localStorage.getItem(SMART_PUMP_STORAGE_KEY);
    const allConfigs = stored ? JSON.parse(stored) : {};
    const nextAll =
      allConfigs && typeof allConfigs === 'object' ? { ...allConfigs } : {};
    nextAll[key] = sanitizeConfig(config);
    localStorage.setItem(SMART_PUMP_STORAGE_KEY, JSON.stringify(nextAll));
  } catch {
    // Ignorar error de almacenamiento
  }
};

export const formatCountdown = (totalSeconds) => {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export const formatTime12h = (time24) => {
  if (!time24 || typeof time24 !== 'string' || !time24.includes(':')) return '7:00 AM';
  const [hStr, mStr] = time24.split(':');
  const hours24 = Number(hStr);
  const minutes = Number(mStr);
  if (!Number.isFinite(hours24) || !Number.isFinite(minutes)) return time24;
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(minutes).padStart(2, '0')} ${period}`;
};

export const getMinuteStamp = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d} ${hh}:${mm}`;
};

export const getNextActiveSchedule = (schedules = [], now = new Date()) => {
  const activeSchedules = schedules.filter(
    (s) => s.enabled && Array.isArray(s.days) && s.days.length > 0 && s.time
  );
  if (activeSchedules.length === 0) return null;

  let best = null;

  activeSchedules.forEach((schedule) => {
    const [hStr, mStr] = schedule.time.split(':');
    const hour = Number(hStr);
    const minute = Number(mStr);
    if (!Number.isFinite(hour) || !Number.isFinite(minute)) return;

    for (let dayOffset = 0; dayOffset <= 7; dayOffset += 1) {
      const candidate = new Date(now);
      candidate.setSeconds(0, 0);
      candidate.setDate(now.getDate() + dayOffset);
      candidate.setHours(hour, minute, 0, 0);

      if (candidate.getTime() <= now.getTime()) continue;
      if (!schedule.days.includes(candidate.getDay())) continue;

      if (!best || candidate.getTime() < best.timestamp) {
        best = {
          schedule,
          timestamp: candidate.getTime(),
          formattedTime: formatTime12h(schedule.time),
        };
      }
      break;
    }
  });

  return best;
};
