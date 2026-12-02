import { POLLUTANT_KEYS, indianAqi } from './aqi.js';

const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Weather service is unavailable. Please try again.');
  return res.json();
}

export async function findCity(name) {
  const params = new URLSearchParams({ name, count: '1' });
  const place = (await getJson(`${GEO_URL}?${params}`)).results?.[0];
  if (!place) throw new Error(`No city found for "${name}".`);
  return place;
}

export async function getForecast({ latitude, longitude }, unit) {
  const params = new URLSearchParams({
    latitude,
    longitude,
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min',
    temperature_unit: unit,
    timezone: 'auto',
  });
  return getJson(`${FORECAST_URL}?${params}`);
}

// WMO weather codes, as returned by Open-Meteo.
export function describe(code, isDay = 1) {
  if (code === 0) return { icon: isDay ? '☀️' : '🌙', label: 'Clear sky' };
  if (code <= 2) return { icon: isDay ? '⛅' : '☁️', label: 'Partly cloudy' };
  if (code === 3) return { icon: '☁️', label: 'Overcast' };
  if (code <= 48) return { icon: '🌫️', label: 'Fog' };
  if (code <= 57) return { icon: '🌦️', label: 'Drizzle' };
  if (code <= 67) return { icon: '🌧️', label: 'Rain' };
  if (code <= 77) return { icon: '🌨️', label: 'Snow' };
  if (code <= 82) return { icon: '🌧️', label: 'Rain showers' };
  if (code <= 86) return { icon: '🌨️', label: 'Snow showers' };
  return { icon: '⛈️', label: 'Thunderstorm' };
}

// Which animated background to show for a weather code.
export function scene(code) {
  if (code === 0) return 'clear';
  if (code <= 2) return 'partly';
  if (code === 3) return 'cloudy';
  if (code <= 48) return 'fog';
  if (code <= 67) return 'rain';
  if (code <= 77) return 'snow';
  if (code <= 82) return 'rain';
  if (code <= 86) return 'snow';
  return 'storm';
}

export async function getAirQuality({ latitude, longitude }) {
  const params = new URLSearchParams({
    latitude,
    longitude,
    hourly: POLLUTANT_KEYS.join(','),
    past_days: '1',
    forecast_days: '1',
    timeformat: 'unixtime',
  });
  const { hourly } = await getJson(`https://air-quality-api.open-meteo.com/v1/air-quality?${params}`);
  return indianAqi(hourly, Date.now() / 1000);
}
