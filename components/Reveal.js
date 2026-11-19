"use client";

import { useEffect, useRef, useState } from "react";

/*
 * Slides its children up and fades them in the first time they scroll into
 * view (CSS animation, no library). `delayMs` staggers items in a grid.
 * Reduced-motion users get the end state at once (see globals.css).
 */
export default function Reveal({ children, delayMs = 0, className = "" }) {
  const elementRef = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = elementRef.current;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={elementRef}
      style={visible ? { animationDelay: `${delayMs}ms` } : undefined}
      className={`${visible ? "animate-slide-up" : "opacity-0"} ${className}`}
    >
      {children}
    </div>
  );
}
