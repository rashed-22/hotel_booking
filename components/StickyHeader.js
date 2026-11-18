"use client";

import { useEffect, useState } from "react";

const SCROLL_THRESHOLD_PX = 8;

/*
 * Header that sticks to the top. Once the page is scrolled it gets a shadow
 * and a frosted background so it stays readable above any content.
 */
export default function StickyHeader({ children }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > SCROLL_THRESHOLD_PX);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-all duration-300 ${
        scrolled
          ? "border-line bg-white/85 shadow-md backdrop-blur-md"
          : "border-transparent bg-white"
      }`}
    >
      {children}
    </header>
  );
}
