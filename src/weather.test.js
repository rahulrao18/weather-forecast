import test from 'node:test';
import assert from 'node:assert/strict';
import { describe, findCity, getForecast, scene } from './weather.js';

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
