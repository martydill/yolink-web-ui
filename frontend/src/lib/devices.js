const TYPE_LABELS = {
  smartremoter: 'Smart Remote',
  leaksensor: 'Leak Sensor',
  motionsensor: 'Motion Sensor',
  doorwindowsensor: 'Door/Window Sensor',
  doorsensor: 'Door Sensor',
  windowsensor: 'Window Sensor',
  vibrationsensor: 'Vibration Sensor',
  temperaturesensor: 'Temperature Sensor',
  thsensor: 'Temperature Sensor',
  watersensor: 'Water Sensor',
  smokesensor: 'Smoke Sensor',
  cosensor: 'CO Sensor',
  co2sensor: 'CO2 Sensor',
  humiditysensor: 'Humidity Sensor',
  lightsensor: 'Light Sensor',
  presssensor: 'Pressure Sensor',
  pressuresensor: 'Pressure Sensor',
  airqualitysensor: 'Air Quality Sensor',
  smartlock: 'Smart Lock',
  smartswitch: 'Smart Switch',
  smartplug: 'Smart Plug',
  smartbulb: 'Smart Bulb',
  smartthermostat: 'Smart Thermostat',
  smartcamera: 'Smart Camera',
  smartdoorbell: 'Smart Doorbell',
  smartgarage: 'Smart Garage',
  smartvalve: 'Smart Valve',
};

export function formatDeviceType(type) {
  if (!type || typeof type !== 'string') return 'Unknown device';
  const known = TYPE_LABELS[type.toLowerCase()];
  if (known) return known;
  return type
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2')
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

/** Maps a device type to a name understood by Icon.svelte. */
export function getDeviceIcon(type) {
  const t = (type || '').toLowerCase();
  if (t.includes('door') || t.includes('window')) return 'door';
  if (t.includes('hub')) return 'hub';
  if (t.includes('vibration')) return 'vibration';
  if (t.includes('motion')) return 'motion';
  if (t.includes('temp') || t === 'thsensor') return 'thermometer';
  if (t.includes('leak') || t.includes('water')) return 'droplet';
  if (t.includes('siren') || t.includes('alarm') || t.includes('speaker')) return 'siren';
  if (t.includes('lock')) return 'lock';
  if (t.includes('plug') || t.includes('switch') || t.includes('outlet')) return 'plug';
  if (t.includes('remote')) return 'remote';
  return 'sensor';
}

export function getDeviceStatus(device) {
  if (device.online === true || device.isOnline === true) return 'online';
  if (device.online === false || device.isOnline === false) return 'offline';
  if (typeof device.status === 'string') {
    const s = device.status.toLowerCase();
    if (['online', 'active', 'connected'].includes(s)) return 'online';
    if (['offline', 'inactive', 'disconnected'].includes(s)) return 'offline';
  }
  return 'online';
}

function kind(type) {
  const t = (type || '').toLowerCase();
  if (t.includes('door') || t.includes('window')) return 'door';
  if (t.includes('leak') || t.includes('water')) return 'leak';
  if (t.includes('vibration')) return 'vibration';
  if (t.includes('motion')) return 'motion';
  if (t.includes('temp') || t === 'thsensor') return 'temperature';
  return 'other';
}

/**
 * Normalises the various places a reading can live: the device object itself,
 * the getState response, or the nested `state` object YoLink returns.
 */
function readings(device, deviceState) {
  const nested = deviceState?.state && typeof deviceState.state === 'object' ? deviceState.state : {};
  return { ...device, ...(deviceState || {}), ...nested };
}

/**
 * Returns { label, tone } for a device, where tone is one of
 * 'ok' | 'alert' | 'info' | 'muted'.
 */
export function describeState(device, deviceState = null) {
  if (!device) return { label: 'Unknown', tone: 'muted' };
  const r = readings(device, deviceState);
  const s = typeof r.state === 'string' ? r.state.toLowerCase() : null;

  switch (kind(device.type)) {
    case 'door':
      if (s === 'open' || r.open === true) return { label: 'Open', tone: 'alert' };
      return { label: 'Closed', tone: 'ok' };
    case 'leak':
      if (r.leak === true || s === 'leak' || s === 'alert') return { label: 'Leak detected', tone: 'alert' };
      return { label: 'Dry', tone: 'ok' };
    case 'vibration':
      if (r.vibration === true || s === 'vibration' || s === 'alert') return { label: 'Vibration', tone: 'alert' };
      return { label: 'Still', tone: 'ok' };
    case 'motion':
      if (r.motion === true || s === 'motion' || s === 'alert') return { label: 'Motion', tone: 'alert' };
      return { label: 'No motion', tone: 'ok' };
    case 'temperature':
      if (r.temperature !== undefined && r.temperature !== null) {
        return { label: `${formatNumber(r.temperature)}°`, tone: 'info' };
      }
      return { label: '—', tone: 'muted' };
    default:
      if (s) return { label: s.charAt(0).toUpperCase() + s.slice(1), tone: 'muted' };
      return getDeviceStatus(device) === 'online'
        ? { label: 'Online', tone: 'ok' }
        : { label: 'Offline', tone: 'alert' };
  }
}

export function getHumidity(device, deviceState) {
  const r = readings(device, deviceState);
  return r.humidity !== undefined && r.humidity !== null ? `${formatNumber(r.humidity)}%` : null;
}

/** YoLink reports battery on a 0–4 scale. Returns a 0–100 percentage or null. */
export function getBatteryPercent(deviceState) {
  if (!deviceState) return null;
  const level = deviceState.state?.battery ?? deviceState.battery ?? deviceState.batteryLevel ?? deviceState.power;
  if (level === undefined || level === null || Number.isNaN(Number(level))) return null;
  return Math.max(0, Math.min(100, Math.round((Number(level) / 4) * 100)));
}

function formatNumber(n) {
  const num = Number(n);
  if (Number.isNaN(num)) return String(n);
  return Number.isInteger(num) ? String(num) : num.toFixed(1);
}

export function formatRelativeTime(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const diff = (Date.now() - date.getTime()) / 1000;
  if (diff < 45) return 'just now';
  if (diff < 3600) return `${Math.round(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.round(diff / 3600)} h ago`;
  return date.toLocaleString();
}
