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
}

const INITIAL: ChromeState = { current: "begin", headerTheme: "dark", headerGround: "default", solid: false };

export function useChrome(): ChromeState {
  const [state, setState] = useState(INITIAL);

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const vh = window.innerHeight;
      const rects = ACTS.map((act) => {
        const el = document.getElementById(act.id);
        if (!el) return null;
        // A held hero stays put on screen, so measure the room it takes in the flow.
        if (el.hasAttribute("data-held")) {
          const next = el.nextElementSibling.getBoundingClientRect().top;
          return { act, r: { top: -window.scrollY, bottom: next }, hold: next + window.scrollY - vh };
        }
        return { act, r: el.getBoundingClientRect() };
      }).filter(Boolean);
      if (!rects.length) return;
      const at = (y: number) => rects.find(({ r }) => r.top <= y && r.bottom > y)?.act;
      const top = at(36);
      const under = rects.find((a) => a.act === top)?.r;
      const pastSeam = top?.seam && under && 36 - under.top > (under.bottom - under.top) * top.seam.at;
      const mid = at(vh / 2);
      const next: ChromeState = {
        current: mid?.id ?? (window.scrollY > 0 ? "next" : "begin"),
        headerTheme: (pastSeam ? top.seam.below : top?.theme) ?? "dark",
        headerGround: top?.id === "solutions" ? "inside" : "default",
        solid: top?.id !== "begin" || window.scrollY > (rects[0].hold ?? 0) + vh * 0.3,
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
