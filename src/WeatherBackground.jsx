// Spreads particles across the screen. Deterministic, so re-renders don't move them.
const spread = (i, step) => (i * step) % 100;

function Particles({ type, count, duration }) {
  return Array.from({ length: count }, (_, i) => (
    <i
      key={i}
      className={type}
      style={{
        left: `${spread(i, 37.7)}%`,
        top: type === 'star' ? `${spread(i, 61.3)}%` : undefined,
        animationDuration: `${duration * (1 + (i % 5) * 0.15)}s`,
        animationDelay: `-${(i * 0.73) % (duration * 2)}s`,
      }}
    />
  ));
}

export default function WeatherBackground({ scene, isDay }) {
  const rainy = scene === 'rain' || scene === 'storm';
  const cloudy = rainy || ['partly', 'cloudy', 'snow'].includes(scene);
  const open = scene === 'clear' || scene === 'partly';

  return (
    // The key restarts the fade-in when the weather changes.
    <div key={`${scene}-${isDay}`} className={`scene ${scene} ${isDay ? 'day' : 'night'}`} aria-hidden="true">
      {open && isDay && <div className="sun" />}
      {open && !isDay && (
        <>
          <div className="moon" />
          <Particles type="star" count={60} duration={2} />
        </>
      )}
      {cloudy && [1, 2, 3, 4].map((n) => <div key={n} className={`cloud cloud-${n}`} />)}
      {rainy && <Particles type="drop" count={scene === 'storm' ? 90 : 60} duration={0.7} />}
      {scene === 'snow' && <Particles type="flake" count={60} duration={7} />}
      {scene === 'fog' && [1, 2, 3].map((n) => <div key={n} className={`mist mist-${n}`} />)}
      {scene === 'storm' && <div className="lightning" />}
    </div>
  );
}
