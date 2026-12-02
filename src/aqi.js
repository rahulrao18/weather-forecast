// India's National Air Quality Index (CPCB method).
// Limits are the upper concentration of the first five bands, in µg/m³ (CO in mg/m³).
// PM, NO2 and SO2 use 24-hour averages; ozone and CO use 8-hour averages.
const POLLUTANTS = {
  pm2_5: { name: 'PM2.5', hours: 24, limits: [30, 60, 90, 120, 250] },
  pm10: { name: 'PM10', hours: 24, limits: [50, 100, 250, 350, 430] },
  nitrogen_dioxide: { name: 'NO2', hours: 24, limits: [40, 80, 180, 280, 400] },
  sulphur_dioxide: { name: 'SO2', hours: 24, limits: [40, 80, 380, 800, 1600] },
  ozone: { name: 'Ozone', hours: 8, limits: [50, 100, 168, 208, 748] },
  carbon_monoxide: { name: 'CO', hours: 8, limits: [1, 2, 10, 17, 34], scale: 1 / 1000 },
};

export const POLLUTANT_KEYS = Object.keys(POLLUTANTS);

const INDEX = [0, 50, 100, 200, 300, 400];

export function subIndex(key, concentration) {
  const edges = [0, ...POLLUTANTS[key].limits];
  // Find the band; values past the last limit continue its slope into "Severe".
  let i = 1;
  while (i < edges.length - 1 && concentration > edges[i]) i++;
  const slope = (INDEX[i] - INDEX[i - 1]) / (edges[i] - edges[i - 1]);
  return Math.min(500, Math.round(INDEX[i - 1] + (concentration - edges[i - 1]) * slope));
}

export function aqiLevel(aqi) {
  if (aqi <= 50) return { label: 'Good', color: '#4ade80' };
  if (aqi <= 100) return { label: 'Satisfactory', color: '#bef264' };
  if (aqi <= 200) return { label: 'Moderate', color: '#facc15' };
  if (aqi <= 300) return { label: 'Poor', color: '#fb923c' };
  if (aqi <= 400) return { label: 'Very poor', color: '#f87171' };
  return { label: 'Severe', color: '#fda4af' };
}

// hourly: Open-Meteo hourly data with unix times. now: unix seconds.
export function indianAqi(hourly, now) {
  const end = hourly.time.filter((t) => t <= now).length;
  const averages = {};
  const indexes = [];

  for (const [key, { name, hours, scale = 1 }] of Object.entries(POLLUTANTS)) {
    const values = (hourly[key] ?? []).slice(Math.max(0, end - hours), end).filter((v) => v != null);
    // CPCB needs most of the period: at least 16 of 24 hours.
    if (values.length < (hours * 2) / 3) continue;
    averages[key] = values.reduce((sum, v) => sum + v, 0) / values.length;
    indexes.push({ key, name, value: subIndex(key, averages[key] * scale) });
  }

  // An index needs at least three pollutants, one of them particulate matter.
  if (indexes.length < 3 || !('pm2_5' in averages || 'pm10' in averages)) return null;
  const worst = indexes.reduce((a, b) => (b.value > a.value ? b : a));
  return { aqi: worst.value, main: worst.name, pm2_5: averages.pm2_5, pm10: averages.pm10 };
}
