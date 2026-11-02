/**
 * Schematic elevation of the probe with an enlarged detail of the sensing
 * tip. One drawing rather than two, so the probe section is not four
 * back-to-back vector figures.
 *
 * Deliberately not a manufacturing drawing: no dimensions are given, because
 * none are settled.
 */

const W = 1040;
const H = 592;

/* ---- elevation ---- */
const AXIS = 134;
const HANDLE_L = 52;
const HANDLE_R = 278;
const JOINT_W = 34;
const SHAFT_R = 846;
const TIP_R = 912;
const SHAFT_H = 13;

/* ---- detail circle on the elevation ---- */
const DET_CX = 872;
const DET_CY = AXIS;
const DET_R = 46;

/* ---- detail panel ---- */
const P_L = 316;
const P_R = 1012;
const P_T = 288;
const P_B = 564;

/* ---- enlarged tip, inside the panel ---- */
const T_AXIS = 424;
const T_L = 358;
const T_BODY_R = 866;
const T_TIP = 952;
const T_H = 46;

export default function ProbeAnatomy() {
  return (
    <svg
      className="diagram"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="Schematic side view of the probe — handle and electronics, a sealed joint, a graduated 316L stainless shaft, and a sensing tip — with an enlarged detail of the tip showing two paired impedance electrodes, a pH junction and a temperature sensor set behind them."
    >
      {/* ===================== ELEVATION ===================== */}

      <line className="dim" x1={30} y1={AXIS} x2={W - 24} y2={AXIS} strokeDasharray="14 4 3 4" opacity="0.5" />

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
      <rect className="fillsoft" x={HANDLE_R} y={AXIS - 24} width={JOINT_W} height={48} rx="3" />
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
        x={HANDLE_R + JOINT_W}
        y={AXIS - SHAFT_H}
        width={SHAFT_R - HANDLE_R - JOINT_W}
        height={SHAFT_H * 2}
        rx="2"
      />
      {Array.from({ length: 11 }, (_, i) => HANDLE_R + JOINT_W + 42 + i * 46).map((gx, i) => (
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
      <rect x={SHAFT_R - 58} y={AXIS - SHAFT_H} width={10} height={SHAFT_H * 2} fill="var(--ok)" />
      <rect x={SHAFT_R - 36} y={AXIS - SHAFT_H} width={10} height={SHAFT_H * 2} fill="var(--ok)" />
      <path
        className="accentfill"
        d={`M ${SHAFT_R} ${AXIS - SHAFT_H} L ${TIP_R} ${AXIS} L ${SHAFT_R} ${AXIS + SHAFT_H} Z`}
      />

      {/* elevation callouts */}
      <g>
        <line className="lead" x1={HANDLE_L + 64} y1={AXIS - 52} x2={HANDLE_L + 64} y2={62} />
        <line className="lead" x1={HANDLE_L + 64} y1={62} x2={HANDLE_L + 106} y2={62} />
        <text className="ktext" x={HANDLE_L + 114} y={58}>
          Handle and electronics
        </text>
        <text className="dtext" x={HANDLE_L + 114} y={76}>
          battery, radio, capture button
        </text>
      </g>

      <g>
        <line className="lead" x1={HANDLE_R + 17} y1={AXIS + 28} x2={HANDLE_R + 17} y2={228} />
        <line className="lead" x1={HANDLE_R + 17} y1={228} x2={HANDLE_R + 56} y2={228} />
        <text className="ktext" x={HANDLE_R + 64} y={224}>
          Sealed joint
        </text>
        <text className="dtext" x={HANDLE_R + 64} y={242}>
          washdown between vessels
        </text>
      </g>

      <g>
        <line className="lead" x1={600} y1={AXIS - SHAFT_H - 6} x2={600} y2={96} />
        <line className="lead" x1={600} y1={96} x2={640} y2={96} />
        <text className="ktext" x={648} y={92}>
          316L stainless shaft
        </text>
        <text className="dtext" x={648} y={110}>
          food grade, graduated
        </text>
      </g>

      {/* ===================== DETAIL LINK ===================== */}

      <circle cx={DET_CX} cy={DET_CY} r={DET_R} fill="none" stroke="var(--accent)" strokeWidth="1.25" />
      <text className="atext" x={DET_CX} y={DET_CY - DET_R - 10} textAnchor="middle">
        DETAIL A
      </text>
      <line className="lead" x1={DET_CX + 33} y1={DET_CY + 33} x2={P_R} y2={P_T} />
      <line className="lead" x1={DET_CX - 33} y1={DET_CY + 33} x2={P_L} y2={P_T} />

      {/* ===================== DETAIL PANEL ===================== */}

      <rect
        x={P_L}
        y={P_T}
        width={P_R - P_L}
        height={P_B - P_T}
        rx="4"
        fill="var(--bg-sunk)"
        stroke="var(--line-loud)"
        strokeWidth="1"
      />
      <text className="atext" x={P_L + 18} y={P_T + 26}>
        DETAIL A
      </text>
      <text className="dtext" x={P_L + 96} y={P_T + 26}>
        the sensing tip, enlarged
      </text>

      {/* enlarged shaft and tip */}
      <path
        className="fillsoft"
        d={`M ${T_L} ${T_AXIS - T_H} L ${T_BODY_R} ${T_AXIS - T_H} L ${T_TIP} ${T_AXIS} L ${T_BODY_R} ${T_AXIS + T_H} L ${T_L} ${T_AXIS + T_H} Z`}
      />

      {/* paired impedance electrodes */}
      {[640, 726].map((x) => (
        <g key={x}>
          <rect x={x} y={T_AXIS - T_H} width={32} height={T_H * 2} fill="var(--ok)" opacity="0.92" />
          <rect x={x} y={T_AXIS - T_H} width={32} height={T_H * 2} fill="none" stroke="var(--bg-sunk)" strokeWidth="1" />
        </g>
      ))}

      {/* pH junction */}
      <circle cx={818} cy={T_AXIS} r="28" fill="var(--accent)" opacity="0.2" />
      <circle cx={818} cy={T_AXIS} r="19" fill="var(--accent)" />

      {/* temperature sensor */}
      <rect x={430} y={T_AXIS - 16} width={42} height={32} rx="3" fill="var(--flag)" opacity="0.9" />

      {/* detail callouts */}
      <g>
        <line className="lead" x1={684} y1={T_AXIS - T_H - 4} x2={684} y2={P_T + 54} />
        <line className="lead" x1={684} y1={P_T + 54} x2={724} y2={P_T + 54} />
        <text className="ktext" x={732} y={P_T + 50}>
          Impedance electrodes
        </text>
        <text className="dtext" x={732} y={P_T + 68}>
          paired, read across the food
        </text>
      </g>

      <g>
        <line className="lead" x1={818} y1={T_AXIS + 32} x2={818} y2={P_B - 32} />
        <line className="lead" x1={818} y1={P_B - 32} x2={856} y2={P_B - 32} />
        <text className="ktext" x={864} y={P_B - 36}>
          pH junction
        </text>
      </g>

      <g>
        <line className="lead" x1={451} y1={T_AXIS + 20} x2={451} y2={P_B - 32} />
        <line className="lead" x1={451} y1={P_B - 32} x2={489} y2={P_B - 32} />
        <text className="ktext" x={497} y={P_B - 36}>
          Temperature sensor
        </text>
      </g>

      <text className="dtext" x={30} y={H - 10}>
        Schematic. Proportions indicative, arrangement indicative, dimensions not yet fixed.
      </text>
    </svg>
  );
}
