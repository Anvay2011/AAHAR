"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type Props = {
  children: ReactNode;
  /** milliseconds to hold before this element starts moving */
  delay?: number;
  /** extra classes on the wrapper */
  className?: string;
  /** stagger direct children instead of moving the wrapper as one block */
  stagger?: boolean;
};

export default function Reveal({ children, delay = 0, className = "", stagger = false }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Anyone who has asked for less motion simply gets the finished state.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(true);
      return;
    }

    let done = false;
    let raf = 0;

    const finish = () => {
      if (done) return;
      done = true;
      setShown(true);
      io?.disconnect();
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };

    // The element has arrived if its top edge has reached the bottom of the
    // viewport. This also covers anything already scrolled past.
    const arrived = () => el.getBoundingClientRect().top < window.innerHeight * 0.95;

    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (arrived()) finish();
      });
    };

    if (arrived()) {
      setShown(true);
      return;
    }

    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver((entries) => entries[0].isIntersecting && finish(), {
            threshold: 0,
            rootMargin: "0px 0px -5% 0px",
          })
        : null;
    io?.observe(el);

    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      done = true;
      io?.disconnect();
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      ref={ref}
      className={`reveal${stagger ? " reveal--stagger" : ""}${shown ? " is-in" : ""} ${className}`.trim()}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}
