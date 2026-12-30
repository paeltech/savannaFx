import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";
import animate from "tailwindcss-animate";
import { Palette, Themes, hexToHslTriplet, type ThemeColors } from "./shared/constants/colors";
import { FontWeights, TypeScale } from "./shared/constants/typography";
import { Durations, Easings, toCssEasing } from "./shared/constants/motion";

const kebab = (name: string) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const token = (name: keyof ThemeColors) => `hsl(var(--${kebab(name)}))`;
const pair = (name: keyof ThemeColors, foreground: keyof ThemeColors) => ({
  DEFAULT: token(name),
  foreground: token(foreground),
});
const status = (name: "gain" | "loss" | "warning" | "info") => ({
  DEFAULT: token(name),
  muted: token(`${name}Muted`),
  foreground: token("statusForeground"),
});

const themeVars = (theme: ThemeColors) => ({
  ...Object.fromEntries(
    Object.entries(theme).map(([name, hex]) => [`--${kebab(name)}`, hexToHslTriplet(hex)]),
  ),
  "--sidebar-background": hexToHslTriplet(theme.background),
  "--sidebar-foreground": hexToHslTriplet(theme.mutedForeground),
  "--sidebar-primary": hexToHslTriplet(theme.primary),
  "--sidebar-primary-foreground": hexToHslTriplet(theme.primaryForeground),
  "--sidebar-accent": hexToHslTriplet(theme.card),
  "--sidebar-accent-foreground": hexToHslTriplet(theme.foreground),
  "--sidebar-border": hexToHslTriplet(theme.border),
  "--sidebar-ring": hexToHslTriplet(theme.ring),
});

const durations = Object.fromEntries(
  Object.entries(Durations).map(([name, ms]) => [name, `${ms}ms`]),
);
const easings = Object.fromEntries(
  Object.entries(Easings).map(([name, curve]) => [kebab(name), toCssEasing(curve)]),
);

/** Emits CSS variables and type utilities from the shared tokens. */
const designTokens = plugin(({ addBase, addComponents }) => {
  addBase({
    ":root, .dark, .theme-dark": { ...themeVars(Themes.dark), colorScheme: "dark" },
    ".theme-light": { ...themeVars(Themes.light), colorScheme: "light" },
    ".theme-copper": { ...themeVars(Themes.copper), colorScheme: "light" },
    ":root": {
      ...Object.fromEntries(Object.entries(durations).map(([n, v]) => [`--duration-${n}`, v])),
      ...Object.fromEntries(Object.entries(easings).map(([n, v]) => [`--ease-${n}`, v])),
    },
  });
  addBase({
    // Scoped themes paint their own surface.
    ":where(.theme-dark, .theme-light, .theme-copper)": {
      backgroundColor: token("background"),
      color: token("foreground"),
    },
  });
  addComponents(
    Object.fromEntries(
      Object.entries(TypeScale).map(([name, style]) => [
        `.type-${kebab(name)}`,
        {
          fontSize: `${style.fontSize / 16}rem`,
          lineHeight: `${style.lineHeight / 16}rem`,
          fontWeight: String(FontWeights[style.weight]),
          letterSpacing: `${style.letterSpacing}em`,
          ...(style.uppercase ? { textTransform: "uppercase" } : {}),
          ...(style.tabular ? { fontVariantNumeric: "tabular-nums" } : {}),
        },
      ]),
    ),
  );
});

const fontSans = ["var(--font-sans)"];

export default {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
  ],
  // Keep scoped themes available even when the class name is built dynamically.
  safelist: ["theme-dark", "theme-light", "theme-copper"],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    // Snap every weight utility onto one of the four brand weights.
    fontWeight: {
      thin: String(FontWeights.light),
      extralight: String(FontWeights.light),
      light: String(FontWeights.light),
      normal: String(FontWeights.regular),
      medium: String(FontWeights.regular),
      semibold: String(FontWeights.bold),
      bold: String(FontWeights.bold),
      extrabold: String(FontWeights.extrabold),
      black: String(FontWeights.extrabold),
    },
    extend: {
      colors: {
        // Fixed brand colors
        copper: {
          DEFAULT: Palette.copper,
          light: Palette.copperLight,
          dark: Palette.copperDark,
        },
        charcoal: Palette.charcoal,
        obsidian: Palette.obsidian,
        "soft-white": Palette.softWhite,

        // Theme-aware colors
        border: {
          DEFAULT: token("border"),
          strong: token("borderStrong"),
        },
        input: token("input"),
        ring: token("ring"),
        background: token("background"),
        foreground: {
          DEFAULT: token("foreground"),
          secondary: token("foregroundSecondary"),
          subtle: token("foregroundSubtle"),
        },
        surface: {
          DEFAULT: token("card"),
          raised: token("surfaceRaised"),
        },
        primary: {
          ...pair("primary", "primaryForeground"),
          hover: token("primaryHover"),
          muted: token("primaryMuted"),
        },
        secondary: pair("secondary", "secondaryForeground"),
        destructive: pair("destructive", "destructiveForeground"),
        muted: pair("muted", "mutedForeground"),
        accent: pair("accent", "accentForeground"),
        popover: pair("popover", "popoverForeground"),
        card: pair("card", "cardForeground"),
        gain: status("gain"),
        loss: status("loss"),
        warning: status("warning"),
        info: status("info"),
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      transitionDuration: {
        DEFAULT: durations.fast,
        ...durations,
      },
      transitionTimingFunction: {
        DEFAULT: easings.standard,
        ...easings,
      },
      keyframes: {
        "accordion-down": {
          from: {
            height: "0",
          },
          to: {
            height: "var(--radix-accordion-content-height)",
          },
        },
        "accordion-up": {
          from: {
            height: "var(--radix-accordion-content-height)",
          },
          to: {
            height: "0",
          },
        },
      },
      animation: {
        "accordion-down": `accordion-down ${durations.base} ${easings.enter}`,
        "accordion-up": `accordion-up ${durations.base} ${easings.exit}`,
      },
      fontFamily: {
        heading: fontSans,
        sans: fontSans,
      },
    },
  },
  plugins: [designTokens, animate],
} satisfies Config;
