/* Shown on every page of the demo app. The portal and console run on
   made-up data, and a judge must never mistake it for measurements. */
export default function DemoBanner({ where }: { where: "portal" | "console" }) {
  return (
    <div className="demo-banner" role="note">
      <span className="demo-banner-tag">Demo</span>
      <p>
        {where === "portal"
          ? "Simulated data. No kitchen uses AAHAR yet: every batch, score and hash here is made up to show how the app will work."
          : "Simulated data. Bench validation is in progress, so every curve, threshold and log entry here is illustrative, not measured."}
      </p>
    </div>
  );
}
