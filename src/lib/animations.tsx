import { motion, useReducedMotion, Variants, Transition } from "framer-motion";
import { ReactNode } from "react";
import {
  Durations,
  Easings,
  MotionValues,
  Springs,
  Stagger,
  type DurationName,
  type EasingName,
  type SpringName,
} from "@shared/constants/motion";

// Shared motion tokens adapted for Framer Motion (seconds instead of milliseconds)
export const seconds = (name: DurationName) => Durations[name] / 1000;

export const tween = (duration: DurationName = "base", easing: EasingName = "enter"): Transition => ({
  type: "tween",
  duration: seconds(duration),
  ease: Easings[easing],
});

export const spring = (name: SpringName = "snappy"): Transition => ({
  type: "spring",
  ...Springs[name],
});

// Common animation variants
export const fadeInUp: Variants = {
  hidden: { opacity: 0, y: MotionValues.distance },
  visible: { opacity: 1, y: 0 },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
};

export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: MotionValues.enterScale },
  visible: { opacity: 1, scale: 1 },
};

export const slideInLeft: Variants = {
  hidden: { opacity: 0, x: -MotionValues.distanceLarge },
  visible: { opacity: 1, x: 0 },
};

export const slideInRight: Variants = {
  hidden: { opacity: 0, x: MotionValues.distanceLarge },
  visible: { opacity: 1, x: 0 },
};

export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: Stagger.step / 1000,
    },
  },
};

// Common transition configs
export const defaultTransition: Transition = tween("slow");
export const fastTransition: Transition = tween("base");
export const slowTransition: Transition = tween("slower");

export const springTransition: Transition = spring("snappy");
export const gentleSpring: Transition = spring("gentle");

/** Spread onto a motion element for springy press feedback. */
export const pressable = {
  whileTap: { scale: MotionValues.pressScale },
  transition: spring("press"),
};

// Reusable animated components
export const AnimatedDiv = motion.div;
export const AnimatedSection = motion.section;
export const AnimatedArticle = motion.article;

// Page transition wrapper - simplified to avoid React context issues
export const PageTransition = ({ children }: { children: ReactNode }) => {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={tween("base")}
    >
      {children}
    </motion.div>
  );
};

// Scroll-triggered animation wrapper
export const ScrollReveal = ({
  children,
  variants = fadeInUp,
  className = "",
}: {
  children: ReactNode;
  variants?: Variants;
  className?: string;
}) => {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={reduceMotion ? false : "hidden"}
      animate={reduceMotion ? "visible" : undefined}
      whileInView="visible"
      viewport={{ once: true, margin: "-60px" }}
      variants={variants}
      transition={defaultTransition}
      className={className}
    >
      {children}
    </motion.div>
  );
};

// Stagger children wrapper
export const StaggerChildren = ({
  children,
  className = "",
  staggerDelay = Stagger.step / 1000,
}: {
  children: ReactNode;
  className?: string;
  staggerDelay?: number;
}) => {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={reduceMotion ? false : "hidden"}
      animate="visible"
      variants={{
        hidden: { opacity: 0 },
        visible: {
          opacity: 1,
          transition: {
            staggerChildren: reduceMotion ? 0 : staggerDelay,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

// Hover scale animation wrapper
export const HoverScale = ({
  children,
  className = "",
  scale = 1.02,
}: {
  children: ReactNode;
  className?: string;
  scale?: number;
}) => {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      whileHover={reduceMotion ? undefined : { scale }}
      whileTap={reduceMotion ? undefined : { scale: MotionValues.pressScale }}
      transition={springTransition}
      className={className}
    >
      {children}
    </motion.div>
  );
};

// Hover lift animation wrapper
export const HoverLift = ({
  children,
  className = "",
  y = -4,
}: {
  children: ReactNode;
  className?: string;
  y?: number;
}) => {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      whileHover={reduceMotion ? undefined : { y }}
      transition={springTransition}
      className={className}
    >
      {children}
    </motion.div>
  );
};
