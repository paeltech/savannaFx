import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";
import { Durations } from "@shared/constants/motion";

const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      duration: [{ duration: Object.keys(Durations) }],
      ease: [{ ease: ["standard", "enter", "exit"] }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
