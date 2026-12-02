import { useEffect, useRef, useState } from 'react';

// Rolls smoothly from the previous number to the new one.
export default function CountUp({ value, duration = 900 }) {
  const target = Math.round(value);
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [shown, setShown] = useState(still ? target : 0);
  const current = useRef(shown);

  useEffect(() => {
    const from = current.current;
    if (still || from === target) {
      current.current = target;
      setShown(target);
      return;
    }
    let frame;
    let start;
    const step = (time) => {
      start ??= time;
      const progress = Math.min(1, (time - start) / duration);
      const eased = 1 - (1 - progress) ** 3;
      current.current = Math.round(from + (target - from) * eased);
      setShown(current.current);
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, duration, still]);

  return shown;
}
