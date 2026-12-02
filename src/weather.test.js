import test from 'node:test';
import assert from 'node:assert/strict';
import { getAirQuality, describe, findCity, getForecast, scene } from './weather.js';
import { aqiLevel, indianAqi, subIndex } from './aqi.js';

test('maps weather codes to labels', () => {
  assert.equal(describe(0).label, 'Clear sky');
  assert.equal(describe(0, 0).icon, '🌙');
  assert.equal(describe(63).label, 'Rain');
  assert.equal(describe(95).label, 'Thunderstorm');
});

test('picks a background for each kind of weather', () => {
  assert.deepEqual(
    [0, 2, 3, 45, 63, 75, 81, 86, 95].map((code) => scene(code)),
    ['clear', 'partly', 'cloudy', 'fog', 'rain', 'snow', 'rain', 'snow', 'storm']
  );
});

// These two call the live Open-Meteo API.
test('finds a city and returns a 7-day forecast', async () => {
  const place = await findCity('London');
  const data = await getForecast(place, 'celsius');
  assert.equal(typeof data.current.temperature_2m, 'number');
  assert.equal(data.daily.time.length, 7);
});

test('reports an unknown city', async () => {
  await assert.rejects(findCity('zzzzqqqqxxxx'), /No city found/);
});

test('matches CPCB band edges', () => {
  assert.equal(subIndex('pm2_5', 30), 50);
  assert.equal(subIndex('pm2_5', 90), 200);
  assert.equal(subIndex('pm10', 250), 200);
  assert.equal(subIndex('carbon_monoxide', 10), 200);
  assert.equal(subIndex('pm2_5', 1000), 500);
  assert.deepEqual(
    [50, 100, 200, 300, 400, 401].map((aqi) => aqiLevel(aqi).label),
    ['Good', 'Satisfactory', 'Moderate', 'Poor', 'Very poor', 'Severe']
  );
});

test('takes the worst pollutant from the past hours only', () => {
  const fill = (value) => [...Array(24).fill(value), 999];
  const hourly = {
    time: Array.from({ length: 25 }, (_, i) => i),
    pm2_5: fill(75),
    pm10: fill(80),
    nitrogen_dioxide: fill(20),
  };
  const result = indianAqi(hourly, 23);
  assert.equal(result.main, 'PM2.5');
  assert.equal(result.aqi, 150);
  assert.equal(indianAqi({ time: hourly.time, pm2_5: hourly.pm2_5 }, 23), null);
});

test('returns live air quality', async () => {
  const air = await getAirQuality({ latitude: 21.2333, longitude: 81.6333 });
  console.log('Raipur', air);
  assert.ok(air.aqi >= 0 && air.aqi <= 500);
});
