"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Drives the vessel figure from scroll position rather than playing it once:
 * the probe descends, the older food under the fresh layer is wiped in behind
 * it, and the reading taken at depth appears last.
 *
 * Progressive enhancement. It tags the figure with `js-scrub`, which switches
 * the CSS keyframe version off; without JavaScript the CSS version runs, and
 * under reduced motion the figure is simply drawn finished.
 */
export default function VesselScrub({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cancelled = false;
    let cleanup = () => {};

    (async () => {
      const gsap = (await import("gsap")).default;
      const { ScrollTrigger } = await import("gsap/ScrollTrigger");
      if (cancelled) return;

      gsap.registerPlugin(ScrollTrigger);

      const probe = host.querySelector(".probe-group");
      if (!probe) return;

      host.classList.add("js-scrub");

      const wipe = host.querySelector(".spoil-clip") as SVGRectElement | null;
      const marks = host.querySelectorAll(".sample-mark");
      const deep = host.querySelectorAll(".deep-readout");

      const ctx = gsap.context(() => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: host,
            start: "top 85%",
            end: "bottom 55%",
            scrub: 0.6,
          },
        });

        // the tip starts level with the surface of the food and travels down
        tl.fromTo(probe, { y: -96, opacity: 0 }, { y: 0, opacity: 1, ease: "power1.inOut", duration: 1 }, 0);

        if (wipe) {
          // The clip rect grows downward from under the fresh layer, so the
          // older food is revealed as the probe goes past it. Animating the
          // attribute avoids any argument with CSS over a transform origin.
          const full = Number(wipe.getAttribute("height")) || 0;
          tl.fromTo(
            wipe,
            { attr: { height: 0 } },
            { attr: { height: full }, ease: "none", duration: 1 },
            0.1,
          );
        }

        marks.forEach((m, i) => {
          tl.fromTo(m, { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.72 + i * 0.16);
        });

        if (deep.length) {
          tl.fromTo(deep, { opacity: 0 }, { opacity: 1, duration: 0.3 }, 1.2);
        }
      }, host);

      cleanup = () => {
        ctx.revert();
        host.classList.remove("js-scrub");
      };
    })();

    return () => {
      cancelled = true;
      cleanup();
    };
  }, []);

  return <div ref={ref}>{children}</div>;
}
