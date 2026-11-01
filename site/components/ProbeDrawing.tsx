/**
 * Schematic elevation of the probe. A labelled anatomy drawing, not a
 * manufacturing drawing — no dimensions are given, because none are settled.
 */

const W = 920;
const H = 330;

const AXIS = 182;
const HANDLE_L = 56;
const HANDLE_R = 268;
const SHAFT_R = 800;
const TIP_R = 876;
const SHAFT_H = 13;

export default function ProbeDrawing() {
  return (
    <svg
      className="diagram"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="Schematic side view of the probe: handle and electronics at one end, a sealed joint, a 316L stainless shaft, and a sensing tip at the other end."
    >
      {/* centre line */}
      <line className="dim" x1={30} y1={AXIS} x2={W - 20} y2={AXIS} strokeDasharray="14 4 3 4" opacity="0.5" />

      {/* handle */}
      <rect className="fillsoft" x={HANDLE_L} y={AXIS - 48} width={HANDLE_R - HANDLE_L} height={96} rx="14" />
      <rect
        x={HANDLE_L + 22}
        y={AXIS - 26}
        width={84}
        height={52}
        rx="4"
        fill="var(--bg-sunk)"
        stroke="var(--accent)"
        strokeWidth="1.5"
      />
      <circle cx={HANDLE_R - 44} cy={AXIS} r="13" fill="none" stroke="var(--tx-3)" strokeWidth="1.5" />
      <circle cx={HANDLE_R - 44} cy={AXIS} r="4.5" className="accentfill" />

      {/* sealed joint */}
      <rect className="fillsoft" x={HANDLE_R} y={AXIS - 24} width={34} height={48} rx="3" />
      {[0, 1, 2].map((i) => (
        <line
          key={i}
          className="dim"
          x1={HANDLE_R + 9 + i * 8}
          y1={AXIS - 19}
          x2={HANDLE_R + 9 + i * 8}
          y2={AXIS + 19}
        />
      ))}

      {/* shaft */}
      <rect
        className="fillsoft"
        x={HANDLE_R + 34}
        y={AXIS - SHAFT_H}
        width={SHAFT_R - HANDLE_R - 34}
        height={SHAFT_H * 2}
        rx="2"
      />
      {/* depth graduations along the shaft */}
      {Array.from({ length: 11 }, (_, i) => HANDLE_R + 76 + i * 46).map((gx, i) => (
        <line
          key={gx}
          className="dim"
          x1={gx}
          y1={AXIS - SHAFT_H}
          x2={gx}
          y2={AXIS - SHAFT_H + (i % 2 === 0 ? 10 : 6)}
        />
      ))}

      {/* sensing tip */}
      <path
        className="accentfill"
        d={`M ${SHAFT_R} ${AXIS - SHAFT_H} L ${TIP_R} ${AXIS} L ${SHAFT_R} ${AXIS + SHAFT_H} Z`}
      />
      <rect x={SHAFT_R - 56} y={AXIS - SHAFT_H} width={10} height={SHAFT_H * 2} fill="var(--ok)" />
      <rect x={SHAFT_R - 34} y={AXIS - SHAFT_H} width={10} height={SHAFT_H * 2} fill="var(--ok)" />

      {/* callouts above */}
      <g>
        <line className="lead" x1={HANDLE_L + 64} y1={AXIS - 52} x2={HANDLE_L + 64} y2={84} />
        <line className="lead" x1={HANDLE_L + 64} y1={84} x2={HANDLE_L + 108} y2={84} />
        <text className="ktext" x={HANDLE_L + 116} y={80}>
          Handle and electronics
        </text>
        <text className="dtext" x={HANDLE_L + 116} y={98}>
          battery, radio, capture button
        </text>
      </g>

      <g>
        <line className="lead" x1={HANDLE_R + 17} y1={AXIS + 28} x2={HANDLE_R + 17} y2={272} />
        <line className="lead" x1={HANDLE_R + 17} y1={272} x2={HANDLE_R + 58} y2={272} />
        <text className="ktext" x={HANDLE_R + 66} y={268}>
          Sealed joint
        </text>
        <text className="dtext" x={HANDLE_R + 66} y={286}>
          washdown between vessels
        </text>
      </g>

      <g>
        <line className="lead" x1={600} y1={AXIS - SHAFT_H - 6} x2={600} y2={128} />
        <line className="lead" x1={600} y1={128} x2={640} y2={128} />
        <text className="ktext" x={648} y={124}>
          316L stainless shaft
        </text>
        <text className="dtext" x={648} y={142}>
          food grade, graduated
        </text>
      </g>

      <g>
        <line className="lead" x1={SHAFT_R - 24} y1={AXIS + SHAFT_H + 6} x2={SHAFT_R - 24} y2={236} />
        <line className="lead" x1={SHAFT_R - 24} y1={236} x2={SHAFT_R - 74} y2={236} />
        <text className="atext" x={SHAFT_R - 82} y={232} textAnchor="end">
          Sensing tip
        </text>
        <text className="dtext" x={SHAFT_R - 82} y={250} textAnchor="end">
          impedance, pH, temperature
        </text>
      </g>

      <text className="dtext" x={30} y={H - 10}>
        Schematic. Proportions indicative, dimensions not yet fixed.
      </text>
    </svg>
  );
}
