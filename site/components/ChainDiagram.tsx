/**
 * How the log resists editing: each reading carries a hash over its own
 * contents plus the hash of the reading before it.
 */

const CARDS = [
  { n: "reading 114", at: "11:42", d: "44 mm", h: "9f2c…", prev: "—" },
  { n: "reading 115", at: "13:05", d: "97 mm", h: "41ab…", prev: "9f2c…" },
  { n: "reading 116", at: "16:20", d: "152 mm", h: "c7d0…", prev: "41ab…" },
];

const CARD_W = 252;
const CARD_H = 146;
const GAP = 52;
const PAD = 2;
const H = 196;

export default function ChainDiagram() {
  const W = CARDS.length * CARD_W + (CARDS.length - 1) * GAP + PAD * 2;
  return (
    <svg
      className="diagram"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="Three consecutive readings. Each stores a hash of its own contents together with the hash of the previous reading, so editing an earlier reading breaks every hash after it."
    >
      {CARDS.map((c, i) => {
        const x = PAD + i * (CARD_W + GAP);
        return (
          <g key={c.n}>
            <rect className="hashbox" x={x} y={16} width={CARD_W} height={CARD_H} rx="4" />
            <text className="ktext" x={x + 20} y={42}>
              {c.n}
            </text>
            <text className="dtext num" x={x + 20} y={66}>
              {c.at}
            </text>
            <text className="dtext num" x={x + CARD_W - 22} y={66} textAnchor="end">
              {c.d}
            </text>
            <line className="dim" x1={x + 20} y1={84} x2={x + CARD_W - 22} y2={84} />
            <text className="dtext" x={x + 20} y={108}>
              previous
            </text>
            <text className="dtext num" x={x + CARD_W - 22} y={108} textAnchor="end">
              {c.prev}
            </text>
            <text className="dtext" x={x + 20} y={136}>
              hash
            </text>
            <text className="atext num" x={x + CARD_W - 22} y={136} textAnchor="end">
              {c.h}
            </text>

            {i < CARDS.length - 1 && (
              <g>
                <line className="lead" x1={x + CARD_W + 6} y1={108} x2={x + CARD_W + GAP - 14} y2={108} />
                <path
                  className="accentfill"
                  d={`M ${x + CARD_W + GAP - 14} 102 L ${x + CARD_W + GAP - 3} 108 L ${x + CARD_W + GAP - 14} 114 Z`}
                />
              </g>
            )}
          </g>
        );
      })}
      <text className="dtext" x={PAD} y={H - 10}>
        Edit reading 114 and the hashes on 115 and 116 stop matching. The gap is visible to an auditor.
      </text>
    </svg>
  );
}
