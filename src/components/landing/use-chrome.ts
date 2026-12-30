import { useEffect, useState } from "react";
import type { ThemeName } from "@shared/constants/colors";
import { ACTS, type ActId } from "./content";

export interface ChromeState {
  /** Act under the middle of the viewport. */
  current: ActId;
  /** Ground under the header. */
  headerTheme: ThemeName;
  headerGround: "inside" | "default";
  solid: boolean;
  ctaVisible: boolean;
  railTheme: ThemeName;
}

const INITIAL: ChromeState = {
  current: "begin",
  headerTheme: "dark",
  headerGround: "default",
  solid: false,
  ctaVisible: true,
  railTheme: "dark",
};

export function useChrome(): ChromeState {
  const [state, setState] = useState(INITIAL);

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const vh = window.innerHeight;
      const rects = ACTS.map((act) => ({ act, r: document.getElementById(act.id)?.getBoundingClientRect() })).filter((a) => a.r);
      if (!rects.length) return;
      const at = (y: number) => rects.find(({ r }) => r.top <= y && r.bottom > y)?.act;
      const top = at(36);
      const mid = at(vh / 2);
      const ctaVisible = Array.from(document.querySelectorAll("[data-cta]")).some((el) => {
        const r = el.getBoundingClientRect();
        return r.bottom > 72 && r.top < vh;
      });
      const next: ChromeState = {
        current: mid?.id ?? (window.scrollY > 0 ? "path" : "begin"),
        headerTheme: top?.theme ?? "dark",
        headerGround: top?.id === "inside" ? "inside" : "default",
        solid: top?.id !== "begin",
        ctaVisible,
        railTheme: mid?.theme ?? "dark",
      };
      setState((prev) => ((Object.keys(next) as (keyof ChromeState)[]).every((k) => prev[k] === next[k]) ? prev : next));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return state;
}
