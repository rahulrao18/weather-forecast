import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export default function WeatherMap({ latitude, longitude, label, onPick }) {
  const box = useRef(null);
  const map = useRef(null);
  const pin = useRef(null);
  // Keeps the click handler current without rebuilding the map.
  const pick = useRef(onPick);
  pick.current = onPick;

  useEffect(() => {
    // Scroll-wheel zoom is off so scrolling the page doesn't get stuck on the map.
    map.current = L.map(box.current, { scrollWheelZoom: false, zoomControl: false, attributionControl: false }).setView([latitude, longitude], 10);
    L.control.zoom({ position: 'topright' }).addTo(map.current);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
    }).addTo(map.current);
    pin.current = L.circleMarker([latitude, longitude], {
      className: 'pin',
      radius: 9,
      color: '#fff',
      weight: 3,
      fillColor: '#2563eb',
      fillOpacity: 1,
    })
      .bindTooltip('', { permanent: true, direction: 'top', offset: [0, -10] })
      .addTo(map.current);
    map.current.on('click', (e) => {
      const { lat, lng } = e.latlng.wrap();
      pick.current(lat, lng);
    });
    return () => map.current.remove();
  }, []);

  useEffect(() => {
    pin.current.setLatLng([latitude, longitude]);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) map.current.setView([latitude, longitude]);
    else map.current.flyTo([latitude, longitude], map.current.getZoom(), { duration: 1.5 });
  }, [latitude, longitude]);

  useEffect(() => {
    // A text node, so place names are never treated as HTML.
    pin.current.setTooltipContent(document.createTextNode(label));
  }, [label]);

  return <div ref={box} className="map" />;
}
