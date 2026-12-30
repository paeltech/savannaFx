import { createContext, useContext, useLayoutEffect, type CSSProperties, type RefObject } from "react";
import { mountScrollCraft } from "@/vendor/scrollcraft";
import { clamp01, isJumping, type SceneMode } from "./scroll";
import { scrollVar } from "./scroll-vars";

/*
 * Damped scroll progress for the page's own choreography. It runs beside the
 * scroll-craft engine. Without it every value rests at its settled default, so
 * reduced motion and short viewports get the finished composition.
 */

export const SceneContext = createContext<SceneMode>({ motion: false, portrait: false, wide: false });
export const useScene = () => useContext(SceneContext);

/**
 * enter: 0 when the top edge is at `from` (fraction of viewport height), 1 at `to`.
 * pass:  0 when the element appears at the bottom, 1 when it leaves at the top.
 * exit:  0 at the top of the viewport, 1 once the element has scrolled past it.
 * pin:   progress through a pinned act.
 * lead:  0 at the top of the page, 1 when the top edge reaches the top of the
 *        viewport. Stays live while the element is still below the fold.
 */
export type TrackKind = "enter" | "pass" | "exit" | "pin" | "lead";

type Draw = (t: number, visible: boolean, rect: DOMRect) => void;

interface Track {
  el: HTMLElement;
  kind: TrackKind;
  from: number;
  to: number;
  draw: Draw;
  value: number;
  target: number;
  visible: boolean;
  fresh: boolean;
}

const tracks = new Set<Track>();
let frame = 0;
let last = 0;

function measure(track: Track, r: DOMRect, vh: number) {
  switch (track.kind) {
    case "enter":
      return clamp01((track.from * vh - r.top) / Math.max((track.from - track.to) * vh, 1));
    case "pass":
      return clamp01((vh - r.top) / Math.max(vh + r.height, 1));
    case "exit":
      return clamp01(-r.top / Math.max(r.height, 1));
    case "pin":
      return clamp01(-r.top / Math.max(r.height - vh, 1));
    case "lead":
      return clamp01(window.scrollY / Math.max(r.top + window.scrollY, 1));
  }
}

const isVisible = (track: Track, r: DOMRect, vh: number) => r.bottom > 0 && (track.kind === "lead" || r.top < vh);

function tick(now: number) {
  frame = 0;
  const dt = Math.min(Math.max((now - last) / 1000, 0.001), 0.1);
  last = now;
  const vh = window.innerHeight;
  const ease = 1 - Math.exp(-dt / 0.09);
  const list = Array.from(tracks);
  const rects = list.map((t) => t.el.getBoundingClientRect());
  let moving = false;

  list.forEach((t, i) => {
    const r = rects[i];
    const visible = isVisible(t, r, vh);
    t.target = measure(t, r, vh);
    const gap = t.target - t.value;
    if (!t.fresh && gap === 0 && visible === t.visible) return;
    // Long jumps and off-screen elements snap, so nothing replays late.
    if (t.fresh || !visible || !t.visible || isJumping() || Math.abs(gap) < 0.0015 || Math.abs(gap) > 0.7) t.value = t.target;
    else {
      t.value += gap * ease;
      moving = true;
    }
    t.fresh = false;
    t.visible = visible;
    t.draw(t.value, visible, r);
  });

  if (moving) frame = requestAnimationFrame(tick);
}

export function wakeTracks() {
  if (frame || !tracks.size) return;
  last = performance.now() - 16;
  frame = requestAnimationFrame(tick);
}

export function addTrack(el: HTMLElement, kind: TrackKind, draw: Track["draw"], [from, to] = [0.95, 0.4], measured?: DOMRect) {
  const track: Track = { el, kind, from, to, draw, value: 0, target: 0, visible: false, fresh: true };
  if (!tracks.size) {
    window.addEventListener("scroll", wakeTracks, { passive: true });
    window.addEventListener("resize", wakeTracks);
  }
  tracks.add(track);
  const r = measured ?? el.getBoundingClientRect();
  track.value = track.target = measure(track, r, window.innerHeight);
  track.visible = isVisible(track, r, window.innerHeight);
  track.fresh = false;
  draw(track.value, track.visible, r);
  return () => {
    tracks.delete(track);
    if (tracks.size) return;
    cancelAnimationFrame(frame);
    frame = 0;
    window.removeEventListener("scroll", wakeTracks);
    window.removeEventListener("resize", wakeTracks);
  };
}

/**
 * Binds every `[data-track]` under `root`. Each supplies `--t` (0 to 1), or the
 * property named in `data-track-var`, to the elements inside it that read it. `data-track-range="from to"` sets the
 * window of an `enter` track.
 */
export function bindTracks(root: HTMLElement) {
  const els = Array.from(root.querySelectorAll<HTMLElement>("[data-track]"));
  // Measure everything before writing anything, so layout runs once.
  const rects = els.map((el) => el.getBoundingClientRect());
  const stops = els.map((el, i) => {
    const range = el.dataset.trackRange?.split(" ").map(Number) as [number, number] | undefined;
    const value = scrollVar(el, el.dataset.trackVar ?? "--t");
    const stop = addTrack(el, el.dataset.track as TrackKind, value.set, range, rects[i]);
    return () => {
      stop();
      value.clear();
    };
  });
  return () => stops.forEach((s) => s());
}

/** Imperative track for one element. `draw` must be stable. */
export function useTrack(
  ref: RefObject<HTMLElement>,
  kind: TrackKind,
  draw: (t: number, visible: boolean) => void,
  enabled: boolean,
  from = 0.95,
  to = 0.4,
) {
  useLayoutEffect(() => {
    if (!enabled || !ref.current) return;
    return addTrack(ref.current, kind, draw, [from, to]);
  }, [ref, kind, draw, enabled, from, to]);
}

export const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

/** Mounts the engine for the lifetime of the page. */
export function useScrollCraft(ref: RefObject<HTMLElement>, motion: boolean) {
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    document.documentElement.classList.add("lp-root");
    const api = mountScrollCraft(root);
    const unbind = motion ? bindTracks(root) : () => {};

    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        api.layout();
        wakeTracks();
      });
    });
    observer.observe(root);

    return () => {
      unbind();
      observer.disconnect();
      cancelAnimationFrame(frame);
      api.destroy();
      document.documentElement.classList.remove("lp-root");
    };
  }, [ref, motion]);
}

/** Entrance on first view. Pass a delay in ms to stagger siblings. */
export const enter = (delay = 0) => ({
  "data-sc-in": "",
  style: delay ? ({ "--d": `${delay}ms` } as CSSProperties) : undefined,
});
