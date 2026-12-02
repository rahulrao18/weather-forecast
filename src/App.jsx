import { useEffect, useState } from 'react';
import { describe, findCity, getForecast, scene } from './weather';
import WeatherBackground from './WeatherBackground.jsx';

const DEFAULT_PLACE = { name: 'London', country: 'United Kingdom', latitude: 51.5085, longitude: -0.1257 };

function savedPlace() {
  try {
    return JSON.parse(localStorage.getItem('place')) || DEFAULT_PLACE;
  } catch {
    return DEFAULT_PLACE;
  }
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

  useEffect(() => {
    let stale = false;
    setData(null);
    setError('');
    getForecast(place, unit)
      .then((result) => !stale && setData(result))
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
  // Scale for the temperature range bars.
  const weekMin = daily && Math.min(...daily.temperature_2m_min);
  const weekRange = daily && (Math.max(...daily.temperature_2m_max) - weekMin || 1);

  return (
    <main>
      {data && <WeatherBackground scene={scene(data.current.weather_code)} isDay={data.current.is_day === 1} />}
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

      <header>
        <div>
          <h1>{[place.name, place.country].filter(Boolean).join(', ')}</h1>
          {data && (
            <p className="muted">
              {formatDate(data.current.time, { weekday: 'long', day: 'numeric', month: 'long' })}
            </p>
          )}
          {data && <p className="muted">⛰️ {Math.round(data.elevation)} m above sea level</p>}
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
        <>
          <section className="hero">
            <div className="icon" aria-hidden="true">{now.icon}</div>
            <div className="temp">{Math.round(data.current.temperature_2m)}°</div>
            <p>{now.label}</p>
          </section>

          <dl className="stats">
            <div className="glass">
              <dt className="muted">Feels like</dt>
              <dd>{Math.round(data.current.apparent_temperature)}°</dd>
            </div>
            <div className="glass">
              <dt className="muted">Humidity</dt>
              <dd>{data.current.relative_humidity_2m}%</dd>
            </div>
            <div className="glass">
              <dt className="muted">Wind</dt>
              <dd>{Math.round(data.current.wind_speed_10m)} km/h</dd>
            </div>
          </dl>

          <section className="forecast glass">
            <h2>7-day forecast</h2>
            <ul>
              {daily.time.map((date, i) => {
                const day = describe(daily.weather_code[i]);
                const low = daily.temperature_2m_min[i];
                const high = daily.temperature_2m_max[i];
                return (
                  <li key={date}>
                    <span>{i === 0 ? 'Today' : formatDate(date, { weekday: 'short' })}</span>
                    <span title={day.label} role="img" aria-label={day.label}>{day.icon}</span>
                    <span className="low">{Math.round(low)}°</span>
                    <span className="bar" aria-hidden="true">
                      <i
                        style={{
                          left: `${((low - weekMin) / weekRange) * 100}%`,
                          width: `${((high - low) / weekRange) * 100}%`,
                        }}
                      />
                    </span>
                    <strong>{Math.round(high)}°</strong>
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      )}

      <footer>
        Weather data by <a href="https://open-meteo.com/">Open-Meteo.com</a>
        <p><small>© {new Date().getFullYear()} Rahul Rao. All rights reserved.</small></p>
      </footer>
    </main>
  );
}
