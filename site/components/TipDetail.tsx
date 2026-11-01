/**
 * Enlarged schematic of the sensing tip, showing the three measurands the
 * Lean Canvas specifies. Not a manufacturing drawing.
 */

const W = 560;
const H = 330;
const AXIS = 150;
const BODY_L = 60;
const BODY_R = 430;
const R = 42;

export default function TipDetail() {
  return (
    <svg
      className="diagram"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="Enlarged schematic of the probe tip: two impedance electrodes as rings around the shaft, a pH junction, and a temperature sensor set behind them."
    >
      {/* shaft body */}
      <path
        className="fillsoft"
        d={`M ${BODY_L} ${AXIS - R} L ${BODY_R} ${AXIS - R} L ${W - 44} ${AXIS} L ${BODY_R} ${AXIS + R} L ${BODY_L} ${AXIS + R} Z`}
      />

      {/* impedance electrodes */}
      {[150, 232].map((x) => (
        <g key={x}>
          <rect x={x} y={AXIS - R} width={26} height={R * 2} fill="var(--ok)" opacity="0.92" />
          <rect x={x} y={AXIS - R} width={26} height={R * 2} fill="none" stroke="var(--bg-sunk)" strokeWidth="1" />
        </g>
      ))}

      {/* pH junction */}
      <circle cx={330} cy={AXIS} r="17" fill="var(--accent)" />
      <circle cx={330} cy={AXIS} r="25" fill="var(--accent)" opacity="0.2" />

      {/* temperature sensor */}
      <rect x={92} y={AXIS - 14} width={34} height={28} rx="3" fill="var(--flag)" opacity="0.9" />

      {/* callouts */}
      <g>
        <line className="lead" x1={189} y1={AXIS - R - 4} x2={189} y2={72} />
        <line className="lead" x1={189} y1={72} x2={224} y2={72} />
        <text className="ktext" x={232} y={68}>
          Impedance electrodes
        </text>
        <text className="dtext" x={232} y={86}>
          paired, read across the food
        </text>
      </g>

      <g>
        <line className="lead" x1={330} y1={AXIS + 28} x2={330} y2={252} />
        <line className="lead" x1={330} y1={252} x2={366} y2={252} />
        <text className="ktext" x={374} y={248}>
          pH junction
        </text>
      </g>

      <g>
        <line className="lead" x1={109} y1={AXIS + 18} x2={109} y2={288} />
        <line className="lead" x1={109} y1={288} x2={146} y2={288} />
        <text className="ktext" x={154} y={284}>
          Temperature sensor
        </text>
      </g>

      <text className="dtext" x={30} y={H - 10}>
        Schematic of the three measurands. Arrangement indicative.
      </text>
    </svg>
  );
}
