import React, { useId } from "react";

interface SpoonLogoProps {
  className?: string;
}

// Block is 132 wide (center = 66). Higher `x` = moves letter RIGHT, lower = LEFT.
const BLOCKS = [
  { letter: "S", fill: "hsl(var(--primary))", x: 35, y: 83 },
  { letter: "P", fill: "hsl(var(--secondary))", x: 35, y: 83 },
  { letter: "O", fill: "hsl(var(--accent))", x: 40, y: 83 },
  { letter: "O", fill: "hsl(var(--accent))", x: 40, y: 83 },
  { letter: "N", fill: "hsl(var(--tertiary))", x: 42, y: 83 },
] as const;

export function SpoonLogo({ className = "text-5xl" }: SpoonLogoProps) {
  const uid = useId().replace(/:/g, "");

  return (
    <div
      className={`flex items-center select-none ${className}`}
      style={{ gap: "0.25em" }}
      role="img"
      aria-label="SPOON Logo"
    >
      {BLOCKS.map((b, i) => {
        const maskId = `spoon-cutout-${uid}-${i}`;
        return (
          <svg
            key={i}
            viewBox="0 0 132 138"
            className="shrink-0 overflow-visible"
            style={{
              width: "1.32em",
              height: "1.38em",
              transform: "skewX(-15deg)",
            }}
            aria-hidden="true"
          >
            <defs>
              <mask
                id={maskId}
                maskUnits="userSpaceOnUse"
                x="-40"
                y="-40"
                width="212"
                height="218"
              >
                <rect x="-40" y="-40" width="212" height="218" fill="white" />
                <text
                  x={b.x}
                  y={b.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="black"
                  fontSize="168"
                  fontWeight="900"
                  fontFamily='"Arial Black", Impact, system-ui, sans-serif'
                >
                  {b.letter}
                </text>
              </mask>
            </defs>

            <rect
              x="0"
              y="0"
              width="132"
              height="138"
              rx="22"
              ry="22"
              fill={b.fill}
              mask={`url(#${maskId})`}
            />
          </svg>
        );
      })}
    </div>
  );
}