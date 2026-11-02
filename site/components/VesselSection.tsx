/**
 * Cross-section through an institutional cooking vessel, and the page's
 * central argument made visible: the surface of a topped-up vessel reads
 * fine, and the food underneath does not.
 *
 * Scroll drives three things (GSAP in VesselScrub, CSS keyframes as the
 * fallback): the probe descends, the older food below the fresh layer is
 * revealed, and the reading taken at depth appears.
 *
 * Every value here is illustrative. The figure caption says so.
 */

const W = 1120;
const H = 508;

const FOOD_TOP = 132; // depth 0 mm
const FOOD_BOT = 442; // depth 200 mm
const PPM = (FOOD_BOT - FOOD_TOP) / 200;
const dy = (mm: number) => FOOD_TOP + mm * PPM;

const VES_L = 238;
const VES_R = 688;
const RIM = 34;
const TOP_LAYER = 38; // mm of freshly added food
const WALL = 7;

const PROBE_X = 470;
const SAMPLES = [44, 97, 152];
const PROBE_MM = 152;

const PANEL_X = 742;
const PANEL_W = 346;

/** the food body, used both as a fill and as a clip */
const FOOD_PATH = `M ${VES_L + WALL} ${FOOD_TOP}
  L ${VES_L + WALL} ${FOOD_BOT - 32}
  Q ${VES_L + WALL} ${FOOD_BOT + 15} ${VES_L + WALL + 50} ${FOOD_BOT + 15}
  L ${VES_R - WALL - 50} ${FOOD_BOT + 15}
  Q ${VES_R - WALL} ${FOOD_BOT + 15} ${VES_R - WALL} ${FOOD_BOT - 32}
  L ${VES_R - WALL} ${FOOD_TOP} Z`;

function Readout({
  y,
  tag,
  value,
  unit,
  verdict,
  tone,
  className,
}: {
  y: number;
  tag: string;
  value: string;
  unit: string;
  verdict: string;
  tone: "ok" | "flag";
  className?: string;
}) {
  const col = tone === "ok" ? "var(--ok)" : "var(--flag)";
  return (
    <g className={className}>
      <rect
        x={PANEL_X}
        y={y}
        width={PANEL_W}
        height={104}
        rx="4"
        fill="var(--bg-sunk)"
        stroke={col}
        strokeOpacity="0.45"
        strokeWidth="1"
      />
      <rect x={PANEL_X} y={y} width="3" height={104} fill={col} />
      <text className="dtext" x={PANEL_X + 20} y={y + 26}>
        {tag}
      </text>
      <text
        x={PANEL_X + 20}
        y={y + 68}
        fill={col}
        style={{ fontSize: 30, fontWeight: 500, letterSpacing: "-0.03em" }}
        className="num"
      >
        {value}
      </text>
      <text className="dtext num" x={PANEL_X + 20 + value.length * 17.5} y={y + 68}>
        {unit}
      </text>
      <text className="dtext" x={PANEL_X + 20} y={y + 90} fill={col} opacity="0.9">
        {verdict}
      </text>
    </g>
  );
}

export default function VesselSection() {
  return (
    <svg
      className="diagram"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="Cross-section of a cooking vessel. A freshly added layer about 38 millimetres deep sits over older food. A surface method reads 41.6 kilohms there and passes the batch. The probe, inserted to 152 millimetres with readings also taken at 44 and 97 millimetres, reads 27.2 kilohms in the older food below and flags it. All values illustrative."
    >
      <defs>
        {/* the older food: warm, and darker with depth */}
        <linearGradient id="vs-old" x1="0" y1={dy(TOP_LAYER)} x2="0" y2={FOOD_BOT + 15} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--diag-old)" />
          <stop offset="1" stopColor="var(--diag-old-deep)" />
        </linearGradient>

        {/* speckle, so the deep food reads as matter rather than a flat fill */}
        <pattern id="vs-murk" width="15" height="15" patternUnits="userSpaceOnUse">
          <rect width="15" height="15" fill="none" />
          <circle cx="3.5" cy="4" r="1.35" fill="var(--diag-murk)" opacity="0.55" />
          <circle cx="11" cy="9.5" r="1.05" fill="var(--diag-murk)" opacity="0.4" />
          <circle cx="7.5" cy="13" r="0.7" fill="var(--diag-murk)" opacity="0.5" />
        </pattern>

        <clipPath id="vs-food">
          <path d={FOOD_PATH} />
        </clipPath>

        {/* GSAP shortens this rect to hold the truth back; without it the
            figure is simply drawn finished. */}
        <clipPath id="vs-wipe">
          <rect
            className="spoil-clip"
            x={VES_L}
            y={dy(TOP_LAYER)}
            width={VES_R - VES_L}
            height={FOOD_BOT + 18 - dy(TOP_LAYER)}
          />
        </clipPath>
      </defs>

      {/* ---------------- depth scale ---------------- */}
      {[0, 50, 100, 150, 200].map((mm) => (
        <g key={mm}>
          <line className="dim" x1={192} y1={dy(mm)} x2={VES_L - 10} y2={dy(mm)} strokeDasharray="2 4" />
          <text className="dtext num" x={184} y={dy(mm) + 4} textAnchor="end">
            {mm}
          </text>
        </g>
      ))}
      <text className="dtext" x={184} y={dy(0) - 22} textAnchor="end">
        depth, mm
      </text>

      {/* ---------------- vessel ---------------- */}
      <path
        className="fillsoft"
        d={`M ${VES_L} ${FOOD_TOP - RIM}
            L ${VES_L} ${FOOD_BOT - 30}
            Q ${VES_L} ${FOOD_BOT + 22} ${VES_L + 54} ${FOOD_BOT + 22}
            L ${VES_R - 54} ${FOOD_BOT + 22}
            Q ${VES_R} ${FOOD_BOT + 22} ${VES_R} ${FOOD_BOT - 30}
            L ${VES_R} ${FOOD_TOP - RIM} Z`}
      />

      {/* what every surface method assumes is in there: one even, fresh mass */}
      <path d={FOOD_PATH} fill="var(--diag-fresh)" />

      {/* ---------------- the truth, wiped in downward ---------------- */}
      <g clipPath="url(#vs-food)">
        <g clipPath="url(#vs-wipe)">
          <g className="spoil-wipe">
            <rect
              x={VES_L}
              y={dy(TOP_LAYER)}
              width={VES_R - VES_L}
              height={FOOD_BOT + 18 - dy(TOP_LAYER)}
              fill="url(#vs-old)"
            />
            <rect
              x={VES_L}
              y={dy(TOP_LAYER)}
              width={VES_R - VES_L}
              height={FOOD_BOT + 18 - dy(TOP_LAYER)}
              fill="url(#vs-murk)"
            />
          </g>
        </g>
      </g>

      {/* boundary between the fresh ladle and everything under it */}
      <line
        className="dim"
        x1={VES_L + WALL}
        y1={dy(TOP_LAYER)}
        x2={VES_R - WALL}
        y2={dy(TOP_LAYER)}
        strokeDasharray="5 4"
      />
      <line className="outline" x1={VES_L + WALL} y1={FOOD_TOP} x2={VES_R - WALL} y2={FOOD_TOP} />

      {/* ---------------- callouts ---------------- */}
      <line className="lead" x1={VES_R - 58} y1={dy(TOP_LAYER / 2)} x2={PANEL_X - 14} y2={dy(TOP_LAYER / 2)} />
      <text className="ktext" x={VES_L + WALL + 16} y={dy(TOP_LAYER / 2) + 5}>
        Fresh layer, added at service
      </text>

      <text className="ktext" x={VES_L + WALL + 16} y={dy(96)}>
        Older food underneath
      </text>
      <text className="dtext" x={VES_L + WALL + 16} y={dy(96) + 18}>
        hours further along, and unseen
      </text>

      {/* ---------------- probe ---------------- */}
      <g className="probe-group">
        <rect className="fillsoft" x={PROBE_X - 19} y={30} width={38} height={40} rx="3" />
        <line className="probe" x1={PROBE_X} y1={70} x2={PROBE_X} y2={dy(PROBE_MM)} />
        <path
          className="accentfill"
          d={`M ${PROBE_X - 6} ${dy(PROBE_MM) - 13} L ${PROBE_X + 6} ${dy(PROBE_MM) - 13} L ${PROBE_X} ${dy(PROBE_MM) + 8} Z`}
        />
      </g>
      <text className="ktext" x={PROBE_X + 30} y={48}>
        316L probe
      </text>
      <text className="dtext" x={PROBE_X + 30} y={66}>
        depth set by the app, not the operator
      </text>

      {/* recorded readings */}
      {SAMPLES.map((mm, i) => (
        <g key={mm} className="sample-mark" style={{ animationDelay: `${1150 + i * 160}ms` }}>
          {mm === PROBE_MM && <circle cx={PROBE_X} cy={dy(mm)} r="15" fill="var(--accent)" opacity="0.2" />}
          <circle
            cx={PROBE_X}
            cy={dy(mm)}
            r={mm === PROBE_MM ? 7 : 6}
            fill={mm === PROBE_MM ? "var(--accent)" : "var(--bg)"}
            stroke="var(--accent)"
            strokeWidth="2"
          />
          <text className="atext num" x={PROBE_X + 18} y={dy(mm) + 4}>
            {mm} mm
          </text>
        </g>
      ))}

      {/* ---------------- the two readings, side by side ---------------- */}
      <Readout
        y={dy(TOP_LAYER / 2) - 52}
        tag="A surface method, at the top"
        value="41.6"
        unit="kΩ"
        verdict="Within range. Batch passes."
        tone="ok"
      />
      <Readout
        y={dy(PROBE_MM) - 52}
        tag={`AAHAR, at ${PROBE_MM} mm`}
        value="27.2"
        unit="kΩ"
        verdict="Outside range. Batch flagged."
        tone="flag"
        className="deep-readout"
      />
      <line className="lead deep-readout" x1={PROBE_X + 76} y1={dy(PROBE_MM)} x2={PANEL_X - 14} y2={dy(PROBE_MM)} />

      <text className="dtext" x={VES_L} y={H - 14}>
        Illustrative values. Because the depth is chosen by the app and stored with the reading, topping up the vessel does not pass.
      </text>
    </svg>
  );
}
