import type { StartId } from "./content";

export interface ScreenImage {
  /** Path under public/, e.g. "/scenes/product/courses-wide.webp". */
  src: string;
  width: number;
  height: number;
  /** Overrides the screen's alt text when this image shows different content. */
  alt?: string;
  /** CSS object-position. Defaults to "top left". */
  position?: string;
}

export interface ProductScreen {
  /** 16:10 image for desktop. */
  wide: ScreenImage;
  /** Smaller copy of `wide` for tiles and previews. */
  thumb?: string;
  /** Square image that stays legible on phones. Falls back to `wide`. */
  compact?: ScreenImage;
  alt: string;
}

// Thumbnails come from scrollcraft/builds/savannafx/tools/build_variants.py.
const wideImage = (name: string) => ({
  wide: { src: `/scenes/product/${name}.webp`, width: 1200, height: 750 },
  thumb: `/scenes/product/${name}-thumb.webp`,
});

const screen = (id: StartId, alt: string, compactAlt: string): ProductScreen => ({
  ...wideImage(`${id}-wide`),
  compact: { src: `/scenes/product/${id}-tight.webp`, width: 780, height: 780, alt: compactAlt },
  alt,
});

/**
 * Screenshot slots for the product showcase and product pages. A null slot shows a plain contour
 * panel. Files in public/scenes/product/ are cut by
 * scrollcraft/builds/savannafx/tools/build_product_screens.py.
 * Screenshots must not show product prices.
 */
export const PRODUCT_SCREENS: Record<StartId, ProductScreen | null> = {
  courses: screen(
    "courses",
    "The Courses page in the SavannaFX dashboard, showing a beginner and an advanced course",
    "A beginner course card in the SavannaFX app",
  ),
  analysis: screen(
    "analysis",
    "A sample trade analysis in the SavannaFX dashboard with a headline, summary and price chart",
    "A sample trade analysis card in the SavannaFX app with its risk level",
  ),
  signals: screen(
    "signals",
    "Sample signal cards in the SavannaFX dashboard showing entries, stop losses and targets",
    "Sample signal cards in the SavannaFX app showing entries, stop losses and targets",
  ),
  mentorship: {
    ...screen("mentorship", "The one-on-one mentorship page in the SavannaFX dashboard", "The mentorship programme page in the SavannaFX app"),
    ...wideImage("mentorship-wide-v2"),
  },
  events: screen(
    "events",
    "Sample event cards in the SavannaFX dashboard with dates, formats and locations",
    "A sample workshop card in the SavannaFX app with its date and location",
  ),
};
