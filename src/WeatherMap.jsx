import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export default function WeatherMap({ latitude, longitude, label }) {
  const box = useRef(null);
  const map = useRef(null);
  const pin = useRef(null);

  useEffect(() => {
    // A display-only map: it moves when the place changes, never by touch, mouse or keyboard.
    map.current = L.map(box.current, {
      zoomControl: false,
      attributionControl: false,
      dragging: false,
      touchZoom: false,
      doubleClickZoom: false,
      scrollWheelZoom: false,
      boxZoom: false,
      keyboard: false,
    }).setView([latitude, longitude], 10);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
    }).addTo(map.current);
    pin.current = L.circleMarker([latitude, longitude], {
      className: 'pin',
      interactive: false,
      radius: 9,
      color: '#fff',
      weight: 3,
      fillColor: '#2563eb',
      fillOpacity: 1,
    })
      .bindTooltip('', { permanent: true, direction: 'top', offset: [0, -10] })
      .addTo(map.current);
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
