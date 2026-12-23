"use client";

import React, { useState, useEffect, useMemo } from "react";
import GlobalNav from "@/components/GlobalNav";
import DemoBanner from "@/components/DemoBanner";
import { 
  CALIBRATION_PROFILES, 
  generateSensorTelemetry, 
  INITIAL_AUDIT_BLOCKS, 
  KITCHEN_NODES 
} from "@/lib/sensorEngine";
import { CalibrationProfile, AuditBlock, KitchenNode } from "@/lib/types";

export default function AuditorConsolePage() {
  // Authentication gate state
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [authError, setAuthError] = useState("");
  const [isLoadingAuth, setIsLoadingAuth] = useState(false);

  // Console active tab & selections
  const [activeTab, setActiveTab] = useState<"telemetry" | "gen1" | "calibration" | "audit" | "nodes">("telemetry");
  const [selectedDishKey, setSelectedDishKey] = useState<string>("khichdi");
  const [auditBlocks, setAuditBlocks] = useState<AuditBlock[]>(INITIAL_AUDIT_BLOCKS);
  const [anomalyThreshold, setAnomalyThreshold] = useState<number>(18);
  const [isMiningBlock, setIsMiningBlock] = useState(false);

  // Check existing session on mount
  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetch("/api/auth");
        const data = await res.json();
        if (data.isAuthenticated) {
          setIsAuthenticated(true);
        }
      } catch {
        // Fallback or offline
      }
    }
    checkAuth();
  }, []);

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsLoadingAuth(true);
    setAuthError("");

    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setIsAuthenticated(true);
      } else {
        setAuthError(data.message || "Invalid credentials.");
      }
    } catch {
      setAuthError("Network error. Please try again.");
    } finally {
      setIsLoadingAuth(false);
    }
  };

  const handleQuickDemoUnlock = () => {
    setPasscode("aahar-audit-2026");
    setTimeout(() => {
      setIsAuthenticated(true);
    }, 300);
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout" }),
      });
    } catch {
      // Ignore
    }
    setIsAuthenticated(false);
    setPasscode("");
  };

  // Get telemetry curves for the selected dish
  const { sensorPoints, gen1Points } = useMemo(() => {
    return generateSensorTelemetry(selectedDishKey);
  }, [selectedDishKey]);

  const activeProfile = useMemo(() => {
    return CALIBRATION_PROFILES.find((p) => p.dishKey === selectedDishKey) || CALIBRATION_PROFILES[0];
  }, [selectedDishKey]);

  // Change from the dish's baseline to the latest reading
  const latestImpedance = sensorPoints[sensorPoints.length - 1]?.impedanceRealKohm ?? activeProfile.baseImpedanceKohm;
  const changePct = ((latestImpedance - activeProfile.baseImpedanceKohm) / activeProfile.baseImpedanceKohm) * 100;
  const impedanceChange = `${changePct < 0 ? "−" : "+"}${Math.abs(changePct).toFixed(1)}%`;

  // Simulate new cryptographic probe block
  const handleSimulateNewBlock = () => {
    setIsMiningBlock(true);
    setTimeout(() => {
      const topBlock = auditBlocks[0];
      const newBlockIdx = topBlock ? topBlock.blockIndex + 1 : 10483;
      const prevHash = topBlock ? topBlock.currentHash : "0000000000000000000000000000000000000000000000000000000000000000";
      
      // Pseudo SHA-256 hex string
      const chars = "0123456789abcdef";
      let randomHash = "";
      for (let i = 0; i < 64; i++) {
        randomHash += chars[Math.floor(Math.random() * chars.length)];
      }

      const newBlock: AuditBlock = {
        blockIndex: newBlockIdx,
        timestamp: new Date().toISOString(),
        batchCode: `KHC-2026-${Math.floor(400 + Math.random() * 200)}`,
        vesselId: `V0${Math.floor(1 + Math.random() * 9)}`,
        sampleDepthMm: Math.floor(90 + Math.random() * 80),
        impedanceZ: Number((38 + Math.random() * 4).toFixed(1)),
        ph: Number((6.1 + Math.random() * 0.4).toFixed(2)),
        tempC: Number((68 + Math.random() * 8).toFixed(1)),
        previousHash: prevHash,
        currentHash: randomHash,
        operatorId: "Demo operator",
        gpsCoords: "13.0280° N, 77.5385° E",
        tamperVerified: true,
      };

      setAuditBlocks([newBlock, ...auditBlocks]);
      setIsMiningBlock(false);
    }, 1000);
  };

  return (
    <div className="console-page-root">
      <GlobalNav />

      {/* ACCESS GUARD / LOGIN GATE MODAL */}
      {!isAuthenticated ? (
        <div className="console-auth-overlay">
          <div className="console-auth-card">
            <div className="auth-card-emblem">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </div>

            <div className="auth-card-header">
              <span className="auth-badge">Auditor console demo</span>
              <h1>The numbers behind every status</h1>
              <p>
                Raw readings, per-dish calibration and the hash-chained log, for judges, partners and auditors. This is a demo with simulated data: use the key below.
              </p>
            </div>

            <form onSubmit={handleLogin} className="auth-form">
              <div className="auth-input-group">
                <label htmlFor="passcode-input">Access key</label>
                <input
                  id="passcode-input"
                  type="password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Enter the access key"
                  autoComplete="off"
                  className="auth-input"
                />
              </div>

              {authError && <div className="auth-error-msg" role="alert">{authError}</div>}

              <div className="auth-btn-row">
                <button
                  type="submit"
                  className="btn btn--primary btn--block"
                  disabled={isLoadingAuth || !passcode}
                >
                  {isLoadingAuth ? "Checking…" : "Open the console"}
                </button>
              </div>
            </form>

            <div className="auth-demo-hint">
              <div className="demo-hint-text">
                <span>Demo key</span>
                <code className="num">aahar-audit-2026</code>
              </div>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={handleQuickDemoUnlock}
              >
                Open with the demo key &rarr;
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* AUTHENTICATED AUDITOR WORKSPACE */
        <main className="console-main-workspace">
          <div className="wrap">
            {/* Top Workspace Header */}
            <div className="console-workspace-header">
              <div className="workspace-title-box">
                <p className="workspace-tags">
                  <span className="auth-status-pill">
                    <span className="dot-green" aria-hidden="true" /> Signed in with the demo key
                  </span>
                </p>
                <h1 className="workspace-title">Auditor console</h1>
                <p className="workspace-subtitle">
                  What sits behind each status in the kitchen portal: impedance, pH and temperature
                  over time, the per-dish calibration, and the hash-chained log.
                </p>
              </div>

              <div className="workspace-actions">
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={handleLogout}
                >
                  Sign out
                </button>
              </div>
            </div>

            <DemoBanner where="console" />

            {/* Sub-Navigation Tabs */}
            <nav className="console-nav-tabs" aria-label="Console sections">
              <button
                type="button"
                className={`console-tab-btn ${activeTab === "telemetry" ? "is-active" : ""}`}
                aria-pressed={activeTab === "telemetry"}
                onClick={() => setActiveTab("telemetry")}
              >
                Sensor readings
              </button>
              <button
                type="button"
                className={`console-tab-btn ${activeTab === "gen1" ? "is-active" : ""}`}
                aria-pressed={activeTab === "gen1"}
                onClick={() => setActiveTab("gen1")}
              >
                Gen 1 vs Gen 2
              </button>
              <button
                type="button"
                className={`console-tab-btn ${activeTab === "calibration" ? "is-active" : ""}`}
                aria-pressed={activeTab === "calibration"}
                onClick={() => setActiveTab("calibration")}
              >
                Calibration
              </button>
              <button
                type="button"
                className={`console-tab-btn ${activeTab === "audit" ? "is-active" : ""}`}
                aria-pressed={activeTab === "audit"}
                onClick={() => setActiveTab("audit")}
              >
                Hash-chained log
              </button>
              <button
                type="button"
                className={`console-tab-btn ${activeTab === "nodes" ? "is-active" : ""}`}
                aria-pressed={activeTab === "nodes"}
                onClick={() => setActiveTab("nodes")}
              >
                Kitchens
              </button>
            </nav>

            {/* TAB 1: GRANULAR MULTI-SENSOR TELEMETRY */}
            {activeTab === "telemetry" && (
              <section className="console-tab-section animate-fade-in">
                {/* Food profile selector bar */}
                <div className="dish-selector-bar">
                  <div className="dish-selector-label">
                    <span>Calibration baseline</span>
                    <strong>{activeProfile.name}</strong>
                  </div>
                  <div className="dish-pills-list">
                    {CALIBRATION_PROFILES.map((prof) => (
                      <button
                        key={prof.dishKey}
                        type="button"
                        className={`dish-pill-btn ${selectedDishKey === prof.dishKey ? "is-active" : ""}`}
                        aria-pressed={selectedDishKey === prof.dishKey}
                        onClick={() => setSelectedDishKey(prof.dishKey)}
                      >
                        {prof.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Telemetry Charts Grid */}
                <div className="telemetry-charts-grid">
                  {/* Chart 1: Bio-Impedance Decay Curve */}
                  <div className="telemetry-card">
                    <div className="telemetry-card-head">
                      <div>
                        <h3>Impedance over time</h3>
                        <span className="card-sub">Illustrative · paired electrodes inside the food</span>
                      </div>
                      <div className="chart-legend">
                        <span className="legend-item"><span className="legend-color is-cyan" /> Z&apos; (kΩ)</span>
                        <span className="legend-item"><span className="legend-color is-amber" /> Deviation line</span>
                      </div>
                    </div>

                    <div className="chart-visual-box">
                      <svg viewBox="-16 0 556 200" className="telemetry-svg" role="img" aria-label="Illustrative chart">
                        <defs>
                          <linearGradient id="z-fill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.25" />
                            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
                          </linearGradient>
                        </defs>
                        {/* Grid lines */}
                        <line x1="40" y1="20" x2="520" y2="20" stroke="var(--line-soft)" strokeDasharray="3 3" />
                        <line x1="40" y1="70" x2="520" y2="70" stroke="var(--line-soft)" strokeDasharray="3 3" />
                        <line x1="40" y1="120" x2="520" y2="120" stroke="var(--line-soft)" strokeDasharray="3 3" />
                        <line x1="40" y1="170" x2="520" y2="170" stroke="var(--line)" />

                        {/* Y-axis labels */}
                        <text x="32" y="24" fill="var(--tx-3)" fontSize="10" textAnchor="end" className="num">50 kΩ</text>
                        <text x="32" y="74" fill="var(--tx-3)" fontSize="10" textAnchor="end" className="num">35 kΩ</text>
                        <text x="32" y="124" fill="var(--tx-3)" fontSize="10" textAnchor="end" className="num">20 kΩ</text>
                        <text x="32" y="174" fill="var(--tx-3)" fontSize="10" textAnchor="end" className="num">0 kΩ</text>

                        {/* Critical Spoilage Threshold Line */}
                        <line x1="40" y1="110" x2="520" y2="110" stroke="var(--flag)" strokeWidth="1.5" strokeDasharray="4 4" />
                        <text x="515" y="105" fill="var(--flag)" fontSize="10" textAnchor="end">Deviation line</text>

                        {/* Real impedance curve points */}
                        {(() => {
                          const pts = sensorPoints.map((pt, i) => {
                            const x = 50 + (i / 12) * 460;
                            // scale 50kΩ to 0kΩ into 20 to 170
                            const y = 170 - (pt.impedanceRealKohm / 50) * 150;
                            return { x, y, pt };
                          });
                          const pathStr = pts.reduce((acc, p, idx) => `${acc} ${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`, "");
                          const areaStr = `${pathStr} L ${pts[pts.length - 1].x} 170 L ${pts[0].x} 170 Z`;

                          return (
                            <>
                              <path d={areaStr} fill="url(#z-fill)" />
                              <path d={pathStr} fill="none" stroke="var(--accent)" strokeWidth="2.5" />
                              {pts.map((p, idx) => (
                                <circle
                                  key={idx}
                                  cx={p.x}
                                  cy={p.y}
                                  r={p.pt.isAnomaly ? "4" : "2.5"}
                                  fill={p.pt.isAnomaly ? "var(--flag)" : "var(--accent)"}
                                />
                              ))}
                            </>
                          );
                        })()}

                        {/* X-axis labels */}
                        <text x="50" y="188" fill="var(--tx-3)" fontSize="10" textAnchor="middle" className="num">T+0h</text>
                        <text x="203" y="188" fill="var(--tx-3)" fontSize="10" textAnchor="middle" className="num">T+2h</text>
                        <text x="356" y="188" fill="var(--tx-3)" fontSize="10" textAnchor="middle" className="num">T+4h</text>
                        <text x="510" y="188" fill="var(--tx-3)" fontSize="10" textAnchor="middle" className="num">T+6h</text>
                      </svg>
                    </div>

                    <div className="telemetry-card-footer">
                      <div className="stat-pill">
                        <span>Baseline:</span> <strong>{activeProfile.baseImpedanceKohm} kΩ</strong>
                      </div>
                      <div className="stat-pill">
                        <span>Latest:</span> <strong>{sensorPoints[sensorPoints.length - 1]?.impedanceRealKohm} kΩ</strong>
                      </div>
                      <div className="stat-pill">
                        <span>Phase angle:</span> <strong>{sensorPoints[sensorPoints.length - 1]?.phaseAngleDeg}°</strong>
                      </div>
                      <div className="stat-pill">
                        <span>Change:</span> <strong>{impedanceChange}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Chart 2: pH Drift & Acidity Trajectory */}
                  <div className="telemetry-card">
                    <div className="telemetry-card-head">
                      <div>
                        <h3>pH over time</h3>
                        <span className="card-sub">Illustrative · pH falls as food sours</span>
                      </div>
                      <div className="chart-legend">
                        <span className="legend-item"><span className="legend-color is-green" /> Observed pH</span>
                        <span className="legend-item"><span className="legend-color is-red" /> Sour line</span>
                      </div>
                    </div>

                    <div className="chart-visual-box">
                      <svg viewBox="-16 0 556 200" className="telemetry-svg" role="img" aria-label="Illustrative chart">
                        <line x1="40" y1="20" x2="520" y2="20" stroke="var(--line-soft)" strokeDasharray="3 3" />
                        <line x1="40" y1="70" x2="520" y2="70" stroke="var(--line-soft)" strokeDasharray="3 3" />
                        <line x1="40" y1="120" x2="520" y2="120" stroke="var(--line-soft)" strokeDasharray="3 3" />
                        <line x1="40" y1="170" x2="520" y2="170" stroke="var(--line)" />

                        <text x="32" y="24" fill="var(--tx-3)" fontSize="10" textAnchor="end" className="num">7.0 pH</text>
                        <text x="32" y="74" fill="var(--tx-3)" fontSize="10" textAnchor="end" className="num">6.0 pH</text>
                        <text x="32" y="124" fill="var(--tx-3)" fontSize="10" textAnchor="end" className="num">5.0 pH</text>
                        <text x="32" y="174" fill="var(--tx-3)" fontSize="10" textAnchor="end" className="num">4.0 pH</text>

                        {/* Critical pH threshold line */}
                        <line x1="40" y1="105" x2="520" y2="105" stroke="var(--crit)" strokeWidth="1.5" strokeDasharray="4 4" />
                        <text x="515" y="100" fill="var(--crit)" fontSize="10" textAnchor="end">Sour line (pH 5.3)</text>

                        {(() => {
                          const pts = sensorPoints.map((pt, i) => {
                            const x = 50 + (i / 12) * 460;
                            // scale 7.0 to 4.0 into 20 to 170
                            const y = 20 + ((7.0 - pt.phValue) / 3.0) * 150;
                            return { x, y, pt };
                          });
                          const pathStr = pts.reduce((acc, p, idx) => `${acc} ${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`, "");

                          return (
                            <>
                              <path d={pathStr} fill="none" stroke="var(--ok)" strokeWidth="2.5" />
                              {pts.map((p, idx) => (
                                <circle
                                  key={idx}
                                  cx={p.x}
                                  cy={p.y}
                                  r="2.5"
                                  fill={p.pt.phValue < 5.3 ? "var(--crit)" : "var(--ok)"}
                                />
                              ))}
                            </>
                          );
                        })()}

                        <text x="50" y="188" fill="var(--tx-3)" fontSize="10" textAnchor="middle" className="num">T+0h</text>
                        <text x="203" y="188" fill="var(--tx-3)" fontSize="10" textAnchor="middle" className="num">T+2h</text>
                        <text x="356" y="188" fill="var(--tx-3)" fontSize="10" textAnchor="middle" className="num">T+4h</text>
                        <text x="510" y="188" fill="var(--tx-3)" fontSize="10" textAnchor="middle" className="num">T+6h</text>
                      </svg>
                    </div>

                    <div className="telemetry-card-footer">
                      <div className="stat-pill">
                        <span>Baseline:</span> <strong>{activeProfile.basePh}</strong>
                      </div>
                      <div className="stat-pill">
                        <span>Latest:</span> <strong>{sensorPoints[sensorPoints.length - 1]?.phValue}</strong>
                      </div>
                      <div className="stat-pill">
                        <span>Flag at a drop of:</span> <strong>&Delta; {activeProfile.criticalPhDrop}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Chart 3: Core Thermal Holding History */}
                  <div className="telemetry-card">
                    <div className="telemetry-card-head">
                      <div>
                        <h3>Temperature inside the food</h3>
                        <span className="card-sub">Illustrative · hot holding is above 60&nbsp;°C</span>
                      </div>
                      <div className="chart-legend">
                        <span className="legend-item"><span className="legend-color is-amber" /> Temperature (°C)</span>
                        <span className="legend-item"><span className="legend-color is-red" /> Below 60&nbsp;°C</span>
                      </div>
                    </div>

                    <div className="chart-visual-box">
                      <svg viewBox="-16 0 556 200" className="telemetry-svg" role="img" aria-label="Illustrative chart">
                        <line x1="40" y1="20" x2="520" y2="20" stroke="var(--line-soft)" strokeDasharray="3 3" />
                        <line x1="40" y1="70" x2="520" y2="70" stroke="var(--line-soft)" strokeDasharray="3 3" />
                        <line x1="40" y1="120" x2="520" y2="120" stroke="var(--line-soft)" strokeDasharray="3 3" />
                        <line x1="40" y1="170" x2="520" y2="170" stroke="var(--line)" />

                        <text x="32" y="24" fill="var(--tx-3)" fontSize="10" textAnchor="end" className="num">80°C</text>
                        <text x="32" y="74" fill="var(--tx-3)" fontSize="10" textAnchor="end" className="num">60°C</text>
                        <text x="32" y="124" fill="var(--tx-3)" fontSize="10" textAnchor="end" className="num">40°C</text>
                        <text x="32" y="174" fill="var(--tx-3)" fontSize="10" textAnchor="end" className="num">20°C</text>

                        {/* Danger zone threshold */}
                        <line x1="40" y1="70" x2="520" y2="70" stroke="var(--crit)" strokeWidth="1.5" strokeDasharray="4 4" />
                        <text x="515" y="65" fill="var(--crit)" fontSize="10" textAnchor="end">Hot-holding line (60 °C)</text>

                        {(() => {
                          const pts = sensorPoints.map((pt, i) => {
                            const x = 50 + (i / 12) * 460;
                            // scale 80°C to 20°C into 20 to 170
                            const y = 20 + ((80 - pt.tempCelsius) / 60) * 150;
                            return { x, y, pt };
                          });
                          const pathStr = pts.reduce((acc, p, idx) => `${acc} ${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`, "");

                          return (
                            <>
                              <path d={pathStr} fill="none" stroke="var(--flag)" strokeWidth="2.5" />
                              {pts.map((p, idx) => (
                                <circle
                                  key={idx}
                                  cx={p.x}
                                  cy={p.y}
                                  r="2.5"
                                  fill={p.pt.tempCelsius < 60 ? "var(--crit)" : "var(--flag)"}
                                />
                              ))}
                            </>
                          );
                        })()}

                        <text x="50" y="188" fill="var(--tx-3)" fontSize="10" textAnchor="middle" className="num">T+0h</text>
                        <text x="203" y="188" fill="var(--tx-3)" fontSize="10" textAnchor="middle" className="num">T+2h</text>
                        <text x="356" y="188" fill="var(--tx-3)" fontSize="10" textAnchor="middle" className="num">T+4h</text>
                        <text x="510" y="188" fill="var(--tx-3)" fontSize="10" textAnchor="middle" className="num">T+6h</text>
                      </svg>
                    </div>

                    <div className="telemetry-card-footer">
                      <div className="stat-pill">
                        <span>At cooking:</span> <strong>{sensorPoints[0]?.tempCelsius}&nbsp;°C</strong>
                      </div>
                      <div className="stat-pill">
                        <span>Latest:</span> <strong>{sensorPoints[sensorPoints.length - 1]?.tempCelsius}&nbsp;°C</strong>
                      </div>
                      <div className="stat-pill">
                        <span>Status:</span> <strong className="text-amber">Cooling to room temperature</strong>
                      </div>
                    </div>
                  </div>

                  {/* Chart 4: Microbial Plate Count Correlation (CFU/g) */}
                  <div className="telemetry-card">
                    <div className="telemetry-card-head">
                      <div>
                        <h3>Plate count, what we will score against</h3>
                        <span className="card-sub">Illustrative · lab plate counts are planned, none done yet</span>
                      </div>
                      <div className="chart-legend">
                        <span className="legend-item"><span className="legend-color is-cyan" /> CFU/g (log scale)</span>
                        <span className="legend-item"><span className="legend-color is-red" /> Typical limit</span>
                      </div>
                    </div>

                    <div className="chart-visual-box">
                      <svg viewBox="-16 0 556 200" className="telemetry-svg" role="img" aria-label="Illustrative chart">
                        <line x1="40" y1="20" x2="520" y2="20" stroke="var(--line-soft)" strokeDasharray="3 3" />
                        <line x1="40" y1="70" x2="520" y2="70" stroke="var(--line-soft)" strokeDasharray="3 3" />
                        <line x1="40" y1="120" x2="520" y2="120" stroke="var(--line-soft)" strokeDasharray="3 3" />
                        <line x1="40" y1="170" x2="520" y2="170" stroke="var(--line)" />

                        <text x="32" y="24" fill="var(--tx-3)" fontSize="10" textAnchor="end" className="num">10⁶</text>
                        <text x="32" y="74" fill="var(--tx-3)" fontSize="10" textAnchor="end" className="num">10⁴</text>
                        <text x="32" y="124" fill="var(--tx-3)" fontSize="10" textAnchor="end" className="num">10²</text>
                        <text x="32" y="174" fill="var(--tx-3)" fontSize="10" textAnchor="end" className="num">10⁰</text>

                        {/* Critical safety limit */}
                        <line x1="40" y1="50" x2="520" y2="50" stroke="var(--crit)" strokeWidth="1.5" strokeDasharray="4 4" />
                        <text x="515" y="45" fill="var(--crit)" fontSize="10" textAnchor="end">Typical limit (10⁵ CFU/g)</text>

                        {(() => {
                          const pts = sensorPoints.map((pt, i) => {
                            const x = 50 + (i / 12) * 460;
                            // log 0 to 6 into 170 to 20
                            const logVal = Math.log10(Math.max(1, pt.bacterialCfuPerG));
                            const y = 170 - (logVal / 6.0) * 150;
                            return { x, y, pt };
                          });
                          const pathStr = pts.reduce((acc, p, idx) => `${acc} ${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`, "");

                          return (
                            <g clipPath="url(#plate-clip)">
                              <defs><clipPath id="plate-clip"><rect x="40" y="12" width="490" height="160" /></clipPath></defs>
                              <path d={pathStr} fill="none" stroke="var(--accent)" strokeWidth="2.5" />
                              {pts.map((p, idx) => (
                                <circle
                                  key={idx}
                                  cx={p.x}
                                  cy={p.y}
                                  r="2.5"
                                  fill={p.pt.bacterialCfuPerG > 100000 ? "var(--crit)" : "var(--accent)"}
                                />
                              ))}
                            </g>
                          );
                        })()}

                        <text x="50" y="188" fill="var(--tx-3)" fontSize="10" textAnchor="middle" className="num">T+0h</text>
                        <text x="203" y="188" fill="var(--tx-3)" fontSize="10" textAnchor="middle" className="num">T+2h</text>
                        <text x="356" y="188" fill="var(--tx-3)" fontSize="10" textAnchor="middle" className="num">T+4h</text>
                        <text x="510" y="188" fill="var(--tx-3)" fontSize="10" textAnchor="middle" className="num">T+6h</text>
                      </svg>
                    </div>

                    <div className="telemetry-card-footer">
                      <div className="stat-pill">
                        <span>Status:</span> <strong>Planned. Bench validation in progress.</strong>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* TAB 2: GEN 1 VS GEN 2 COMPARISON ARCHIVE */}
            {activeTab === "gen1" && (
              <section className="console-tab-section animate-fade-in">
                <div className="comparison-banner">
                  <div className="comparison-tag">Archive · illustrative</div>
                  <h2>Why Gen 1 failed, and why Gen 2 measures inside the food</h2>
                  <p>
                    In 2025 we built gas sensors (ammonia, methane, VOCs) that sat above the pot. Steam and LPG swamp the air there, and the sensors only ever see the top layer. Gen 2 reads inside the food instead. Whether that tracks spoilage is what the bench tests are for. Both charts below are drawn to explain the idea, not recorded.
                  </p>
                </div>

                <div className="telemetry-charts-grid">
                  {/* Gen-1 Noise Chart */}
                  <div className="telemetry-card">
                    <div className="telemetry-card-head">
                      <div>
                        <h3>Gen 1: gas above the pot</h3>
                        <span className="card-sub">Illustrative · steam and LPG swamp the signal</span>
                      </div>
                      <div className="chart-legend">
                        <span className="legend-item"><span className="legend-color is-red" /> NH3 (ppm)</span>
                        <span className="legend-item"><span className="legend-color is-amber" /> VOC (ppm)</span>
                      </div>
                    </div>

                    <div className="chart-visual-box">
                      <svg viewBox="-16 0 556 200" className="telemetry-svg" role="img" aria-label="Illustrative chart">
                        <line x1="40" y1="20" x2="520" y2="20" stroke="var(--line-soft)" strokeDasharray="3 3" />
                        <line x1="40" y1="70" x2="520" y2="70" stroke="var(--line-soft)" strokeDasharray="3 3" />
                        <line x1="40" y1="120" x2="520" y2="120" stroke="var(--line-soft)" strokeDasharray="3 3" />
                        <line x1="40" y1="170" x2="520" y2="170" stroke="var(--line)" />

                        <text x="32" y="24" fill="var(--tx-3)" fontSize="10" textAnchor="end" className="num">400 ppm</text>
                        <text x="32" y="74" fill="var(--tx-3)" fontSize="10" textAnchor="end" className="num">250 ppm</text>
                        <text x="32" y="124" fill="var(--tx-3)" fontSize="10" textAnchor="end" className="num">100 ppm</text>
                        <text x="32" y="174" fill="var(--tx-3)" fontSize="10" textAnchor="end" className="num">0 ppm</text>

                        {/* Erratic VOC curve */}
                        {(() => {
                          const pts = gen1Points.map((pt, i) => {
                            const x = 50 + (i / 12) * 460;
                            const y = 170 - (pt.vocPpm / 400) * 150;
                            return { x, y };
                          });
                          const pathStr = pts.reduce((acc, p, idx) => `${acc} ${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`, "");
                          return <path d={pathStr} fill="none" stroke="var(--flag)" strokeWidth="2" strokeDasharray="2 2" />;
                        })()}

                        {/* NH3 curve */}
                        {(() => {
                          const pts = gen1Points.map((pt, i) => {
                            const x = 50 + (i / 12) * 460;
                            const y = 170 - (pt.nh3Ppm / 80) * 150;
                            return { x, y };
                          });
                          const pathStr = pts.reduce((acc, p, idx) => `${acc} ${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`, "");
                          return <path d={pathStr} fill="none" stroke="var(--crit)" strokeWidth="2.5" />;
                        })()}
                      </svg>
                    </div>

                    <div className="telemetry-card-footer">
                      <div className="stat-pill text-red">
                        <span>Problem:</span> <strong>reads the room, not the food</strong>
                      </div>
                      <div className="stat-pill">
                        <span>Depth:</span> <strong>top layer only</strong>
                      </div>
                    </div>
                  </div>

                  {/* Gen-2 Submerged Bio-Impedance */}
                  <div className="telemetry-card">
                    <div className="telemetry-card-head">
                      <div>
                        <h3>Gen 2: impedance inside the food</h3>
                        <span className="card-sub">Illustrative · the expected shape, under test</span>
                      </div>
                      <div className="chart-legend">
                        <span className="legend-item"><span className="legend-color is-cyan" /> Z inside the food (kΩ)</span>
                        <span className="legend-item"><span className="legend-color is-green" /> Expected band</span>
                      </div>
                    </div>

                    <div className="chart-visual-box">
                      <svg viewBox="-16 0 556 200" className="telemetry-svg" role="img" aria-label="Illustrative chart">
                        <line x1="40" y1="20" x2="520" y2="20" stroke="var(--line-soft)" strokeDasharray="3 3" />
                        <line x1="40" y1="70" x2="520" y2="70" stroke="var(--line-soft)" strokeDasharray="3 3" />
                        <line x1="40" y1="120" x2="520" y2="120" stroke="var(--line-soft)" strokeDasharray="3 3" />
                        <line x1="40" y1="170" x2="520" y2="170" stroke="var(--line)" />

                        <text x="32" y="24" fill="var(--tx-3)" fontSize="10" textAnchor="end" className="num">50 kΩ</text>
                        <text x="32" y="74" fill="var(--tx-3)" fontSize="10" textAnchor="end" className="num">35 kΩ</text>
                        <text x="32" y="124" fill="var(--tx-3)" fontSize="10" textAnchor="end" className="num">20 kΩ</text>
                        <text x="32" y="174" fill="var(--tx-3)" fontSize="10" textAnchor="end" className="num">0 kΩ</text>

                        {(() => {
                          const pts = sensorPoints.map((pt, i) => {
                            const x = 50 + (i / 12) * 460;
                            const y = 170 - (pt.impedanceRealKohm / 50) * 150;
                            return { x, y };
                          });
                          const pathStr = pts.reduce((acc, p, idx) => `${acc} ${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`, "");
                          return <path d={pathStr} fill="none" stroke="var(--ok)" strokeWidth="2.5" />;
                        })()}
                      </svg>
                    </div>

                    <div className="telemetry-card-footer">
                      <div className="stat-pill text-green">
                        <span>Measures:</span> <strong>inside the food, at a chosen depth</strong>
                      </div>
                      <div className="stat-pill">
                        <span>Status:</span> <strong>bench validation in progress</strong>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* TAB 3: CALIBRATION MATRIX & ML CLASSIFICATION */}
            {activeTab === "calibration" && (
              <section className="console-tab-section animate-fade-in">
                <div className="calibration-meta-grid">
                  <div className="cal-stat-card">
                    <span className="cal-stat-label">Model</span>
                    <strong className="cal-stat-val">Per-dish baseline</strong>
                    <span className="cal-stat-sub">Flag deviation from the batch&apos;s own starting reading</span>
                  </div>
                  <div className="cal-stat-card">
                    <span className="cal-stat-label">Fit against plate counts</span>
                    <strong className="cal-stat-val">Not yet measured</strong>
                    <span className="cal-stat-sub">To be scored against laboratory plate counts</span>
                  </div>
                  <div className="cal-stat-card">
                    <span className="cal-stat-label">Dishes planned</span>
                    <strong className="cal-stat-val num">6</strong>
                    <span className="cal-stat-sub">Thresholds below are placeholders</span>
                  </div>
                  <div className="cal-stat-card">
                    <label className="cal-stat-label" htmlFor="anomaly-threshold">Deviation threshold</label>
                    <div className="cal-stat-val num text-amber">{anomalyThreshold}%</div>
                    <input
                      type="range"
                      min="10"
                      max="35"
                      value={anomalyThreshold}
                      onChange={(e) => setAnomalyThreshold(Number(e.target.value))}
                      id="anomaly-threshold"
                      className="cal-slider"
                    />
                  </div>
                </div>

                <div className="tablewrap" style={{ marginTop: "1.5rem" }}>
                  <table className="cmp">
                    <thead>
                      <tr>
                        <th>Dish</th>
                        <th>Baseline impedance</th>
                        <th>Flag at drift</th>
                        <th>Baseline pH</th>
                        <th>Flag at pH drop</th>
                        <th>Holding range</th>
                      </tr>
                    </thead>
                    <tbody>
                      {CALIBRATION_PROFILES.map((prof) => (
                        <tr key={prof.dishKey} className={prof.dishKey === selectedDishKey ? "is-ours" : ""}>
                          <td><strong>{prof.name}</strong></td>
                          <td className="num">{prof.baseImpedanceKohm} kΩ</td>
                          <td className="num">±{prof.driftThresholdPct}%</td>
                          <td className="num">{prof.basePh} pH</td>
                          <td className="num">Δ {prof.criticalPhDrop}</td>
                          <td className="num">{prof.optimalTempRange[0]}°C – {prof.optimalTempRange[1]}°C</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* TAB 4: TAMPER-EVIDENT CRYPTOGRAPHIC HASH CHAIN */}
            {activeTab === "audit" && (
              <section className="console-tab-section animate-fade-in">
                <div className="audit-header-actions">
                  <div>
                    <h2>Hash-chained log</h2>
                    <p className="card-sub">
                      Each reading carries a SHA-256 hash of the reading before it. Edit or delete one and every later hash stops matching. Entries here are simulated.
                    </p>
                  </div>

                  <button
                    type="button"
                    className="btn btn--primary"
                    onClick={handleSimulateNewBlock}
                    disabled={isMiningBlock}
                  >
                    {isMiningBlock ? (
                      <>
                        <span className="spinner-border" aria-hidden="true" /> Adding…
                      </>
                    ) : (
                      <>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: 6 }}>
                          <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                          <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                        </svg>
                        Simulate a new reading
                      </>
                    )}
                  </button>
                </div>

                <div className="audit-blocks-chain">
                  {auditBlocks.map((block, idx) => (
                    <div key={block.blockIndex} className="audit-block-card">
                      <div className="audit-block-top">
                        <div className="audit-block-title">
                          <span className="audit-block-num num">Reading {block.blockIndex}</span>
                          <span className="audit-tamper-pill">
                            <span className="dot-green" aria-hidden="true" /> Chain intact
                          </span>
                        </div>
                        <span className="audit-timestamp num">
                          {new Date(block.timestamp).toLocaleTimeString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                          })}
                        </span>
                      </div>

                      <div className="audit-block-data-grid">
                        <div className="audit-data-item">
                          <span className="audit-k">Batch</span>
                          <span className="audit-v num">{block.batchCode}</span>
                        </div>
                        <div className="audit-data-item">
                          <span className="audit-k">Vessel, depth</span>
                          <span className="audit-v num">{block.vesselId} • {block.sampleDepthMm} mm</span>
                        </div>
                        <div className="audit-data-item">
                          <span className="audit-k">Impedance</span>
                          <span className="audit-v num">{block.impedanceZ} kΩ</span>
                        </div>
                        <div className="audit-data-item">
                          <span className="audit-k">pH, temperature</span>
                          <span className="audit-v num">{block.ph} pH • {block.tempC}°C</span>
                        </div>
                        <div className="audit-data-item">
                          <span className="audit-k">Location</span>
                          <span className="audit-v num">{block.gpsCoords}</span>
                        </div>
                        <div className="audit-data-item">
                          <span className="audit-k">Operator</span>
                          <span className="audit-v">{block.operatorId}</span>
                        </div>
                      </div>

                      <div className="audit-hash-strip">
                        <div className="hash-row">
                          <span className="hash-k">Previous hash</span>
                          <span className="hash-v num">{block.previousHash}</span>
                        </div>
                        <div className="hash-row">
                          <span className="hash-k">This hash</span>
                          <span className="hash-v num text-cyan">{block.currentHash}</span>
                        </div>
                      </div>

                      {idx < auditBlocks.length - 1 && (
                        <div className="chain-link-connector" aria-hidden="true">
                          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--ok)" strokeWidth="2">
                            <line x1="12" y1="5" x2="12" y2="19"></line>
                            <polyline points="19 12 12 19 5 12"></polyline>
                          </svg>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* TAB 5: MULTI-LOCATION KITCHEN NODES */}
            {activeTab === "nodes" && (
              <section className="console-tab-section animate-fade-in">
                <div className="nodes-summary-strip">
                  <div className="node-stat-pill">
                    <span>Kitchens:</span> <strong>6</strong>
                  </div>
                  <div className="node-stat-pill">
                    <span>Checks done on time:</span> <strong>97.8%</strong>
                  </div>
                  <div className="node-stat-pill">
                    <span>Vessels:</span> <strong>76</strong>
                  </div>
                  <div className="node-stat-pill">
                    <span>Flags:</span> <strong className="text-amber">2 drifting</strong>
                  </div>
                </div>

                <div className="nodes-grid">
                  {KITCHEN_NODES.map((node) => (
                    <div key={node.id} className="node-card">
                      <div className="node-card-head">
                        <div>
                          <span className="node-id-tag num">{node.id}</span>
                          <h3 className="node-name">{node.name}</h3>
                          <span className="node-type">{node.type}</span>
                        </div>
                        <span className={`node-badge ${node.complianceRatePct >= 95 ? "is-ok" : "is-warn"}`}>
                          {node.complianceRatePct}% on time
                        </span>
                      </div>

                      <div className="node-stats-row">
                        <div className="node-metric">
                          <span className="node-metric-k">Vessels</span>
                          <span className="node-metric-v num">{node.activeVessels}</span>
                        </div>
                        <div className="node-metric">
                          <span className="node-metric-k">Batches</span>
                          <span className="node-metric-v num">{node.batchesToday}</span>
                        </div>
                        <div className="node-metric">
                          <span className="node-metric-k">Flags</span>
                          <span className={`node-metric-v num ${node.anomalyAlerts > 0 ? "text-amber" : "text-green"}`}>
                            {node.anomalyAlerts}
                          </span>
                        </div>
                        <div className="node-metric">
                          <span className="node-metric-k">Last check</span>
                          <span className="node-metric-v num">{node.lastReadingTime}</span>
                        </div>
                      </div>

                      <div className="node-geo-coords num">
                        {node.coordinates[0].toFixed(4)}° N, {node.coordinates[1].toFixed(4)}° E · {node.city}, {node.region}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </main>
      )}
    </div>
  );
}

