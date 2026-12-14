"use client";

import React, { useEffect, useId, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import AaharLogo from "./AaharLogo";
import { CONTACT } from "@/lib/site";

/* One nav for the whole site. The landing page passes its section anchors;
   the demo app pages get Overview / Kitchen portal / Auditor console.
   Below 1040px the links fold into a menu, so nothing pushes the page wider
   than the screen. */

type NavLink = { href: string; label: string; demo?: boolean };

const LANDING_LINKS: NavLink[] = [
  { href: "#problem", label: "Problem" },
  { href: "#how", label: "How it works" },
  { href: "#probe", label: "The probe" },
  { href: "#validation", label: "Validation" },
  { href: "#team", label: "Team" },
  { href: "/portal", label: "Demo app", demo: true },
];

const APP_LINKS: NavLink[] = [
  { href: "/", label: "Overview" },
  { href: "/portal", label: "Kitchen portal" },
  { href: "/console", label: "Auditor console" },
];

interface GlobalNavProps {
  variant?: "landing" | "app";
  children?: React.ReactNode;
}

export default function GlobalNav({ variant = "app", children }: GlobalNavProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const links = variant === "landing" ? LANDING_LINKS : APP_LINKS;
  const mailto = `mailto:${CONTACT}?subject=Pilot%20enquiry`;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    const onWide = () => { if (window.innerWidth >= 1040) setOpen(false); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onWide);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onWide);
    };
  }, [open]);

  const close = () => setOpen(false);

  const renderLink = (l: NavLink) => {
    const body = (
      <>
        {l.demo && <span className="nav-demo-dot" aria-hidden="true" />}
        {l.label}
      </>
    );
    if (l.href.startsWith("#")) {
      return <a key={l.href} href={l.href} onClick={close}>{body}</a>;
    }
    return (
      <Link
        key={l.href}
        href={l.href}
        className={l.demo ? "nav-demo" : undefined}
        aria-current={l.href === pathname ? "page" : undefined}
        onClick={close}
      >
        {body}
      </Link>
    );
  };

  return (
    <header className={`nav${open ? " is-open" : ""}`}>
      <div className="wrap nav-in">
        <AaharLogo variant="compact" href={variant === "landing" ? "#top" : "/"} />
        <nav className="nav-links" aria-label="Main">
          {links.map(renderLink)}
        </nav>
        <a className="btn btn--sm nav-cta" href={mailto}>Request a pilot</a>
        <button
          type="button"
          className="nav-menu-btn"
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpen((o) => !o)}
        >
          <span className="nav-menu-icon" aria-hidden="true"><i /><i /></span>
          <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
        </button>
      </div>
      <div id={menuId} className="nav-drawer" hidden={!open}>
        <nav className="wrap nav-drawer-links" aria-label="Main menu">
          {links.map(renderLink)}
          <a className="btn nav-drawer-cta" href={mailto} onClick={close}>Request a pilot</a>
        </nav>
      </div>
      {children}
    </header>
  );
}
