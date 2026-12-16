import React from "react";
import Link from "next/link";

interface AaharLogoProps {
  variant?: "full" | "mark" | "compact";
  className?: string;
  href?: string;
}

export default function AaharLogo({ variant = "full", className = "", href = "/" }: AaharLogoProps) {
  const content = (
    <div className={`aahar-logo-root ${className} ${variant === "compact" ? "is-compact" : ""}`}>
      {/* Official Emblem Mark */}
      <svg
        className="aahar-logo-emblem"
        viewBox="0 0 68 68"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="logo-border-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4fc98a" />
            <stop offset="50%" stopColor="#f2b134" />
            <stop offset="100%" stopColor="#c98a12" />
          </linearGradient>
          <linearGradient id="logo-probe-stem" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="60%" stopColor="#bdb6a9" />
            <stop offset="100%" stopColor="#4fc98a" />
          </linearGradient>
          <filter id="logo-pulse-glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Vessel Section Hull */}
        <path
          d="M 34 8 C 50 8, 58 18, 58 32 C 58 48, 44 58, 34 61 C 24 58, 10 48, 10 32 C 10 18, 18 8, 34 8 Z"
          fill="#0f0f0e"
          stroke="url(#logo-border-grad)"
          strokeWidth="2.2"
        />

        {/* Depth Waves Emitted From Probe Tip */}
        <path
          d="M 21 38 C 26 44, 42 44, 47 38"
          stroke="#4fc98a"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.5"
        />
        <path
          d="M 25 44 C 29 48, 39 48, 43 44"
          stroke="#4fc98a"
          strokeWidth="1.8"
          strokeLinecap="round"
          opacity="0.8"
        />

        {/* 316L Stainless Steel Insertion Shaft */}
        <rect x="32" y="14" width="4" height="32" rx="2" fill="url(#logo-probe-stem)" />
        {/* Dual Ring Sensing Electrodes */}
        <rect x="31" y="32" width="6" height="2" rx="0.8" fill="#4fc98a" />
        <rect x="31" y="37" width="6" height="2" rx="0.8" fill="#f2b134" />

        {/* Core Penetration Tip */}
        <polygon points="32,46 36,46 34,51" fill="#4fc98a" />
        <circle cx="34" cy="51" r="2.2" fill="#ffffff" filter="url(#logo-pulse-glow)" />
      </svg>

      {/* Typographic Identity */}
      {variant !== "mark" && (
        <div className="aahar-logo-text">
          <div className="aahar-logo-brandline">
            <span className="aahar-logo-name">AAHAR</span>
          </div>
          <span className="aahar-logo-motto">Freshness at your fingertips</span>
          {variant === "full" && (
            <span className="aahar-logo-sub">Automated Alert for Hygiene &amp; Adulteration Risk</span>
          )}
        </div>
      )}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="aahar-logo-link" aria-label="AAHAR Home">
        {content}
      </Link>
    );
  }

  return content;
}

