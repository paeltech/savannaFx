import { useEffect, useLayoutEffect, useState, type RefObject } from "react";
import { mountScrollCraft, prefersReducedMotion } from "@/vendor/scrollcraft";
import type { ActId } from "./content";

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [query]);
  return matches;
}

export interface SceneMode {
  /** Motion is on and stages may pin. */
  motion: boolean;
  /** Portrait composition for phones. */
  portrait: boolean;
  /** Wide layout with room for side-by-side scenes. */
  wide: boolean;
}

export function useSceneMode(): SceneMode {
  const portrait = useMediaQuery("(max-width: 860px) and (max-aspect-ratio: 1/1)");
  const wide = useMediaQuery("(min-width: 1024px) and (min-height: 620px)");
  const tall = useMediaQuery("(min-height: 560px)");
  return { motion: !prefersReducedMotion() && tall, portrait, wide };
}

/** Mounts the engine for the lifetime of the page. */
export function useScrollCraft(ref: RefObject<HTMLElement>) {
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    document.documentElement.classList.add("lp-root");
    const api = mountScrollCraft(root);

    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => api.layout());
    });
    observer.observe(root);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      api.destroy();
      document.documentElement.classList.remove("lp-root");
    };
  }, [ref]);
}

/** Progress through a pinned act, matching the engine's mapping. */
export function pinnedProgress(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  return clamp01(-r.top / Math.max(r.height - window.innerHeight, 1));
}

/** Runs `fn` once per frame while scrolling, only when `el` is near the viewport. */
export function onScrollFrame(el: HTMLElement, fn: (visible: boolean) => void) {
  let frame = 0;
  let wasVisible = true;
  const run = () => {
    frame = 0;
    const r = el.getBoundingClientRect();
    const visible = r.bottom > 0 && r.top < window.innerHeight;
    if (visible || wasVisible) fn(visible);
    wasVisible = visible;
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(run);
  };
  run();
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
  };
}

/** Publishes rendered state for the verification harness while on screen. */
export function reportState(el: HTMLElement, visible: boolean, state: string, hold = false) {
  if (!visible) {
    el.removeAttribute("data-sc-verify-state");
    el.removeAttribute("data-sc-verify-hold");
    return;
  }
  el.setAttribute("data-sc-verify-state", state);
  if (hold) el.setAttribute("data-sc-verify-hold", "true");
  else el.removeAttribute("data-sc-verify-hold");
}

let jumpUntil = 0;
export const isJumping = () => performance.now() < jumpUntil;

/** Scrolls to an act. Pinned acts land partway in, where their content is settled. */
export function jumpTo(id: ActId | string, instant = false) {
  const el = document.getElementById(id);
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY;
  const pinned = el.dataset.scAct === "pin" || el.dataset.scAct === "pan";
  const at = pinned
    ? Number(el.dataset.jumpAt ?? 0) * (el.offsetHeight - window.innerHeight)
    : -(parseFloat(getComputedStyle(el).scrollMarginTop) || 0);
  const smooth = !instant && !prefersReducedMotion();
  jumpUntil = performance.now() + (smooth ? 2200 : 200);
  window.scrollTo({ top: top + at, behavior: smooth ? "smooth" : ("instant" as ScrollBehavior) });
}
