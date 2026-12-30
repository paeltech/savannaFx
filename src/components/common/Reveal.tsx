import { useLayoutEffect, useRef, type ReactNode } from "react";
import { MotionValues, staggerDelay } from "@shared/constants/motion";
import { playEntrance, prefersReducedMotion } from "@/lib/entrance";

const KEYFRAMES = [
  { opacity: 0, transform: `translateY(${MotionValues.distanceSmall}px)` },
  { opacity: 1, transform: "translateY(0px)" },
];

/** Short entrance for list items and panels. The stagger is capped. */
export const Reveal = ({
  index = 0,
  className,
  children,
}: {
  index?: number;
  className?: string;
  children: ReactNode;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const delay = useRef(staggerDelay(index, 35));

  useLayoutEffect(() => {
    if (!ref.current || prefersReducedMotion()) return;
    const animation = playEntrance(ref.current, KEYFRAMES, "base", delay.current);
    return () => animation?.cancel();
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
};
