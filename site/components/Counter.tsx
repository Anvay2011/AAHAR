"use client";

import { useEffect, useRef, useState } from "react";

type Props = { to: number; suffix?: string; duration?: number };

/**
 * Renders the final value on the server, so the number is correct with no
 * JavaScript at all. On the client it rewinds to zero and counts up, but only
 * for elements that start below the fold — otherwise it would visibly jump.
 */
export default function Counter({ to, suffix = "", duration = 1400 }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const [n, setN] = useState<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || to === 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Already on screen: leave the final value alone rather than flicker.
    if (el.getBoundingClientRect().top < window.innerHeight) return;

    setN(0);

    let raf = 0;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / duration);
          setN(Math.round(to * (1 - Math.pow(1 - t, 3)))); // ease-out cubic
          if (t < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    io.observe(el);

    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [to, duration]);

  return (
    <span ref={ref} data-count={to} data-suffix={suffix}>
      {n === null ? to : n}
      {suffix}
    </span>
  );
}
