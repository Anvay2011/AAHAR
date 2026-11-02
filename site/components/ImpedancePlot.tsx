/**
 * Impedance against time for two batches of the same dish.
 * The curves come from fixed functions so the shape is internally
 * consistent. It illustrates the mechanism under test, not measured data —
 * the figure is labelled accordingly.
 */

const W = 880;
const H = 452;
const L = 62;
const R = 852;
const T = 30;
const B = 368;

const T_MAX = 12;
const Z_MIN = 8;
const Z_MAX = 48;
const THRESHOLD = 30;

const x = (t: number) => L + (t / T_MAX) * (R - L);
const y = (z: number) => B - ((z - Z_MIN) / (Z_MAX - Z_MIN)) * (B - T);

const fresh = (t: number) => 42 - 0.33 * t;
const spoiling = (t: number) => 42 - 30 / (1 + Math.exp(-(t - 6.2) * 0.95));

function path(fn: (t: number) => number) {
  const pts: string[] = [];
  for (let i = 0; i <= 160; i++) {
    const t = (i / 160) * T_MAX;
    pts.push(`${x(t).toFixed(2)},${y(fn(t)).toFixed(2)}`);
  }
  return `M ${pts.join(" L ")}`;
}

const FLAG_T = 5.77;

export default function ImpedancePlot() {
  return (
    <svg
      className="chart"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="Illustrative chart of impedance in kilohms against hours since cooking, for two batches of the same dish. One batch drifts slowly and stays above the 30 kilohm deviation threshold. The other falls steeply after about four hours and crosses the threshold at 5.8 hours, where the reading is flagged."
    >
      <rect className="band" x={L} y={y(THRESHOLD)} width={R - L} height={B - y(THRESHOLD)} />
      <line className="band-edge" x1={L} y1={y(THRESHOLD)} x2={R} y2={y(THRESHOLD)} />

      {[10, 20, 30, 40].map((z) => (
        <g key={z}>
          <line className="grid-line" x1={L} y1={y(z)} x2={R} y2={y(z)} />
          <text className="axis-text num" x={L - 12} y={y(z) + 4} textAnchor="end">
            {z}
          </text>
        </g>
      ))}

      <line className="axis" x1={L} y1={T} x2={L} y2={B} />
      <line className="axis" x1={L} y1={B} x2={R} y2={B} />

      {[0, 2, 4, 6, 8, 10, 12].map((t) => (
        <g key={t}>
          <line className="axis" x1={x(t)} y1={B} x2={x(t)} y2={B + 6} />
          <text className="axis-text num" x={x(t)} y={B + 24} textAnchor="middle">
            {t}
          </text>
        </g>
      ))}

      <text className="axis-text" x={L - 12} y={T - 10} textAnchor="start">
        impedance, kΩ
      </text>


      <path className="trace-ok" pathLength={1} d={path(fresh)} />
      <path className="trace-bad" pathLength={1} d={path(spoiling)} />

      <text className="label-ok" x={x(11.7)} y={y(fresh(11.7)) - 16} textAnchor="end">
        batch A, holding
      </text>
      <text className="label-bad" x={x(11.7)} y={y(spoiling(11.7)) - 18} textAnchor="end">
        batch B, deviating
      </text>

      <line className="band-edge" x1={x(FLAG_T)} y1={y(THRESHOLD)} x2={x(FLAG_T)} y2={T + 12} />
      <circle cx={x(FLAG_T)} cy={y(THRESHOLD)} r="6" fill="var(--flag)" />
      <circle cx={x(FLAG_T)} cy={y(THRESHOLD)} r="12" fill="var(--flag)" opacity="0.22" />
      <text className="label-bad num" x={x(FLAG_T) + 14} y={T + 22}>
        flagged at 5.8 h
      </text>

      <text className="axis-text" x={L} y={H - 12}>
        Threshold drawn at 30 kΩ. Calibrated per dish, not a fixed constant.
      </text>
      <text className="axis-text" x={R} y={H - 12} textAnchor="end">
        hours since cooking
      </text>
    </svg>
  );
}
