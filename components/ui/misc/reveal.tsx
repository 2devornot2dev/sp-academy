// components/ui/misc/reveal.tsx
"use client";

import {
  motion,
  useReducedMotion,
  type TargetAndTransition,
} from "motion/react";
import type { ReactNode } from "react";

type RevealProps = {
  children: ReactNode;
  delay?: number;
  duration?: number;
  x?: number;
  y?: number;
  scale?: number;
  className?: string;
  as?:
    | "div"
    | "section"
    | "li"
    | "article"
    | "span"
    | "p"
    | "h1"
    | "h2"
    | "h3"
    | "header"
    | "aside";
  viewportMargin?: string;
  immediate?: boolean;
  whileHover?: TargetAndTransition;
};

export function Reveal({
  children,
  delay = 0,
  duration = 0.65,
  x = 0,
  y = 24,
  scale = 0.98,
  className,
  as = "div",
  viewportMargin = "-60px",
  immediate = false,
  whileHover,
}: RevealProps) {
  const reduceMotion = useReducedMotion();

  // @ts-ignore - motion dynamic tags are safe here
  const MotionTag = motion[as];

  const targetState = {
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
  };

  return (
    <MotionTag
      className={className}
      initial={
        reduceMotion
          ? { opacity: 0 }
          : {
              opacity: 0,
              x,
              y,
              scale,
            }
      }
      animate={immediate ? targetState : undefined}
      whileInView={immediate ? undefined : targetState}
      viewport={
        immediate
          ? undefined
          : { once: true, amount: "some", margin: viewportMargin }
      }
      whileHover={reduceMotion ? undefined : whileHover}
      transition={{
        duration,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {children}
    </MotionTag>
  );
}