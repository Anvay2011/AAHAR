"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import GlobalNav from "@/components/GlobalNav";
import DemoBanner from "@/components/DemoBanner";
import NarrativeDrawer from "@/components/NarrativeDrawer";
import BatchCertificateModal from "@/components/BatchCertificateModal";
import { INITIAL_BATCHES } from "@/lib/sensorEngine";
import { BatchItem, FreshnessStatus } from "@/lib/types";

export default function FreshnessPortalPage() {
  const [batches, setBatches] = useState<BatchItem[]>(INITIAL_BATCHES);
  const [selectedBatchForCert, setSelectedBatchForCert] = useState<BatchItem | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [isSimulatingProbe, setIsSimulatingProbe] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState("Just now");

  // Summary Metrics
  const summary = useMemo(() => {
    const total = batches.length;
    const freshCount = batches.filter((b) => b.status === "fresh").length;
    const cautionCount = batches.filter((b) => b.status === "caution").length;
    const criticalCount = batches.filter((b) => b.status === "critical").length;
    const totalServings = batches.reduce((acc, b) => acc + b.servingsCount, 0);
    const avgScore = Math.round(batches.reduce((acc, b) => acc + b.afiScore, 0) / (total || 1));

    return { total, freshCount, cautionCount, criticalCount, totalServings, avgScore };
  }, [batches]);

  // Filtered list
  const filteredBatches = useMemo(() => {
    return batches.filter((b) => {
      const matchesSearch =
        b.dishName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.batchCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.location.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesStatus = statusFilter === "all" || b.status === statusFilter;
      const matchesCategory = categoryFilter === "all" || b.dishCategory === categoryFilter;

      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [batches, searchQuery, statusFilter, categoryFilter]);

  // Simulate new live insertion probe test
  const handleSimulateProbe = () => {
    setIsSimulatingProbe(true);
    setTimeout(() => {
      const now = new Date();
      const newBatch: BatchItem = {
        id: `batch-${Date.now()}`,
        batchCode: `KHC-2026-${Math.floor(500 + Math.random() * 400)}`,
        dishName: "Fresh Cooked Moong Dal Khichdi",
        dishCategory: "Rice & Grains",
        location: "Bengaluru South Hub 03 — Jayanagar",
        kitchenNodeId: "NODE-BLR-03",
        preparedAt: now.toISOString(),
        dispatchAt: new Date(now.getTime() + 45 * 60000).toISOString(),
        targetConsumptionBy: new Date(now.getTime() + 240 * 60000).toISOString(),
        servingsCount: 1200,
        vesselId: `Vessel-0${Math.floor(1 + Math.random() * 8)} (Submerged Probe)`,
        depthMm: Math.floor(110 + Math.random() * 60),
        afiScore: Math.floor(92 + Math.random() * 7),
        status: "fresh",
        statusLabel: "Within range",
        consumptionWindowHours: 4.0,
        consumptionWindowMinutes: 240,
        isClearanceGranted: true,
        clearanceStandard: "PM-POSHAN batch, simulated",
        photographHash: "4a8e9f0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f",
        blockHash: "c7d8e9f0a1b2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef012345678",
        inspectorName: "Demo supervisor",
      };

      setBatches([newBatch, ...batches]);
      setIsSimulatingProbe(false);
      setLastSyncTime(now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    }, 1200);
  };

  return (
    <div className="portal-page-root">
      <GlobalNav />

      <main className="portal-main-content">
        <div className="wrap">
          {/* Top Hero Breadcrumb & Headline */}
          <section className="portal-hero-band">
            <div className="portal-hero-info">
              <p className="portal-meta-tag">Kitchen portal</p>
              <h1 className="portal-heading">Every batch, checked inside the vessel.</h1>
              <p className="portal-lede">
                What a kitchen supervisor would see: one status per batch, a serve-by window, and a
                record that cannot be quietly edited. Raw readings stay in the auditor console.
              </p>
            </div>

            <div className="portal-hero-actions">
              <button
                type="button"
                className="btn btn--primary"
                onClick={handleSimulateProbe}
                disabled={isSimulatingProbe}
              >
                {isSimulatingProbe ? (
                  <>
                    <span className="spinner-border" aria-hidden="true" /> Reading the probe…
                  </>
                ) : (
                  <>
                    Simulate a probe reading
                  </>
                )}
              </button>

              <div className="portal-sync-note">
                Last simulated reading: <strong>{lastSyncTime}</strong>
              </div>
            </div>
          </section>

          <DemoBanner where="portal" />

          {/* Contextual Narrative Drawer */}
          <NarrativeDrawer />

          {/* Aggregated KPI Summary Grid */}
          <section className="portal-summary-grid">
            <div className="summary-kpi-card">
              <span className="summary-kpi-label">Batches today</span>
              <div className="summary-kpi-val num">{summary.total}</div>
              <span className="summary-kpi-sub">Across six kitchens</span>
            </div>

            <div className="summary-kpi-card">
              <span className="summary-kpi-label">Within range</span>
              <div className="summary-kpi-val num text-green">{summary.freshCount}</div>
              <span className="summary-kpi-sub">Close to the batch&apos;s own baseline</span>
            </div>

            <div className="summary-kpi-card">
              <span className="summary-kpi-label">Serve first</span>
              <div className="summary-kpi-val num text-amber">{summary.cautionCount}</div>
              <span className="summary-kpi-sub">Drifting, serve within 2&nbsp;hours</span>
            </div>

            <div className="summary-kpi-card">
              <span className="summary-kpi-label">On hold</span>
              <div className="summary-kpi-val num text-red">{summary.criticalCount}</div>
              <span className="summary-kpi-sub">Deviation flagged, check before serving</span>
            </div>

            <div className="summary-kpi-card is-highlight">
              <span className="summary-kpi-label">Average freshness index</span>
              <div className="summary-kpi-val num text-accent">{summary.avgScore}<span>/100</span></div>
              <span className="summary-kpi-sub">0 to 100, simulated</span>
            </div>
          </section>

          {/* Search, Filter & View Controls */}
          <form className="portal-filter-bar" role="search" onSubmit={(e) => e.preventDefault()}>
            <div className="portal-search-box">
              <label htmlFor="batch-search" className="sr-only">Search batches</label>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                id="batch-search"
                type="search"
                autoComplete="off"
                placeholder="Search dish, batch code or kitchen"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="portal-search-input"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="search-clear-btn"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery("")}
                >
                  ✕
                </button>
              )}
            </div>

            <div className="portal-filter-group">
              <div className="filter-select-wrap">
                <label htmlFor="status-filter" className="sr-only">Filter by status</label>
                <select
                  id="status-filter"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="portal-select"
                >
                  <option value="all">All statuses</option>
                  <option value="fresh">Within range</option>
                  <option value="caution">Serve first</option>
                  <option value="critical">On hold</option>
                </select>
              </div>

              <div className="filter-select-wrap">
                <label htmlFor="category-filter" className="sr-only">Filter by category</label>
                <select
                  id="category-filter"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="portal-select"
                >
                  <option value="all">All dishes</option>
                  <option value="Rice & Grains">Rice &amp; Grains</option>
                  <option value="Lentils / Dal">Lentils / Dal</option>
                  <option value="Curry / Gravy">Curry / Gravy</option>
                  <option value="Dairy / Dessert">Dairy / Dessert</option>
                </select>
              </div>
            </div>
          </form>

          {/* Batch Cards Grid */}
          <section className="portal-batch-grid">
            {filteredBatches.length === 0 ? (
              <div className="portal-empty-state">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="8" y1="12" x2="16" y2="12" />
                </svg>
                <h3>No batches match</h3>
                <p>Clear the search or change a filter.</p>
                <button
                  type="button"
                  className="btn btn--sm btn--ghost"
                  onClick={() => {
                    setSearchQuery("");
                    setStatusFilter("all");
                    setCategoryFilter("all");
                  }}
                >
                  Reset filters
                </button>
              </div>
            ) : (
              filteredBatches.map((batch) => {
                const isFresh = batch.status === "fresh";
                const isCaution = batch.status === "caution";
                const isCritical = batch.status === "critical";

                return (
                  <article key={batch.id} className={`batch-card is-${batch.status}`}>
                    {/* Top Row: Batch ID, Category, Status badge */}
                    <div className="batch-card-header">
                      <div>
                        <span className="batch-code-tag num">{batch.batchCode}</span>
                        <h3 className="batch-dish-title">{batch.dishName}</h3>
                        <span className="batch-category-label">{batch.dishCategory}</span>
                      </div>

                      <div className="batch-score-badge">
                        <div className="batch-score-circle">
                          <span className="score-val num">{batch.afiScore}</span>
                          <span className="score-max">/100</span>
                        </div>
                        <span className="score-tag-name">Freshness index</span>
                      </div>
                    </div>

                    {/* Freshness Status Banner */}
                    <div className={`batch-status-pill is-${batch.status}`}>
                      <span className="status-dot" />
                      <span className="status-text">{batch.statusLabel}</span>
                    </div>

                    {/* Dynamic Safe Consumption Window Timer */}
                    <div className="consumption-timer-box">
                      <div className="timer-header">
                        <span className="timer-label">Serve-by window</span>
                        <span className="timer-countdown num">
                          {isCritical ? (
                            <strong className="text-red">Hold for inspection</strong>
                          ) : (
                            <>
                              <strong>{batch.consumptionWindowHours}&nbsp;h</strong> left
                            </>
                          )}
                        </span>
                      </div>
                      <div className="timer-progress-track">
                        <div
                          className={`timer-progress-fill is-${batch.status}`}
                          style={{
                            width: `${Math.min(100, (batch.consumptionWindowHours / 4.5) * 100)}%`,
                          }}
                        />
                      </div>
                      <div className="timer-footer">
                        <span>Prepared: {new Date(batch.preparedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span>
                        <span>Dispatch: {new Date(batch.dispatchAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span>
                      </div>
                    </div>

                    {/* Operational Details Grid */}
                    <div className="batch-specs-list">
                      <div className="batch-spec-row">
                        <span className="spec-k">Kitchen</span>
                        <span className="spec-v">{batch.location}</span>
                      </div>
                      <div className="batch-spec-row">
                        <span className="spec-k">Vessel, depth</span>
                        <span className="spec-v num">{batch.vesselId} · {batch.depthMm}&nbsp;mm</span>
                      </div>
                      <div className="batch-spec-row">
                        <span className="spec-k">Portions</span>
                        <span className="spec-v num">{batch.servingsCount.toLocaleString("en-IN")}</span>
                      </div>
                      <div className="batch-spec-row">
                        <span className="spec-k">Record hash</span>
                        <span className="spec-v num text-hash">{batch.blockHash.slice(0, 12)}…</span>
                      </div>
                    </div>

                    {/* Card Actions */}
                    <div className="batch-card-actions">
                      <button
                        type="button"
                        className="btn btn--block btn--cert"
                        onClick={() => setSelectedBatchForCert(batch)}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: 6 }} aria-hidden="true">
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                          <polyline points="14 2 14 8 20 8"></polyline>
                          <line x1="16" y1="13" x2="8" y2="13"></line>
                          <line x1="16" y1="17" x2="8" y2="17"></line>
                          <polyline points="10 9 9 9 8 9"></polyline>
                        </svg>
                        View batch record
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </section>

          {/* Bottom Security Assurance Note */}
          <footer className="portal-security-footer">
            <div className="security-icon-shield">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </div>
            <div>
              <strong>Why the raw numbers are not here.</strong> A cook needs one clear status, not
              impedance in kilohms. The readings behind every status, the calibration and the
              hash-chained log are in the{" "}
              <Link href="/console" className="inline-portal-link">
                auditor console &rarr;
              </Link>
            </div>
          </footer>
        </div>
      </main>

      {/* Batch Certificate Modal */}
      {selectedBatchForCert && (
        <BatchCertificateModal
          batch={selectedBatchForCert}
          onClose={() => setSelectedBatchForCert(null)}
        />
      )}
    </div>
  );
}

