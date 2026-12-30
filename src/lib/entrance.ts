import { Durations, Easings, toCssEasing, type DurationName } from "@shared/constants/motion";

/* Simple entrances on the Web Animations API, so public pages need no motion library. */

export const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Plays `keyframes` once, holding the first frame through `delay`. */
export function playEntrance(el: Element, keyframes: Keyframe[], duration: DurationName, delay = 0) {
  return el.animate?.(keyframes, {
    duration: Durations[duration],
    delay,
    easing: toCssEasing(Easings.enter),
    fill: "backwards",
  }) as Animation | undefined;
}
