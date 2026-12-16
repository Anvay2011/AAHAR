import ImpedancePlot from "@/components/ImpedancePlot";
import VesselSection from "@/components/VesselSection";
import ChainDiagram from "@/components/ChainDiagram";
import AppMock from "@/components/AppMock";
import ProbeAnatomy from "@/components/ProbeAnatomy";
import Dashboard from "@/components/Dashboard";
import Reveal from "@/components/Reveal";
import Counter from "@/components/Counter";
import ScrollProgress from "@/components/ScrollProgress";
import Icon from "@/components/Icon";
import ProbeViewer from "@/components/ProbeViewer";
import SmoothScroll from "@/components/SmoothScroll";
import VesselScrub from "@/components/VesselScrub";
import GlobalNav from "@/components/GlobalNav";
import Link from "next/link";

/* Change this before deploying. */
import { CONTACT } from "@/lib/site";

const ALTERNATIVES = [
  { method: "Smell and sight", reads: "Surface odour", misses: "Masked by spices and reheating. No record." },
  { method: "Temperature logs", reads: "Holding temperature", misses: "Correct temperature, still hours past safe." },
  { method: "Fridge IoT sensors", reads: "Air in storage", misses: "Measures the room. Blind once the vessel leaves." },
  { method: "Camera hygiene AI", reads: "Surfaces and staff", misses: "Cannot see inside. Rotten-from-inside looks fine." },
  { method: "Consumer “food sniffers”", reads: "Gas above the food", misses: "Failed independent accuracy testing. Kitchen air dilutes the signal." },
];

const SPECS_A = [
  { k: "Wetted material", v: "316L stainless steel, food grade" },
  { k: "Measures", v: "Impedance, pH, temperature" },
  { k: "Sampling", v: "Randomised depth, chosen by the app" },
];
const SPECS_B = [
  { k: "Per reading", v: "Value, time, depth, photograph" },
  { k: "Log integrity", v: "Chain-linked cryptographic hash" },
  { k: "Use", v: "Handheld. Cleaned between vessels" },
];

const MODEL_A = [
  { k: "Hardware", v: "Bought outright or hired." },
  { k: "Subscription", v: "Per kitchen, per month." },
];
const MODEL_B = [
  { k: "Validation", v: "Funded by grants, not by customers." },
  { k: "Community kitchens", v: "Free logging, cross-subsidised." },
];

const VALIDATION = [
  { k: "Status", v: "Untested hypothesis. Bench validation in progress." },
  { k: "Method", v: "Scored against laboratory plate counts." },
  { k: "What it does not do", v: "Does not certify food as safe. Flags deviation, records the check." },
  { k: "The moat", v: "The calibration set. It cannot be bought." },
];

/* The two letters of intent carry the most weight, so they are set apart. */
const LOIS = [
  {
    who: "Tomorrow’s Foundation",
    what: "Pilot in government-school and midday-meal kitchens.",
    where: "Social deployment",
  },
  {
    who: "Marriott",
    what: "Commercial use case, hotel kitchens.",
    where: "Commercial deployment",
  },
];

const EVIDENCE = [
  {
    kind: "Selected",
    who: "India International Science Festival",
    what: "To represent India in Start-up Journeys.",
  },
  {
    kind: "Presented to",
    who: "Dr Jitendra Singh",
    what: "Minister of State for Science and Technology.",
  },
  {
    kind: "Research",
    who: "TIFR and ICT, Mumbai",
    what: "Internships held by the founding team.",
  },
  {
    kind: "Shortlisted",
    who: "IIT Bombay",
    what: "National Entrepreneurship Challenge, one team member.",
  },
  {
    kind: "In conversation",
    who: "Swiggy, Compass Group, schools",
    what: "Early conversations on adoption. Not agreements.",
    soft: true,
  },
];

function Specs({ items }: { items: { k: string; v: string }[] }) {
  return (
    <dl className="specs">
      {items.map((s) => (
        <div className="spec" key={s.k}>
          <dt>{s.k}</dt>
          <dd>{s.v}</dd>
        </div>
      ))}
    </dl>
  );
}

function Loi({ who, what, where }: { who: string; what: string; where: string }) {
  return (
    <div className="loi">
      <p className="loi-kind">
        <span className="num">LOI</span> Letter of intent
      </p>
      <p className="loi-who">{who}</p>
      <p className="loi-what">{what}</p>
      <p className="loi-where">{where}</p>
    </div>
  );
}

/** Section number and label, in mono. */
function SecLabel({ n, kicker }: { n: string; kicker: string }) {
  return (
    <p className="sec-label">
      <span className="sec-n" aria-hidden="true">{n}</span>
      <span className="kicker">{kicker}</span>
    </p>
  );
}

function Head({ n, kicker, title, lede }: { n: string; kicker: string; title: string; lede: string }) {
  return (
    <Reveal className="shead shead--split" stagger>
      <div className="shead-title">
        <SecLabel n={n} kicker={kicker} />
        <h2 className="h2">{title}</h2>
      </div>
      <p className="lede">{lede}</p>
    </Reveal>
  );
}

export default function Home() {
  return (
    <>
      <SmoothScroll />
      <a className="skiplink" href="#main">Skip to content</a>

      <GlobalNav variant="landing">
        <ScrollProgress />
      </GlobalNav>

      <main id="main">
        {/* ============================ HERO ============================ */}
        <section className="hero" id="top">
          <div className="wrap">
            <div className="hero-top">
              <div className="hero-copy">
                <p className="kicker hero-kicker">Freshness probe for cooked food</p>
                <h1 className="display">Spoilage begins <span className="hl">inside the vessel.</span></h1>
                <p className="lede">
                  So that is where we measure. A food-grade probe reads impedance, pH and
                  temperature at a depth the app picks, and files every reading where it cannot be
                  quietly edited.
                </p>
                <ul className="chips">
                  <li className="chip">Impedance</li>
                  <li className="chip">pH</li>
                  <li className="chip">Temperature</li>
                </ul>
                <div className="cta-row">
                  <a className="btn btn--lg" href={`mailto:${CONTACT}?subject=Pilot%20enquiry`}>
                    Request a pilot
                  </a>
                  <Link className="btn btn--ghost btn--lg" href="/portal">
                    Try the demo app &rarr;
                  </Link>
                </div>
                <div className="disclaimer">
                  <p className="fine">
                    Bench validation in progress. AAHAR flags deviation and records the check. It
                    does not certify food as safe to eat.
                  </p>
                </div>
              </div>

              <figure className="hero-fig hero-stage">
                <ProbeViewer />
                <figcaption className="stage-cap">
                  <span className="fignum num">FIG. 01</span>
                  The probe. A render of the intended design, not the built prototype.
                </figcaption>
              </figure>
            </div>
          </div>
        </section>

        {/* ========================== STAT BAND ========================= */}
        <div className="wrap">
          <Reveal className="band-stats" stagger>
            <div className="band-stat">
              <b className="num"><Counter to={118} suffix="M" /></b>
              <span>Students enrolled</span>
              <small>India&rsquo;s midday-meal scheme, cooked across thousands of kitchens.</small>
            </div>
            <div className="band-stat">
              <b className="num"><Counter to={0} /></b>
              <span>Published studies</span>
              <small>On how cooked Indian food changes electrically as it spoils.</small>
            </div>
            <div className="band-stat">
              <b className="num is-accent"><Counter to={3} /></b>
              <span>Signals per reading</span>
              <small>Impedance, pH and temperature, at a recorded depth.</small>
            </div>
            <div className="band-stat">
              <b className="num"><Counter to={6} /></b>
              <span>Weeks per pilot</span>
              <small>Scored against laboratory plate counts on the same food.</small>
            </div>
          </Reveal>
        </div>

        {/* ========================== PROBLEM =========================== */}
        <section className="section" id="problem">
          <div className="wrap">
            <SecLabel n="01" kicker="The problem" />
            <Reveal className="pull" stagger>
              <q>
                If you&rsquo;re going to eat a midday meal with the students, sit in the first four
                in the line.
              </q>
              <div className="pull-side">
                <cite>
                  Advice to Sreejani from her five-year-old brother, before the family adopted him
                  from a government home.
                </cite>
                <p className="fine">
                  He was five. He had worked it out by watching, and he was right.
                </p>
              </div>
            </Reveal>

            <Reveal className="grid3" stagger>
              <div className="point">
                <div className="point-head"><Icon name="question" /><b>Nobody can answer it</b></div>
                <span>Is this batch still good? The cook is the only judge.</span>
              </div>
              <div className="point">
                <div className="point-head"><Icon name="norecord" /><b>The check leaves no trace</b></div>
                <span>A smell test. The checked checking themselves is not evidence.</span>
              </div>
              <div className="point">
                <div className="point-head"><Icon name="grey" /><b>The grey area is the problem</b></div>
                <span>Not obviously rotten. A day or two old, and nothing to decide with.</span>
              </div>
            </Reveal>
          </div>

          {/* The kitchen photograph goes here. Put the file in public/media/
              and put this block back, with src="/media/kitchen.jpg" added:

          <div className="wrap" style={{ marginTop: "clamp(1.75rem, 3vw, var(--s6))" }}>
            <Reveal>
              <MediaSlot
                caption="A midday-meal kitchen during service."
                pending="Kitchen photograph"
                hint="Wide shot, vessels at service"
                ratio="21 / 9"
              />
            </Reveal>
          </div>
          */}
        </section>

        {/* ======================== ALTERNATIVES ======================== */}
        <section className="section section--sunk" id="alternatives">
          <div className="wrap">
            <Head
              n="02" kicker="Alternatives"
              title="Everything else reads the outside."
              lede="Five ways to check food. All five read the outside of it."
            />
            <Reveal>
              <div className="tablewrap">
                <table className="cmp">
                  <thead>
                    <tr>
                      <th scope="col">Method</th>
                      <th scope="col">Reads</th>
                      <th scope="col">Misses</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ALTERNATIVES.map((a) => (
                      <tr key={a.method}>
                        <td>{a.method}</td>
                        <td>{a.reads}</td>
                        <td>{a.misses}</td>
                      </tr>
                    ))}
                    <tr className="is-ours">
                      <td>AAHAR</td>
                      <td>Impedance, pH and temperature inside the food</td>
                      <td>Under test. That response is our hypothesis.</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ========================= STATEMENT ========================== */}
        <section className="statement">
          <div className="wrap">
            <Reveal className="statement-frame" stagger>
              <p className="kicker">Key idea</p>
              <p className="statement-t">Depth is the <span className="hl">difference.</span></p>
              <p className="statement-s">
                A fresh ladle spooned over older food passes every method above. It does not pass a
                probe that chooses its own depth.
              </p>
            </Reveal>
          </div>
        </section>

        {/* ========================== HOW IT WORKS ====================== */}
        <section className="section" id="how">
          <div className="wrap">
            <Head
              n="03" kicker="How it works"
              title="We built the obvious version first, and it failed."
              lede="Why it failed is the reason the second one measures depth."
            />

            <Reveal className="gens" stagger>
              <article className="gen">
                <p className="gen-tag">First generation, <span className="num">2025</span></p>
                <h3 className="h3">Gas sensors above the food</h3>
                <ul className="ticks">
                  <li><span>MQ-series array: ammonia, methane, VOCs</span></li>
                  <li><span>Mounted above the vessel, cloud dashboard</span></li>
                  <li><span>Built, demonstrated, gave us our first data</span></li>
                </ul>
                <div className="learned">
                  <p className="small">
                    <strong>Why it failed.</strong> Steam and LPG swamp the headspace, so it reads
                    the room. And it only sees the top layer.
                  </p>
                </div>
              </article>

              <article className="gen gen--now">
                <p className="gen-tag">Second generation, <span className="num">2026</span>, current</p>
                <h3 className="h3">An insertable probe, inside the food</h3>
                <ul className="ticks">
                  <li><span>316L probe, inserted into the food</span></li>
                  <li><span>Impedance, pH and temperature at a chosen depth</span></li>
                  <li><span>Stored with time, depth and a photograph</span></li>
                </ul>
                <div className="learned">
                  <p className="small">
                    <strong>Why depth works.</strong> The app picks the depth and stores it. Whoever
                    holds the probe cannot choose which part of the vessel gets measured.
                  </p>
                </div>
              </article>
            </Reveal>

            <VesselScrub>
              <Reveal>
                <figure className="fig" style={{ marginTop: "clamp(1.75rem, 3vw, var(--s6))" }}>
                  <div className="fig-head">
                    <b><span className="fignum num">FIG. 02</span>Why depth is the whole argument</b>
                    <span>Section through a cooking vessel, illustrative values</span>
                  </div>
                  <div className="fig-body">
                    <VesselSection />
                  </div>
                </figure>
              </Reveal>
            </VesselScrub>
          </div>
        </section>

        {/* ============================ PROBE =========================== */}
        <section className="section section--stage" id="probe">
          <div className="wrap">
            <Head
              n="04" kicker="The probe"
              title="A 316L probe, and nothing we cannot prove."
              lede="What is built, and what is deliberately not claimed."
            />

            <Reveal>
              <figure className="fig">
                <div className="fig-head">
                  <b><span className="fignum num">FIG. 03</span>Probe anatomy, with the sensing tip enlarged</b>
                  <span>Schematic, not to scale</span>
                </div>
                <div className="fig-body">
                  <ProbeAnatomy />
                </div>
              </figure>
            </Reveal>

            <Reveal className="grid2" stagger>
              <Specs items={SPECS_A} />
              <Specs items={SPECS_B} />
            </Reveal>

            <p className="fine" style={{ marginTop: "var(--s5)", maxWidth: "62ch" }}>
              Dimensions, battery life and accuracy are absent on purpose. They are not settled.
            </p>
          </div>
        </section>

        {/* ============================= APP ============================ */}
        <section className="section" id="app">
          <div className="wrap">
            <Head
              n="05" kicker="The app"
              title="A reading is useless until it is written down."
              lede="The app picks the depth, captures the reading, and files it before anyone can think about it."
            />

            <Reveal className="grid2" stagger>
              <figure className="fig">
                <div className="fig-head">
                  <b><span className="fignum num">FIG. 04</span>Paired app, after a reading</b>
                  <span>Mock-up, example values</span>
                </div>
                <div className="fig-body" style={{ display: "grid", placeItems: "center", background: "var(--bg-sunk)" }}>
                  <AppMock />
                </div>
              </figure>

              <div className="points">
                <div className="point">
                  <div className="point-head"><Icon name="depth" /><b>The app picks the depth</b></div>
                  <span>Drawn before the probe goes in. Nobody steers it to the fresh layer.</span>
                </div>
                <div className="point">
                  <div className="point-head"><Icon name="camera" /><b>A photograph every time</b></div>
                  <span>Ties the number to one vessel, at one moment.</span>
                </div>
                <div className="point">
                  <div className="point-head"><Icon name="dish" /><b>Thresholds are per dish</b></div>
                  <span>A dal and a biryani do not spoil alike.</span>
                </div>
                <div className="point">
                  <div className="point-head"><Icon name="lock" /><b>Nothing is deleted</b></div>
                  <span>A flag stays, and so does what was done about it.</span>
                </div>
              </div>
            </Reveal>

            <Reveal>
              <figure className="fig" style={{ marginTop: "clamp(1.75rem, 3vw, var(--s6))" }}>
                <div className="fig-head">
                  <b><span className="fignum num">FIG. 05</span>Kitchen dashboard, mid-service</b>
                  <span>Mock-up, example values</span>
                </div>
                <div className="fig-body">
                  <Dashboard />
                </div>
              </figure>
            </Reveal>
          </div>
        </section>

        {/* ============================= LOG ============================ */}
        <section className="section section--sunk" id="log">
          <div className="wrap">
            <Head
              n="06" kicker="The record"
              title="A reading nobody trusts is worth nothing."
              lede="Every reading carries a hash of itself and of the reading before it."
            />

            <Reveal>
              <figure className="fig">
                <div className="fig-head">
                  <b><span className="fignum num">FIG. 06</span>How the log resists editing</b>
                  <span>Three consecutive readings</span>
                </div>
                <div className="fig-body">
                  <ChainDiagram />
                </div>
              </figure>
            </Reveal>

            <Reveal className="grid3" stagger>
                <div className="point">
                  <div className="point-head"><Icon name="chain" /><b>Deleting is visible</b></div>
                  <span>Remove one and every hash after it stops matching.</span>
                </div>
                <div className="point">
                  <div className="point-head"><Icon name="count" /><b>Skipping is visible</b></div>
                  <span>Readings per week is one number an auditor can check.</span>
                </div>
                <div className="point">
                  <div className="point-head"><Icon name="photo" /><b>The photo is part of it</b></div>
                  <span>A number can be argued with. A number with a photo, less so.</span>
                </div>
            </Reveal>
          </div>
        </section>

        {/* ========================== VALIDATION ======================== */}
        <section className="section" id="validation">
          <div className="wrap">
            <Head
              n="07" kicker="Validation"
              title="Where the science actually stands."
              lede="No published work exists on this. That is our opening and our main risk."
            />

            <Reveal>
              <figure className="fig" style={{ marginBottom: "clamp(1.75rem, 3vw, var(--s6))" }}>
                <div className="fig-head">
                  <b>
                    <span className="fignum num">FIG. 07</span>
                    What we expect to see, and are testing for
                  </b>
                  <span>Illustrative, not measured data</span>
                </div>
                <div className="fig-body">
                  <ImpedancePlot />
                </div>
              </figure>
            </Reveal>

            <Reveal className="metrics" stagger>
              <div className="metric">
                <p className="metric-k">Sensitivity against plate counts</p>
                <p className="metric-v"><span className="num">90</span><em>% target</em></p>
                <p className="metric-d">Scored on the samples a laboratory scores.</p>
              </div>
              <div className="metric">
                <p className="metric-k">Kitchens in active pilot</p>
                <p className="metric-v is-none">None yet</p>
                <p className="metric-d">Recruiting the first six-week pilot now.</p>
              </div>
              <div className="metric">
                <p className="metric-k">Readings per kitchen per week</p>
                <p className="metric-v is-none">Not yet measured</p>
                <p className="metric-d">Shows whether a device is used or shelved.</p>
              </div>
            </Reveal>

            <Reveal className="grid2" stagger>
              <Specs items={VALIDATION.slice(0, 2)} />
              <Specs items={VALIDATION.slice(2)} />
            </Reveal>
          </div>
        </section>

        {/* ============================ WHO ============================= */}
        <section className="section section--sunk" id="who">
          <div className="wrap">
            <Head
              n="08" kicker="Who it is for"
              title="Kitchens that already have to prove something."
              lede="One side pays for the device. The other side is why it exists."
            />

            <Reveal className="gens" stagger>
              <article className="gen">
                <p className="gen-tag">Commercial</p>
                <h3 className="h3">Kitchens under inspection</h3>
                <ul className="ticks">
                  <li><span>Hotel chains and mid-sized hotels</span></li>
                  <li><span>Cloud kitchens</span></li>
                  <li><span>Institutional and corporate catering</span></li>
                  <li><span>Delivery platforms wanting supplier accountability</span></li>
                </ul>
                <div className="learned">
                  <p className="small">
                    <strong>Where we start.</strong> Cloud kitchens and mid-sized hotels in
                    Bangalore, and anyone who has had an inspection notice and needs evidence.
                  </p>
                </div>
              </article>

              <article className="gen gen--now">
                <p className="gen-tag">Social</p>
                <h3 className="h3">Community and midday-meal kitchens</h3>
                <ul className="ticks">
                  <li><span>Government-school kitchens under PM-POSHAN</span></li>
                  <li><span>NGO-run community kitchens</span></li>
                  <li><span>Children&rsquo;s homes and shelters</span></li>
                </ul>
                <div className="learned">
                  <p className="small">
                    <strong>Free, and paid for elsewhere.</strong> This is where the problem
                    started. It is not where the money is, so the commercial side funds it.
                  </p>
                </div>
              </article>
            </Reveal>

            <Reveal className="grid2" stagger>
              <Specs items={MODEL_A} />
              <Specs items={MODEL_B} />
            </Reveal>
          </div>
        </section>

        {/* ============================ IMPACT ========================== */}
        <section className="section" id="impact">
          <div className="wrap">
            <Head
              n="09" kicker="Impact"
              title="What changes if this works."
              lede="Stated as intent, because no pilot has finished yet."
            />

            <Reveal className="grid2" stagger>
              <div className="point">
                <div className="point-head"><Icon name="dish" /><b>Children get the meal the scheme already pays for</b></div>
                <span>
                  For many of the students enrolled under PM-POSHAN this is the main meal of the
                  day. A spoiled batch is not an inconvenience, it is a day without food and a day
                  of lost learning.
                </span>
              </div>
              <div className="point">
                <div className="point-head"><Icon name="lock" /><b>A kitchen can prove it checked</b></div>
                <span>
                  An inspector, a parent or a delivery platform sees a dated record with a depth
                  and a photograph, instead of taking somebody&rsquo;s word for it.
                </span>
              </div>
              <div className="point">
                <div className="point-head"><Icon name="count" /><b>Less food thrown away on a guess</b></div>
                <span>
                  A doubtful batch today is either served or binned. A number lets a kitchen serve
                  what is fine and discard only what is not.
                </span>
              </div>
              <div className="point">
                <div className="point-head"><Icon name="chain" /><b>A dataset that does not exist yet</b></div>
                <span>
                  Nobody has published how the electrical properties of cooked Indian food change
                  as it spoils. We intend to publish ours.
                </span>
              </div>
            </Reveal>

            <p className="fine" style={{ marginTop: "var(--s5)", maxWidth: "64ch" }}>
              None of this is demonstrated yet. The six-week pilots, scored against laboratory
              plate counts, are how we find out whether any of it holds.
            </p>
          </div>
        </section>

        {/* =========================== EVIDENCE ========================= */}
        <section className="section section--sunk" id="evidence">
          <div className="wrap">
            <Head n="10" kicker="Evidence"
              title="Where we have got to." lede="Stated plainly, with who said it." />

            <Reveal className="lois" stagger>
              {LOIS.map((l) => (
                <Loi key={l.who} {...l} />
              ))}
            </Reveal>

            <p className="fine loi-note">
              A letter of intent is a non-binding statement of interest, not a purchase order. We
              have no revenue and no completed pilot.
            </p>

            <Reveal className="evlist" stagger>
              {EVIDENCE.map((e) => (
                <div className={`evrow${e.soft ? " is-soft" : ""}`} key={e.who}>
                  <p className="evrow-kind">{e.kind}</p>
                  <p className="evrow-who">{e.who}</p>
                  <p className="evrow-what">{e.what}</p>
                </div>
              ))}
            </Reveal>
          </div>
        </section>

        {/* ============================= TEAM =========================== */}
        <section className="section" id="team">
          <div className="wrap">
            <Head n="11" kicker="Team"
              title="Two founders, one problem." lede="One works on the kitchens. One works on the hardware." />
            <Reveal className="people" stagger>
              <div className="person">
                <div className="person-top">
                  <div className="avatar" aria-hidden="true">SB</div>
                  <div className="flow-s">
                    <b>Sreejani Bhaduri</b>
                    <span>Founder</span>
                  </div>
                </div>
                <p>Problem research, kitchen relationships and partnerships.</p>
              </div>
              <div className="person">
                <div className="person-top">
                  <div className="avatar" aria-hidden="true">AV</div>
                  <div className="flow-s">
                    <b>Anvay Varshney</b>
                    <span>Co-founder &amp; CTO</span>
                  </div>
                </div>
                <p>Hardware and firmware: the probe, the sensing, the app and the logging chain.</p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ============================= CTA ============================ */}
        <section className="section close" id="pilot">
          <div className="wrap">
            <Reveal className="close-grid" stagger>
              <div>
                <p className="kicker">Pilot</p>
                <h2 className="h2">Let us measure your kitchen for six weeks.</h2>
              </div>
              <div>
                <p className="body">
                  We install a probe, train your staff in ten minutes, and score it against
                  laboratory plate counts. You keep the log. We get calibration data.
                </p>
                <div className="cta-row" style={{ marginTop: "var(--s5)" }}>
                  <a className="btn btn--lg" href={`mailto:${CONTACT}?subject=Pilot%20enquiry`}>
                    Request a pilot
                  </a>
                  <a className="btn btn--ghost btn--lg" href={`mailto:${CONTACT}?subject=AAHAR%20enquiry`}>
                    Ask a question
                  </a>
                </div>
                <p className="fine" style={{ marginTop: "var(--s4)" }}>
                  Community kitchens are not charged.
                </p>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="foot">
        <div className="wrap foot-in">
          <div>
            <p className="h3">AAHAR</p>
            <p className="fine">Freshness at your fingertips</p>
            <p className="fine" style={{ marginTop: "var(--s3)" }}>
              Automated Alert for Hygiene and Adulteration Risk
            </p>
          </div>
          <div style={{ display: "grid", gap: "var(--s3)" }}>
            <p className="fine">
              AAHAR flags deviation and records verification. It does not certify food as safe to
              eat, and is not a substitute for statutory inspection. Impedance response in cooked
              food is an untested hypothesis; bench validation is in progress.
            </p>
            <p className="fine">
              Conrad Challenge 2026&ndash;27. <a href={`mailto:${CONTACT}`}>{CONTACT}</a>
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
