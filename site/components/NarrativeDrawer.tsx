"use client";

import React, { useId, useState } from "react";
import Icon from "./Icon";

export default function NarrativeDrawer() {
  const [isOpen, setIsOpen] = useState(false);
  const bodyId = useId();

  return (
    <div className="narrative-drawer-wrapper">
      <div className="narrative-bar">
        <div className="narrative-bar-summary">
          <span className="narrative-icon"><Icon name="depth" /></span>
          <div>
            <strong>Why this portal exists.</strong>
            <span className="narrative-muted"> Today a cook&apos;s sniff test decides. AAHAR replaces it with a reading taken inside the food, and a record of it.</span>
          </div>
        </div>
        <button
          type="button"
          className="btn btn--sm btn--ghost narrative-toggle-btn"
          onClick={() => setIsOpen(!isOpen)}
          aria-expanded={isOpen}
          aria-controls={bodyId}
        >
          {isOpen ? "Hide the reasoning" : "Read the reasoning"}
        </button>
      </div>

      {isOpen && (
        <div className="narrative-body animate-slide-down" id={bodyId}>
          <div className="narrative-grid">
            <div className="narrative-card">
              <span className="narrative-step num">01</span>
              <h4>The cook is the only judge</h4>
              <p>
                In institutional kitchens, such as the PM-POSHAN midday-meal scheme with 118 million students enrolled, a rushed cook decides by sight and smell. Spices, reheating and a fresh ladle on top can hide older food underneath.
              </p>
            </div>

            <div className="narrative-card">
              <span className="narrative-step num">02</span>
              <h4>Depth is the difference</h4>
              <p>
                Surface checks only see the top. The probe reads impedance, pH and temperature at a depth the app picks, so nobody can steer it to the fresh layer.
              </p>
            </div>

            <div className="narrative-card">
              <span className="narrative-step num">03</span>
              <h4>Why the gas sensors failed</h4>
              <p>
                Our first build used gas sensors above the pot. Steam and LPG swamp the air there, and it only sees the top layer. Whether impedance inside the food tracks spoilage is the hypothesis we are now testing on the bench.
              </p>
            </div>

            <div className="narrative-card">
              <span className="narrative-step num">04</span>
              <h4>A record that resists editing</h4>
              <p>
                Each reading carries its time, depth, photo and a SHA-256 hash of the reading before it. Delete or edit one and every later hash stops matching, so an inspector can see the gap.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

