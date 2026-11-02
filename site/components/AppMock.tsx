"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Interface mock of the paired app, as it would look just after a reading.
 * Every value here is an example, not measured data — the figure says so.
 *
 * The link indicator pulses and the headline value counts up once as the
 * figure arrives, so the bridge from probe to phone reads as live rather than
 * as a wireframe. Server-rendered output is the finished state, so none of
 * this is needed for the mock to be correct.
 */

const VALUE = 38.4;

const LOG = [
  { t: "13:05", d: "97 mm", v: "40.1 kΩ", flag: false },
  { t: "11:42", d: "44 mm", v: "41.6 kΩ", flag: false },
  { t: "09:15", d: "128 mm", v: "27.2 kΩ", flag: true },
];

export default function AppMock() {
  const ref = useRef<HTMLDivElement>(null);
  const [n, setN] = useState<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    setN(0);

    let raf = 0;
    const run = () => {
      const start = performance.now();
      const dur = 1100;
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / dur);
        setN(VALUE * (1 - Math.pow(1 - t, 3)));
        if (t < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        run();
      },
      { threshold: 0.35 },
    );
    io.observe(el);

    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  const shown = (n === null ? VALUE : n).toFixed(1);

  return (
    <div
      ref={ref}
      className="mock"
      role="img"
      aria-label="Mock-up of the paired app after a reading: dal fry, vessel 4, showing 38.4 kilohms at 152 millimetres depth, marked within range, above a log of three earlier readings of which one is flagged."
    >
      <div className="mock-bar">
        <span className="num">09:41 · Kitchen 02</span>
        <span className="mock-link">
          <i className="mock-live" aria-hidden="true" />
          Probe linked
        </span>
      </div>

      <div className="mock-title">
        <b>Dal fry — vessel 4</b>
        <span>Cooked 11:10. Reading requested at 152 mm.</span>
      </div>

      <div className="mock-read">
        <div className="mock-val">
          <b className="num">{shown}</b>
          <span>kΩ</span>
        </div>
        <div className="mock-sub">
          <span className="num">pH 6.4</span>
          <span className="num">63 °C</span>
          <span className="num">152 mm</span>
        </div>
        <div className="mock-wire" aria-hidden="true">
          <i />
        </div>
      </div>

      <span className="mock-status">Within range for this dish</span>

      <div className="mock-rows">
        <div className="mock-row is-new">
          <span className="mock-dot" />
          <i className="num">16:20 · 152 mm</i>
          <span className="num">38.4 kΩ</span>
        </div>
        {LOG.map((r) => (
          <div className="mock-row" key={r.t}>
            <span className={`mock-dot${r.flag ? " is-flag" : ""}`} />
            <i className="num">
              {r.t} · {r.d}
            </i>
            <span className="num">{r.v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
