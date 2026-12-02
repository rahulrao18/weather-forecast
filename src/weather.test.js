import test from 'node:test';
import assert from 'node:assert/strict';
import { describe, findCity, getForecast } from './weather.js';

test('maps weather codes to labels', () => {
  assert.equal(describe(0).label, 'Clear sky');
  assert.equal(describe(0, 0).icon, '🌙');
  assert.equal(describe(63).label, 'Rain');
  assert.equal(describe(95).label, 'Thunderstorm');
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
