// Servicio de comunicación HTTP con el módulo ESP32 de HydroHome en red local Wi-Fi

const HOST_STORAGE_KEY = 'hydro_esp32_host';
const ENABLED_STORAGE_KEY = 'hydro_esp32_enabled';

export const normalizeEsp32Host = (rawHost = '') => {
  const trimmed = String(rawHost).trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `http://${trimmed}`;
};

export const getSavedEsp32Host = () => {
  try {
    return localStorage.getItem(HOST_STORAGE_KEY) || '192.168.1.50';
  } catch {
    return '192.168.1.50';
  }
};

export const saveEsp32Host = (host) => {
  try {
    localStorage.setItem(HOST_STORAGE_KEY, String(host).trim());
  } catch {
    // Ignorar error de almacenamiento
  }
};

export const getSavedEsp32Enabled = () => {
  try {
    return localStorage.getItem(ENABLED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
};

export const saveEsp32Enabled = (enabled) => {
  try {
    localStorage.setItem(ENABLED_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignorar error de almacenamiento
  }
};

const fetchWithTimeout = async (url, options = {}, timeoutMs = 3000) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
};

export const fetchEsp32Status = async (rawHost) => {
  const baseUrl = normalizeEsp32Host(rawHost);
  if (!baseUrl) throw new Error('Ingresa la IP del ESP32');
  return fetchWithTimeout(`${baseUrl}/api/status`, { method: 'GET' });
};

export const setEsp32Pump = async (rawHost, turnOn) => {
  const baseUrl = normalizeEsp32Host(rawHost);
  if (!baseUrl) throw new Error('Ingresa la IP del ESP32');
  const state = turnOn ? 'on' : 'off';
  return fetchWithTimeout(`${baseUrl}/api/pump?state=${state}`, {
    method: 'POST',
  });
};

export const testEsp32PumpPulse = async (rawHost, durationMs = 3000) => {
  const baseUrl = normalizeEsp32Host(rawHost);
  if (!baseUrl) throw new Error('Ingresa la IP del ESP32');
  return fetchWithTimeout(`${baseUrl}/api/pump/test?ms=${Number(durationMs) || 3000}`, {
    method: 'POST',
  });
};

export const triggerEsp32Welcome = async (rawHost) => {
  const baseUrl = normalizeEsp32Host(rawHost);
  if (!baseUrl) throw new Error('Ingresa la IP del ESP32');
  return fetchWithTimeout(`${baseUrl}/api/welcome`, { method: 'GET' });
};
