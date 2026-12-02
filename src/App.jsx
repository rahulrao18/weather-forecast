import { Fragment, useEffect, useState } from 'react';
import { describe, findCity, getForecast, scene } from './weather';
import WeatherBackground from './WeatherBackground.jsx';
import WeatherMap from './WeatherMap.jsx';
import AirQuality from './AirQuality.jsx';
import CountUp from './CountUp.jsx';

const DEFAULT_PLACE = { name: 'London', country: 'United Kingdom', latitude: 51.5085, longitude: -0.1257 };

function savedPlace() {
  try {
    return JSON.parse(localStorage.getItem('place')) || DEFAULT_PLACE;
  } catch {
    return DEFAULT_PLACE;
  }
}

// Whether to start with the dark map, before any weather has loaded.
function savedNight() {
  try {
    const saved = localStorage.getItem('night');
    if (saved !== null) return saved === 'true';
  } catch {
    // Fall through to the clock.
  }
  const hour = new Date().getHours();
  return hour < 6 || hour >= 18;
}

// Cooler temperatures are blue, warmer ones orange, on both °C and °F.
function tempColor(value, unit) {
  const celsius = unit === 'fahrenheit' ? ((value - 32) * 5) / 9 : value;
  const hue = Math.max(0, Math.min(210, 210 - (celsius / 35) * 190));
  return `hsl(${hue} 90% 62%)`;
}

// API dates are already local to the city, so format them in UTC to keep the same day.
const formatDate = (date, options) =>
  new Date(date.slice(0, 10)).toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' });

export default function App() {
  const [query, setQuery] = useState('');
  const [place, setPlace] = useState(savedPlace);
  const [unit, setUnit] = useState('celsius');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [startNight] = useState(savedNight);
  const night = data ? data.current.is_day === 0 : startNight;

  useEffect(() => {
    if (!data) return;
    try {
      localStorage.setItem('night', String(data.current.is_day === 0));
    } catch {
      // Storage can be blocked; the app still works without it.
    }
  }, [data]);

  useEffect(() => {
    let stale = false;
    setError('');
    getForecast(place, unit)
      .then((result) => !stale && setData({ ...result, place }))
      .catch((err) => !stale && setError(err.message));
    try {
      localStorage.setItem('place', JSON.stringify(place));
    } catch {
      // Storage can be blocked; the app still works without it.
    }
    return () => {
      stale = true;
    };
  }, [place, unit]);

  async function search(e) {
    e.preventDefault();
    if (!query.trim()) return;
    setBusy(true);
    setError('');
    try {
      setPlace(await findCity(query.trim()));
      setQuery('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      setError('Your browser does not support location.');
      return;
    }
    setBusy(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPlace({ name: 'Your location', latitude: coords.latitude, longitude: coords.longitude });
        setBusy(false);
      },
      () => {
        setError('Could not get your location.');
        setBusy(false);
      },
      { timeout: 10000 }
    );
  }

  const now = data && describe(data.current.weather_code, data.current.is_day);
  const daily = data?.daily;
  // The place the visible numbers belong to.
  const shown = data?.place ?? place;
  // State and country, without repeating the city name (as in Delhi, Delhi).
  const region = [...new Set([shown.admin1, shown.country])]
    .filter((part) => part && part !== shown.name)
    .join(', ');
  // Scale for the temperature range bars.
  const weekMin = daily && Math.min(...daily.temperature_2m_min);
  const weekRange = daily && (Math.max(...daily.temperature_2m_max) - weekMin || 1);

  return (
    <main>
      {data && <WeatherBackground scene={scene(data.current.weather_code)} isDay={data.current.is_day === 1} />}

      <div className={night ? 'stage night' : 'stage'}>
        <WeatherMap
          latitude={place.latitude}
          longitude={place.longitude}
          label={
            data && data.place === place
              ? `${now.icon} ${Math.round(data.current.temperature_2m)}° ${place.name}`
              : 'Loading...'
          }
        />
        <a className="credit" href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>
        <form className="search glass" onSubmit={search}>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search city"
            aria-label="City name"
          />
          <button
            type="button"
            className="round"
            onClick={useMyLocation}
            disabled={busy}
            title="My location"
            aria-label="My location"
          >
            📍
          </button>
          <button className="round" disabled={busy} title="Search" aria-label="Search">
            🔍
          </button>
        </form>
      </div>
      <header>
        <div className="place">
          <h1>{shown.name}</h1>
          {region && <p className="region">{region}</p>}
          {data && (
            <p className="chips">
              <span>📅 {formatDate(data.current.time, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
              <span title="Height above sea level">⛰️ {Math.round(data.elevation)} m above sea level</span>
            </p>
          )}
        </div>
        <div className="toggle" role="group" aria-label="Temperature unit">
          {[['celsius', '°C'], ['fahrenheit', '°F']].map(([value, label]) => (
            <button key={value} type="button" aria-pressed={unit === value} onClick={() => setUnit(value)}>
              {label}
            </button>
          ))}
        </div>
      </header>

      {error && <p role="alert" className="error">{error}</p>}
      {!data && !error && <p className="loading">Loading...</p>}

      {data && (
        // The key replays the entrance animations for each new place.
        <Fragment key={`${shown.latitude},${shown.longitude}`}>
          <section className="hero">
            <div className="icon" aria-hidden="true">{now.icon}</div>
            <div className="temp"><CountUp value={data.current.temperature_2m} />°</div>
            <p>{now.label}</p>
          </section>

          <dl className="stats">
            <div className="glass">
              <dt className="muted">Feels like</dt>
              <dd><CountUp value={data.current.apparent_temperature} />°</dd>
            </div>
            <div className="glass">
              <dt className="muted">Humidity</dt>
              <dd><CountUp value={data.current.relative_humidity_2m} />%</dd>
            </div>
            <div className="glass">
              <dt className="muted">Wind</dt>
              <dd><CountUp value={data.current.wind_speed_10m} /> km/h</dd>
            </div>
          </dl>

          <AirQuality latitude={shown.latitude} longitude={shown.longitude} />

          <section className="forecast glass">
            <div className="forecast-head">
              <h2>7-day forecast</h2>
              <span>
                {Math.round(weekMin)}° to {Math.round(weekMin + weekRange)}°
              </span>
            </div>
            <ul>
              {daily.time.map((date, i) => {
                const day = describe(daily.weather_code[i]);
                const low = daily.temperature_2m_min[i];
                const high = daily.temperature_2m_max[i];
                return (
                  <li key={date} className={i === 0 ? 'today' : undefined}>
                    <span>{i === 0 ? 'Today' : formatDate(date, { weekday: 'short' })}</span>
                    <span className="day-icon" title={day.label} role="img" aria-label={day.label}>{day.icon}</span>
                    <span className="low">{Math.round(low)}°</span>
                      <span className="bar" aria-hidden="true">
                        <i
                          style={{
                            left: `${((low - weekMin) / weekRange) * 100}%`,
                            width: `${((high - low) / weekRange) * 100}%`,
                            background: `linear-gradient(90deg, ${tempColor(low, unit)}, ${tempColor(high, unit)})`,
                          }}
                        />
                        {/* Today's bar also marks the temperature right now. */}
                        {i === 0 && (
                          <b
                            style={{
                              left: `${Math.max(0, Math.min(1, (data.current.temperature_2m - weekMin) / weekRange)) * 100}%`,
                            }}
                          />
                        )}
                      </span>
                    <strong>{Math.round(high)}°</strong>
                  </li>
                );
              })}
            </ul>
          </section>
        </Fragment>
      )}

      <footer>
        Weather data by <a href="https://open-meteo.com/">Open-Meteo.com</a> · Air quality: CAMS
        <p><small>© {new Date().getFullYear()} Rahul Rao. All rights reserved.</small></p>
      </footer>
    </main>
  );
}
