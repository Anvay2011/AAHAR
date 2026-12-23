/**
 * Mock of the kitchen dashboard. Every value is an example — the figure
 * caption says so. Sparkline shapes are generated from fixed seeds so the
 * render is identical on the server and in the browser.
 */

type Vessel = { dish: string; vessel: string; depth: string; value: string; state: "ok" | "flag" | "due" };

const VESSELS: Vessel[] = [
  { dish: "Dal fry", vessel: "V4", depth: "152 mm", value: "38.4", state: "ok" },
  { dish: "Jeera rice", vessel: "V1", depth: "88 mm", value: "40.9", state: "ok" },
  { dish: "Mixed veg", vessel: "V7", depth: "121 mm", value: "27.2", state: "flag" },
  { dish: "Sambar", vessel: "V2", depth: "164 mm", value: "36.1", state: "ok" },
  { dish: "Chicken curry", vessel: "V9", depth: "104 mm", value: "33.8", state: "ok" },
  { dish: "Rajma", vessel: "V5", depth: "140 mm", value: "—", state: "due" },
  { dish: "Curd rice", vessel: "V3", depth: "72 mm", value: "42.6", state: "ok" },
  { dish: "Paneer butter masala", vessel: "V8", depth: "133 mm", value: "29.5", state: "flag" },
];

/* deterministic pseudo-random walk, seeded per card */
function spark(seed: number, falling: boolean) {
  const pts: string[] = [];
  let v = 0.72;
  for (let i = 0; i < 18; i++) {
    const n = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
    const jitter = (n - Math.floor(n) - 0.5) * 0.1;
    v += jitter - (falling ? i * 0.019 : 0.002);
    const y = 26 - Math.max(0.06, Math.min(0.95, v)) * 24;
    pts.push(`${(i * (104 / 17)).toFixed(1)},${y.toFixed(1)}`);
  }
  return `M ${pts.join(" L ")}`;
}

const LABEL: Record<Vessel["state"], string> = { ok: "In range", flag: "Deviation", due: "Reading due" };

export default function Dashboard() {
  return (
    <div className="dash" role="img" aria-label="Mock-up of the kitchen dashboard showing eight vessels in service. Five are in range, two are flagged for deviation, and one reading is due.">
      <div className="dash-head">
        <div className="dash-title">
          <b>Kitchen 02 — Bengaluru</b>
          <span className="num">Service 12:00–15:00 · 8 vessels live</span>
        </div>
        <div className="dash-tags">
          <span className="dash-tag is-ok">5 in range</span>
          <span className="dash-tag is-flag">2 flagged</span>
          <span className="dash-tag">1 due</span>
        </div>
      </div>

      <div className="dash-grid">
        {VESSELS.map((v, i) => (
          <article className={`dash-card is-${v.state}`} key={v.vessel}>
            <div className="dash-card-top">
              <b>{v.dish}</b>
              <span className="num">{v.vessel}</span>
            </div>
            <svg className="spark" viewBox="0 0 104 28" preserveAspectRatio="none" aria-hidden="true">
              <path pathLength={1} d={spark(i + 1, v.state === "flag")} />
            </svg>
            <div className="dash-card-foot">
              <span className="dash-val num">
                {v.value}
                {v.value !== "—" ? <em> kΩ</em> : null}
              </span>
              <span className="num">{v.depth}</span>
            </div>
            <span className="dash-state">{LABEL[v.state]}</span>
          </article>
        ))}
      </div>
    </div>
  );
}
