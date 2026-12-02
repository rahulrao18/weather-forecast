import { useEffect, useState } from 'react';
import { aqiLevel } from './aqi';
import { getAirQuality } from './weather';
import CountUp from './CountUp.jsx';

export default function AirQuality({ latitude, longitude }) {
  // undefined while loading, null when there is not enough data.
  const [air, setAir] = useState();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let stale = false;
    setAir(undefined);
    setFailed(false);
    getAirQuality({ latitude, longitude })
      .then((result) => !stale && setAir(result))
      .catch(() => !stale && setFailed(true));
    return () => {
      stale = true;
    };
  }, [latitude, longitude]);

  const aqi = air?.aqi;
  const level = aqi == null ? null : aqiLevel(aqi);
  const message = failed || air === null ? 'Not available' : 'Loading...';

  return (
    <section className="aqi glass">
      <div className="aqi-head">
        <h2>Air quality (India AQI)</h2>
        <p>
          {level ? (
            <>
              <strong><CountUp value={aqi} /></strong> <span style={{ color: level.color }}>{level.label}</span>
            </>
          ) : (
            message
          )}
        </p>
      </div>
      <div className="aqi-meter" aria-hidden="true">
        {/* The scale runs from 0 to 500. */}
        {level && <i style={{ left: `${(aqi / 500) * 100}%` }} />}
      </div>
      {level && (
        <p className="aqi-detail">
          Main: {air.main} · 24h avg PM2.5 {Math.round(air.pm2_5)}, PM10 {Math.round(air.pm10)} µg/m³
        </p>
      )}
    </section>
  );
}
