// components/books/shelf/scrolling-book-title.tsx
"use client";

import React, { useEffect, useRef, useState } from "react";

export function ScrollingBookTitle({
  title,
  className = "",
}: {
  title: string;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const textRef = useRef<HTMLSpanElement | null>(null);
  const [overflowPx, setOverflowPx] = useState(0);

  useEffect(() => {
    const container = containerRef.current;
    const text = textRef.current;
    if (!container || !text) return;

    const measure = () => {
      const diff = Math.ceil(text.scrollWidth - container.clientWidth);
      setOverflowPx(diff > 4 ? diff + 8 : 0);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(container);
    ro.observe(text);
    return () => ro.disconnect();
  }, [title]);

  useEffect(() => {
    const text = textRef.current;
    if (!text) return;

    if (
      overflowPx <= 0 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      text.style.transform = "translateX(0px)";
      return;
    }

    const pauseMs = 1500;
    const moveMs = Math.max(1800, overflowPx * 30);
    const totalMs = pauseMs + moveMs + pauseMs + moveMs;

    const anim = text.animate(
      [
        { transform: "translateX(0px)", offset: 0 },
        { transform: "translateX(0px)", offset: pauseMs / totalMs },
        {
          transform: `translateX(-${overflowPx}px)`,
          offset: (pauseMs + moveMs) / totalMs,
        },
        {
          transform: `translateX(-${overflowPx}px)`,
          offset: (pauseMs + moveMs + pauseMs) / totalMs,
        },
        { transform: "translateX(0px)", offset: 1 },
      ],
      {
        duration: totalMs,
        iterations: Infinity,
        easing: "ease-in-out",
      },
    );

    return () => anim.cancel();
  }, [overflowPx, title]);

  return (
    <div ref={containerRef} className="w-full overflow-hidden">
      <span
        key={title}
        ref={textRef}
        className={`inline-block whitespace-nowrap will-change-transform ${className}`}
      >
        {title}
      </span>
    </div>
  );
}