import type { StartId } from "./content";

export interface ProductScreen {
  /** Path under public/, e.g. "/scenes/product/courses.webp". */
  src: string;
  alt: string;
  width: number;
  height: number;
  /** CSS object-position. Defaults to "top left". */
  position?: string;
}

/**
 * Screenshot slots for the "Inside" rail. A null slot shows a plain contour
 * panel. Put files in public/scenes/product/ and fill in the entry here.
 * Screenshots must not show product prices.
 */
export const PRODUCT_SCREENS: Record<StartId, ProductScreen | null> = {
  courses: null,
  analysis: null,
  signals: null,
  mentorship: null,
  events: null,
};
