"use client";

import React, { useEffect, useRef } from "react";
import { BatchItem } from "@/lib/types";
import AaharLogo from "./AaharLogo";

interface BatchCertificateModalProps {
  batch: BatchItem | null;
  onClose: () => void;
}

export default function BatchCertificateModal({ batch, onClose }: BatchCertificateModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  /* Modal behaviour: focus moves in, Tab stays inside, Escape closes, focus
     returns to the button that opened it. */
  useEffect(() => {
    if (!batch) return;
    const opener = document.activeElement as HTMLElement | null;
    const root = dialogRef.current;
    const focusables = () =>
      Array.from(root?.querySelectorAll<HTMLElement>("button, a[href]") ?? []);
    focusables()[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { closeRef.current(); return; }
      if (e.key !== "Tab") return;
      const f = focusables();
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      opener?.focus();
    };
  }, [batch]);

  if (!batch) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="cert-modal-backdrop" onClick={onClose}>
      <div className="cert-modal-container" ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="cert-title" onClick={(e) => e.stopPropagation()}>
        <div className="cert-modal-actions no-print">
          <div className="cert-modal-tip">
            <span className="dot-green" aria-hidden="true" /> Sample batch record, simulated data
          </div>
          <div className="cert-btn-group">
            <button type="button" className="btn btn--sm" onClick={handlePrint}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: 6 }} aria-hidden="true">
                <polyline points="6 9 6 2 18 2 18 9"></polyline>
                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path>
                <rect x="6" y="14" width="12" height="8"></rect>
              </svg>
              Print or save PDF
            </button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={onClose}>
              Close
            </button>
          </div>
        </div>

        {/* Printable Certificate Sheet */}
        <div className="cert-sheet">
          {/* Certificate Header */}
          <div className="cert-header">
            <div className="cert-brand">
              <AaharLogo variant="full" href="" />
            </div>
            <div className="cert-doc-id">
              <span className="cert-doc-label">Record</span>
              <span className="cert-doc-num num">VER-{batch.batchCode}</span>
              <span className="cert-doc-issued num">Generated {new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
            </div>
          </div>

          <div className="cert-divider" />

          {/* Big Status Banner */}
          <div className={`cert-status-banner is-${batch.status}`}>
            <div className="cert-status-left">
              <span className="cert-status-badge">
                {batch.status === "fresh" ? "Within range" : batch.status === "caution" ? "Serve first" : "On hold"}
              </span>
              <h2 className="cert-status-title" id="cert-title">{batch.dishName}</h2>
              <p className="cert-status-subtitle">
                Reading taken inside the vessel, compared with this dish&apos;s own baseline
              </p>
            </div>
            <div className="cert-status-score">
              <div className="cert-score-num num">{batch.afiScore}<span>/100</span></div>
              <span className="cert-score-label">Freshness index</span>
            </div>
          </div>

          {/* Grid of Verified Specifications */}
          <div className="cert-grid">
            <div className="cert-field">
              <span className="cert-label">Batch</span>
              <span className="cert-val num">{batch.batchCode}</span>
            </div>
            <div className="cert-field">
              <span className="cert-label">Kitchen</span>
              <span className="cert-val">{batch.location}</span>
            </div>
            <div className="cert-field">
              <span className="cert-label">Prepared</span>
              <span className="cert-val num">{new Date(batch.preparedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span>
            </div>
            <div className="cert-field">
              <span className="cert-label">Dispatched</span>
              <span className="cert-val num">{new Date(batch.dispatchAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span>
            </div>
            <div className="cert-field">
              <span className="cert-label">Serve-by window</span>
              <span className="cert-val num">{batch.consumptionWindowHours}&nbsp;h ({batch.consumptionWindowMinutes}&nbsp;min left)</span>
            </div>
            <div className="cert-field">
              <span className="cert-label">Portions</span>
              <span className="cert-val num">{batch.servingsCount.toLocaleString("en-IN")}</span>
            </div>
            <div className="cert-field">
              <span className="cert-label">Vessel</span>
              <span className="cert-val">{batch.vesselId}</span>
            </div>
            <div className="cert-field">
              <span className="cert-label">Sample depth</span>
              <span className="cert-val num">{batch.depthMm}&nbsp;mm, chosen by the app</span>
            </div>
          </div>

          {/* Security & Cryptographic Audit Seal */}
          <div className="cert-security-block">
            <div className="cert-qr-box">
              <svg viewBox="0 0 80 80" width="72" height="72" fill="none" aria-hidden="true">
                <rect width="80" height="80" fill="#ffffff" rx="4" />
                {/* Simulated QR Code patterns */}
                <rect x="8" y="8" width="20" height="20" fill="#0d161b" />
                <rect x="12" y="12" width="12" height="12" fill="#ffffff" />
                <rect x="15" y="15" width="6" height="6" fill="#0d161b" />
                
                <rect x="52" y="8" width="20" height="20" fill="#0d161b" />
                <rect x="56" y="12" width="12" height="12" fill="#ffffff" />
                <rect x="59" y="15" width="6" height="6" fill="#0d161b" />

                <rect x="8" y="52" width="20" height="20" fill="#0d161b" />
                <rect x="12" y="56" width="12" height="12" fill="#ffffff" />
                <rect x="15" y="59" width="6" height="6" fill="#0d161b" />

                <rect x="34" y="14" width="8" height="6" fill="#0d161b" />
                <rect x="38" y="24" width="6" height="10" fill="#0d161b" />
                <rect x="34" y="38" width="14" height="6" fill="#0d161b" />
                <rect x="54" y="38" width="8" height="12" fill="#0d161b" />
                <rect x="38" y="52" width="12" height="8" fill="#0d161b" />
                <rect x="54" y="56" width="14" height="8" fill="#0d161b" />
              </svg>
              <span className="cert-qr-caption">QR placeholder</span>
            </div>

            <div className="cert-hash-info">
              <div className="cert-hash-row">
                <span className="cert-hash-k">Record hash</span>
                <span className="cert-hash-v num">{batch.blockHash}</span>
              </div>
              <div className="cert-hash-row">
                <span className="cert-hash-k">Photo hash</span>
                <span className="cert-hash-v num">SHA256:{batch.photographHash}</span>
              </div>
              <div className="cert-hash-row">
                <span className="cert-hash-k">Recorded by</span>
                <span className="cert-hash-v">{batch.inspectorName}</span>
              </div>
            </div>
          </div>

          {/* Footer Legal & Standard Disclaimer */}
          <div className="cert-footer">
            <p className="cert-disclaimer">
              <strong>Sample record from simulated data.</strong> AAHAR flags deviation from a batch&apos;s own baseline and records the check. It does not certify food as safe to eat and is not a substitute for statutory inspection.
            </p>
            <div className="cert-sign-row">
              <div className="cert-sign-col">
                <div className="cert-sign-line" />
                <span>Kitchen supervisor</span>
              </div>
              <div className="cert-sign-col">
                <div className="cert-sign-line" />
                <span>Receiver</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

