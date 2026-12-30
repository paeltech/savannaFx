import { useEffect, useRef, useState, type ReactNode } from "react";
import { animate, motion, useReducedMotion } from "framer-motion";
import { Durations, Easings, MotionValues, staggerDelay } from "@shared/constants/motion";
import { tween } from "@/lib/animations";
import { cn } from "@/lib/utils";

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
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: MotionValues.distanceSmall }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...tween("base"), delay: staggerDelay(index, 35) / 1000 }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

const formatWhole = (value: number) => Math.round(value).toLocaleString("en-US");

/** Counts from the previous value to the new one. Screen readers get the final value. */
export const AnimatedNumber = ({
  value,
  format = formatWhole,
  from,
  className,
}: {
  value: number;
  format?: (value: number) => string;
  /** Starting value on first render. Defaults to 0. */
  from?: number;
  className?: string;
}) => {
  const reduceMotion = useReducedMotion();
  const current = useRef(reduceMotion ? value : (from ?? 0));
  const [shown, setShown] = useState(current.current);

  useEffect(() => {
    if (reduceMotion || current.current === value) {
      current.current = value;
      setShown(value);
      return;
    }
    const controls = animate(current.current, value, {
      duration: Durations.slow / 1000,
      ease: Easings.enter,
      onUpdate: (latest) => {
        current.current = latest;
        setShown(latest);
      },
    });
    return () => controls.stop();
  }, [value, reduceMotion]);

  return (
    <span className={cn("tabular-nums", className)}>
      <span aria-hidden="true">{format(reduceMotion ? value : shown)}</span>
      <span className="sr-only">{format(value)}</span>
    </span>
  );
};

export interface BarSegment {
  key: string;
  /** Share of the track, 0–100. */
  value: number;
  className: string;
}

/** Horizontal bar whose segments fill on mount and ease between values. */
export const AnimatedBar = ({
  segments,
  label,
  className,
}: {
  segments: BarSegment[];
  /** Accessible summary. Omit when nearby text already states the values. */
  label?: string;
  className?: string;
}) => {
  const reduceMotion = useReducedMotion();
  return (
    <div
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("flex h-2 w-full overflow-hidden rounded-full bg-muted", className)}
    >
      {segments.map((segment) => {
        const width = `${Math.min(100, Math.max(0, segment.value || 0))}%`;
        return (
          <motion.div
            key={segment.key}
            className={cn("h-full shrink-0", segment.className)}
            initial={reduceMotion ? false : { width: "0%" }}
            animate={{ width }}
            transition={tween("slower")}
          />
        );
      })}
    </div>
  );
};
